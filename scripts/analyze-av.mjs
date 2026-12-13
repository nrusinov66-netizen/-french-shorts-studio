#!/usr/bin/env node
// Подробный отчёт по звуку и картинке готового MP4 с конкретными замечаниями и таймкодами.
//   node scripts/analyze-av.mjs [out/video.mp4] [--root DIR] [--out DIR]
// Только ffmpeg/ffprobe и Node (без Python, без платных API). Ничего не «проваливает» — это отчёт;
// жёсткие проверки остаются в verify-audio.mjs / verify-motion.mjs и не ослаблены.
// Если рядом лежит out/analysis/earshot/summary.json (его пишет scripts/earshot-analyze.mjs), результаты Earshot
// добавляются в приложение к отчёту.
//
// Что считается (разборчивость — ОЦЕНКА по исходным mp3 озвучки против готового микса):
//   - громкость: integrated LUFS, LRA, true peak, участки заметно громче/тише среднего;
//   - разборчивость речи: оценка speech-to-background ratio (SBR) для каждой реплики;
//   - музыкальный фон: уровень музыки в окнах «только музыка» относительно речи;
//   - звуковые эффекты: заметность каждого эффекта над фоном;
//   - паузы: «мёртвый» воздух, длинные паузы между репликами, задержка начала речи;
//   - синхронизация: сдвиг голоса относительно плана (кросс-корреляция огибающих), расхождение длин A/V,
//     совпадение резких смен плана со звуковыми акцентами; темп речи (слов/с).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); if (i < 0) return def; const v = args[i + 1]; args.splice(i, 2); return v; };
const strictIdx = args.indexOf("--strict");
const STRICT = strictIdx >= 0 && (args.splice(strictIdx, 1), true);
const root = resolve(opt("--root", resolve(dirname(fileURLToPath(import.meta.url)), "..")));
const outDir = resolve(opt("--out", join(root, "out", "analysis")));
const video = resolve(args[0] ?? join(root, "out", "video.mp4"));
if (!existsSync(video)) { console.error("Нет видео:", video); process.exit(2); }
mkdirSync(outDir, { recursive: true });

const SR = 22050;
const run = (cmd, a, o = {}) => spawnSync(cmd, a, { maxBuffer: 1 << 30, ...o });
const t2 = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, "0")}`;
const db = (e) => (e > 1e-12 ? 10 * Math.log10(e) : -120);
const fmt = (x, n = 1) => (Number.isFinite(x) ? x.toFixed(n) : "—");

// ── данные пайплайна (если есть) ──
const cuesPath = join(root, "out", "voiceover", "cues.json");
const vjPath = join(root, "out", "voiceover", "voiceover.json");
const cues = existsSync(cuesPath) ? JSON.parse(readFileSync(cuesPath, "utf8")) : null;
const lines = existsSync(vjPath) ? JSON.parse(readFileSync(vjPath, "utf8")) : [];

// ── базовые сведения ──
const pr = JSON.parse(run("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=codec_type,codec_name,duration,width,height,r_frame_rate", "-of", "json", video], { encoding: "utf8" }).stdout || "{}");
const vs = pr.streams?.find((s) => s.codec_type === "video");
const as = pr.streams?.find((s) => s.codec_type === "audio");
const total = Number(pr.format?.duration ?? 0);
const findings = []; // { sev: "ВАЖНО"|"ВНИМАНИЕ"|"ИНФО", area, t, msg }
const add = (sev, area, t, msg) => findings.push({ sev, area, t, msg });

if (!as) { add("ВАЖНО", "звук", 0, "в MP4 нет звуковой дорожки"); }
if (vs && as && Math.abs(Number(vs.duration) - Number(as.duration)) > 0.15)
  add("ВНИМАНИЕ", "синхронизация", Math.min(Number(vs.duration), Number(as.duration)), `длительности дорожек различаются: видео ${fmt(Number(vs.duration), 2)} с, звук ${fmt(Number(as.duration), 2)} с`);

// ── PCM микса ──
function decode(file, from = 0, len = 0) {
  const a = ["-v", "error", ...(from ? ["-ss", String(from)] : []), "-i", file, ...(len ? ["-t", String(len)] : []), "-vn", "-ac", "1", "-ar", String(SR), "-f", "f32le", "-"];
  const r = run("ffmpeg", a);
  const b = r.stdout;
  return new Float32Array(b.buffer, b.byteOffset, Math.floor(b.length / 4));
}
const mix = as ? decode(video) : new Float32Array(0);
const meanSq = (x, a, b) => { a = Math.max(0, Math.floor(a * SR)); b = Math.min(x.length, Math.floor(b * SR)); if (b <= a) return 0; let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return s / (b - a); };
const peakIn = (x, a, b) => { a = Math.max(0, Math.floor(a * SR)); b = Math.min(x.length, Math.floor(b * SR)); let m = 0; for (let i = a; i < b; i++) m = Math.max(m, Math.abs(x[i])); return m; };

// ── 1. громкость ──
let loud = null;
if (as) {
  const r = run("ffmpeg", ["-hide_banner", "-nostats", "-i", video, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8" });
  const err = r.stderr;
  const sum = err.slice(err.lastIndexOf("Summary:"));
  const g = (re) => { const m = re.exec(sum); return m ? parseFloat(m[1]) : NaN; };
  loud = { I: g(/I:\s*(-?[\d.]+) LUFS/), LRA: g(/LRA:\s*(-?[\d.]+) LU/), TP: g(/Peak:\s*(-?[\d.]+) dBFS/) };
  const st = [];
  for (const m of err.matchAll(/t:\s*([\d.]+)\s.*?M:\s*(-?[\d.]+|-inf)\s+S:\s*(-?[\d.]+|-inf)/g)) {
    const S = m[3] === "-inf" ? -120 : parseFloat(m[3]);
    st.push([parseFloat(m[1]), S]);
  }
  loud.short = st.filter((_, i) => i % 10 === 0); // раз в секунду
  if (Number.isFinite(loud.I)) {
    if (loud.I > -13) add("ВНИМАНИЕ", "громкость", 0, `общая громкость ${fmt(loud.I)} LUFS — громче типичных −14…−16 LUFS для соцсетей: платформа сама приглушит, возможны искажения`);
    else if (loud.I < -20) add("ВНИМАНИЕ", "громкость", 0, `общая громкость ${fmt(loud.I)} LUFS — тихо для телефона (ориентир −14…−16 LUFS)`);
    else add("ИНФО", "громкость", 0, `общая громкость ${fmt(loud.I)} LUFS, диапазон LRA ${fmt(loud.LRA)} LU — в норме для соцсетей`);
    if (loud.TP > -1) add("ВНИМАНИЕ", "громкость", 0, `true peak ${fmt(loud.TP)} dBTP выше −1 — запас под перекодирование платформой мал`);
  }
  // участки заметно громче/тише среднего (по short-term, окна ≥ 2 с)
  const flagRuns = (pred, label) => {
    let a = null;
    const emit = (b) => { if (a !== null && b - a >= 2) add("ВНИМАНИЕ", "громкость", a, `${label}: ${t2(a)}–${t2(b)}`); a = null; };
    for (const [t, S] of loud.short) { if (t > 3 && S > -100 && pred(S)) { if (a === null) a = t; } else emit(t); }
    emit(total);
  };
  if (Number.isFinite(loud.I)) {
    flagRuns((S) => S > loud.I + 5, `участок заметно громче среднего (> ${fmt(loud.I + 5)} LUFS)`);
    flagRuns((S) => S < loud.I - 9, `участок заметно тише среднего (< ${fmt(loud.I - 9)} LUFS)`);
  }
}

// ── 2. речь: SBR, синхронизация, темп ──
const speech = [];
if (cues && as) {
  for (const v of cues.voice) {
    const file = join(root, v.file);
    if (!existsSync(file)) continue;
    const dur = v.end - v.start;
    const voc = decode(file);
    const Ev = meanSq(voc, 0, dur);
    // сдвиг: кросс-корреляция огибающих (блоки по 5 мс)
    const B = Math.round(SR * 0.005);
    const env = (x, a, n) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < B; k++) { const p = a + i * B + k; s += p >= 0 && p < x.length ? x[p] * x[p] : 0; } o[i] = Math.sqrt(s / B); } return o; };
    const L = Math.min(Math.floor((dur + 0.2) / 0.005), Math.floor(voc.length / B));
    const ev = env(voc, 0, L);
    const R = 100; // ±0,5 с
    const em = env(mix, Math.round(v.start * SR) - R * B, L + 2 * R);
    const mu = (a) => a.reduce((s, x) => s + x, 0) / a.length;
    const mv = mu(ev);
    let best = -2, bestLag = 0;
    for (let lag = 0; lag <= 2 * R; lag++) {
      let sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0;
      for (let i = 0; i < L; i++) { const x = ev[i], y = em[i + lag]; sx += x; sy += y; sxy += x * y; sxx += x * x; syy += y * y; }
      const cov = sxy - (sx * sy) / L, vx = sxx - (sx * sx) / L, vy = syy - (sy * sy) / L;
      const c = cov / Math.sqrt(Math.max(vx * vy, 1e-18));
      if (c > best) { best = c; bestLag = lag; }
    }
    const offMs = (bestLag - R) * 5;
    // Точная оценка по форме волны: подбираем сдвиг (±300 отсчётов) и усиление g, затем остаток = микс − g·голос.
    // Так результат не зависит от того, насколько голос в миксе громче/тише исходного mp3.
    const base = Math.round(v.start * SR) + offMs * SR / 1000 | 0;
    const N = Math.min(voc.length, Math.round(dur * SR));
    const seg = Math.min(N, Math.round(1.5 * SR));
    let bl = 0, bc = -2;
    for (let lag = -300; lag <= 300; lag += 1) {
      let sxy = 0, sxx = 0, syy = 0;
      for (let i = 0; i < seg; i += 2) { const y = mix[base + lag + i] ?? 0, x = voc[i]; sxy += x * y; sxx += x * x; syy += y * y; }
      const c = sxy / Math.sqrt(Math.max(sxx * syy, 1e-18));
      if (c > bc) { bc = c; bl = lag; }
    }
    let sxy = 0, sxx = 0;
    for (let i = 0; i < N; i++) { const y = mix[base + bl + i] ?? 0, x = voc[i]; sxy += x * y; sxx += x * x; }
    const g = sxy / Math.max(sxx, 1e-18);
    let er = 0, ey = 0;
    for (let i = 0; i < N; i++) { const y = mix[base + bl + i] ?? 0, r = y - g * voc[i]; er += r * r; ey += y * y; }
    er /= Math.max(1, N); ey /= Math.max(1, N);
    const Evm = g * g * (sxx / Math.max(1, N)); // энергия голоса в миксе
    const bg = Math.max(er, 1e-12);
    const sbr = Math.min(40, db(Evm / bg));
    const fineMs = (offMs * SR / 1000 + bl) / SR * 1000;
    const waveCorr = bc;
    const words = (lines.find((l) => `public/audio/${l.scene}_${l.index}.mp3` === v.file)?.text ?? "").replace(/[«»]/g, "").trim().split(/\s+/).filter(Boolean).length;
    speech.push({ file: v.file.split("/").pop(), start: v.start, end: v.end, level: db(Evm), gainDb: 20 * Math.log10(Math.max(Math.abs(g), 1e-6)), bgLevel: db(bg), sbr, offMs: Math.round(fineMs), corr: Math.max(waveCorr, 0), envCorr: best, words, wps: words / Math.max(0.3, dur), text: lines.find((l) => `public/audio/${l.scene}_${l.index}.mp3` === v.file)?.text });
  }
  for (const s of speech) {
    if (s.corr < 0.5) continue;
    if (s.sbr < 8) add("ВНИМАНИЕ", "разборчивость", s.start, `${s.file}: грубая оценка по форме волны: запас мал (SBR ≈ ${fmt(s.sbr)} дБ — может занижать, решает точное измерение scripts/measure-sbr.mjs; фон ${fmt(s.bgLevel)} dBFS против речи ${fmt(s.level)})${s.text ? ` — «${s.text}»` : ""}`);
    else if (s.sbr < 14) add("ВНИМАНИЕ", "разборчивость", s.start, `${s.file}: запас речи над фоном мал (SBR ≈ ${fmt(s.sbr)} дБ, цель ≥ 14 дБ)`);
    if (s.corr < 0.5) add("ВНИМАНИЕ", "синхронизация", s.start, `${s.file}: голос плохо совпадает с исходным mp3 по форме волны (корреляция ${fmt(s.corr, 2)}) — оценки SBR и сдвига ненадёжны`);
    if (s.wps > 4.3 && s.words >= 4) add("ВНИМАНИЕ", "темп", s.start, `${s.file}: слишком быстро — ${fmt(s.wps)} слов/с (${s.words} слов за ${fmt(s.end - s.start, 2)} с); субтитры и речь трудно прочитать/услышать`);
  }
  const offs = speech.filter((s) => s.corr >= 0.5).map((s) => s.offMs).sort((a, b) => a - b);
  const med = offs.length ? offs[Math.floor(offs.length / 2)] : 0;
  for (const s of speech) if (s.corr >= 0.5 && Math.abs(s.offMs - med) > 60) add("ВНИМАНИЕ", "синхронизация", s.start, `${s.file}: голос сдвинут на ${s.offMs} мс (медиана по ролику ${med} мс, отклонение ${s.offMs - med} мс)`);
  if (offs.length) add(Math.abs(med) > 120 ? "ВНИМАНИЕ" : "ИНФО", "синхронизация", 0, `общий сдвиг голоса относительно плана — медиана ${med} мс (±60 мс считается незаметным; кодек AAC даёт ~20–50 мс)`);
  // начало: речь не должна стартовать поздно
  if (cues.voice.length) {
    const first = Math.min(...cues.voice.map((v) => v.start));
    add(first > 0.6 ? "ВНИМАНИЕ" : "ИНФО", "хук", first, `первая реплика начинается на ${fmt(first, 2)} с${first > 0.6 ? " — для удержания хук-фраза должна прозвучать в первые 0,5 с" : ""}`);
  }
}

// ── 3. паузы ──
if (as) {
  const W = Math.round(SR * 0.05);
  let run0 = null;
  const dead = [];
  for (let i = 0; i + W <= mix.length; i += W) {
    let s = 0; for (let k = 0; k < W; k++) s += mix[i + k] * mix[i + k];
    const quiet = db(s / W) < -55;
    const t = i / SR;
    if (quiet && run0 === null) run0 = t;
    if (!quiet && run0 !== null) { if (t - run0 >= 0.35) dead.push([run0, t]); run0 = null; }
  }
  if (run0 !== null && total - run0 >= 0.35) dead.push([run0, total]);
  for (const [a, b] of dead) {
    const intended = cues?.music?.cutAt != null && a > cues.music.cutAt - 0.5;
    add(intended ? "ИНФО" : "ВНИМАНИЕ", "паузы", a, `полная тишина ${fmt(b - a, 2)} с (${t2(a)}–${t2(b)})${intended ? " — после обрыва музыки, задумано" : " — «мёртвый воздух»: нет ни музыки, ни атмосферы"}`);
  }
  if (speech.length > 1) {
    const sorted = [...speech].sort((a, b) => a.start - b.start);
    for (let i = 1; i < sorted.length; i++) {
      const gap = sorted[i].start - sorted[i - 1].end;
      if (gap > 1.4) add("ВНИМАНИЕ", "паузы", sorted[i - 1].end, `пауза без речи ${fmt(gap, 2)} с (${t2(sorted[i - 1].end)}–${t2(sorted[i].start)}); если не задумана как драматическая — зритель может уйти`);
    }
    const last = Math.max(...sorted.map((s) => s.end));
    if (total - last > 4.5) add("ИНФО", "паузы", last, `после последней реплики ${fmt(total - last, 1)} с без речи (титры/хвост)`);
  }
}

// ── 4. музыка и эффекты ──
const music = [];
if (cues?.music && as) {
  for (const [a, b] of cues.music.windows) music.push({ a, b, level: db(meanSq(mix, a, b)) });
  const speechMed = speech.length ? [...speech].map((s) => s.level).sort((x, y) => x - y)[Math.floor(speech.length / 2)] : null;
  for (const m of music) {
    if (speechMed !== null) {
      const rel = m.level - speechMed;
      if (rel < -30) add("ВНИМАНИЕ", "музыка", m.a, `музыка в окне ${t2(m.a)}–${t2(m.b)} почти не слышна (${fmt(rel)} дБ относительно речи)`);
      if (rel > -6) add("ВНИМАНИЕ", "музыка", m.a, `музыка в окне ${t2(m.a)}–${t2(m.b)} слишком громкая (${fmt(rel)} дБ от речи) — будет мешать, когда начнётся голос`);
    }
  }
  if (!music.length) add("ИНФО", "музыка", 0, "окон «только музыка» нет (озвучка плотная): фон оценить по отдельному окну нельзя — смотрите verify-audio (низкий диапазон)");
  else add("ИНФО", "музыка", music[0].a, `окон «только музыка»: ${music.length}, средний уровень ${fmt(music.reduce((s, m) => s + m.level, 0) / music.length)} dBFS`);
}
const sfxRes = [];
if (cues?.sfx?.length && as) {
  const voiceAt = (a, b) => cues.voice.some((v) => a < v.end && b > v.start);
  for (const s of cues.sfx) {
    const pk = db(Math.pow(peakIn(mix, s.t, s.t + 0.4), 2));
    const base = db(meanSq(mix, s.t - 0.7, s.t - 0.1));
    const prom = pk - base;
    const underVoice = voiceAt(s.t, s.t + 0.4);
    sfxRes.push({ name: s.name, t: s.t, prom, underVoice });
    if (s.t < 0.7) continue;
    if (prom < 3 && s.name !== "riser") add(underVoice ? "ИНФО" : "ВНИМАНИЕ", "эффекты", s.t, `эффект «${s.name}» едва заметен над фоном (+${fmt(prom)} дБ)${underVoice ? ", идёт под речью" : " — усилить или перенести в паузу"}`);
  }
  const weak = sfxRes.filter((s) => s.prom < 3 && s.name !== "riser").length;
  add("ИНФО", "эффекты", 0, `эффектов: ${sfxRes.length}, заметных над фоном (≥ +3 дБ): ${sfxRes.length - weak}, под речью: ${sfxRes.filter((s) => s.underVoice).length}`);
}

// ── 5. картинка: смены плана и их согласование со звуком ──
let cutsT = [];
{
  const W = 54, H = 96, FPS = 30;
  const r = run("ffmpeg", ["-v", "error", "-i", video, "-vf", `fps=${FPS},scale=${W}:${H}:flags=area,format=gray`, "-f", "rawvideo", "-"]);
  const buf = r.stdout, fsz = W * H, n = Math.floor(buf.length / fsz);
  const df = [];
  for (let i = 1; i < n; i++) { let s = 0; const a = i * fsz, b = (i - 1) * fsz; for (let k = 0; k < fsz; k++) s += Math.abs(buf[a + k] - buf[b + k]); df.push(s / fsz); }
  // склейка = одиночный всплеск разницы кадров, заметно выше соседей и локального фона (движение камеры даёт плавный рост, не всплеск)
  for (let i = 2; i < df.length - 2; i++) {
    const nb = Math.max(df[i - 1], df[i + 1]);
    const loc = df.slice(Math.max(0, i - 15), i + 16).sort((a, b) => a - b)[15];
    if (!(df[i] > 4 && df[i] > 2.5 * nb && df[i] > 3 * loc)) continue;
    // настоящая склейка «держится»: кадр после неё заметно отличается от кадра до неё (вспышки, тряска и мерцание возвращаются)
    let pd = 0; const a = (i + 3) * fsz, b = (i - 1) * fsz;
    if (a + fsz <= buf.length) { for (let k = 0; k < fsz; k++) pd += Math.abs(buf[a + k] - buf[b + k]); pd /= fsz; }
    if (pd > 0.6 * df[i]) cutsT.push((i + 1) / FPS);
  }
  // длинные участки без смены плана и без заметного движения
  let calm = null;
  for (let i = 0; i < df.length; i++) {
    const q = df[i] < 2.5;
    if (q && calm === null) calm = i; if (!q && calm !== null) { if ((i - calm) / FPS >= 2.0) add("ВНИМАНИЕ", "картинка", calm / FPS, `статичный кадр ${fmt((i - calm) / FPS, 1)} с (${t2(calm / FPS)}–${t2(i / FPS)})`); calm = null; }
  }
  let prev = 0;
  for (const c of [...cutsT, total]) { if (c - prev > 5) add("ВНИМАНИЕ", "картинка", prev, `${fmt(c - prev, 1)} с без смены плана (${t2(prev)}–${t2(c)}) — добавить крупный план/вставку`); prev = c; }
  add("ИНФО", "картинка", 0, `резких смен плана: ${cutsT.length}, в среднем раз в ${fmt(total / Math.max(1, cutsT.length))} с`);
  if (cues) {
    const accents = [...cues.sfx.map((s) => s.t), ...cues.voice.map((v) => v.start)];
    if (cues.music?.cutAt != null) accents.push(cues.music.cutAt);
    let sync = 0; const lone = [];
    for (const c of cutsT) { const d = Math.min(...accents.map((x) => Math.abs(x - c))); if (d <= 0.2) sync++; else lone.push(c); }
    add("ИНФО", "синхронизация", 0, `смен плана со звуковым акцентом (голос/эффект в пределах ±0,2 с): ${sync} из ${cutsT.length}`);
    if (lone.length && cutsT.length) add("ИНФО", "синхронизация", lone[0], `смены плана без звукового акцента: ${lone.slice(0, 12).map(t2).join(", ")}${lone.length > 12 ? "…" : ""} — тихие склейки; для рывка добавьте whoosh/удар`);
  }
}

// ── 6. Earshot (необязательное приложение) ──
let earshot = null;
const esPath = join(outDir, "earshot", "summary.json");
if (existsSync(esPath)) { try { earshot = JSON.parse(readFileSync(esPath, "utf8")); } catch { /* ignore */ } }

// ── отчёт ──
findings.sort((a, b) => ({ "ВАЖНО": 0, "ВНИМАНИЕ": 1, "ИНФО": 2 })[a.sev] - ({ "ВАЖНО": 0, "ВНИМАНИЕ": 1, "ИНФО": 2 })[b.sev] || a.t - b.t);
const count = (s) => findings.filter((f) => f.sev === s).length;
let md = `# Отчёт по звуку и картинке\n\n`;
md += `Файл: \`${video.split("/").slice(-2).join("/")}\` · ${fmt(total, 2)} с · ${vs ? `${vs.width}×${vs.height}, ${vs.r_frame_rate}` : "нет видео"} · звук: ${as?.codec_name ?? "нет"}\n\n`;
md += `**Итого:** важных замечаний — ${count("ВАЖНО")}, требующих внимания — ${count("ВНИМАНИЕ")}, справочно — ${count("ИНФО")}.\n\n`;
if (loud) md += `**Громкость:** ${fmt(loud.I)} LUFS · LRA ${fmt(loud.LRA)} LU · true peak ${fmt(loud.TP)} dBTP\n\n`;
md += `> Разборчивость речи — оценка: исходный mp3 реплики совмещается с миксом по форме волны, остаток (микс − g·голос) считается фоном. Earshot речь не анализирует (так указано в его документации). Окончательное суждение — на слух.\n\n`;
for (const area of ["разборчивость", "громкость", "музыка", "эффекты", "паузы", "хук", "темп", "синхронизация", "картинка", "звук"]) {
  const fs = findings.filter((f) => f.area === area);
  if (!fs.length) continue;
  md += `## ${area[0].toUpperCase()}${area.slice(1)}\n\n`;
  for (const f of fs) md += `- **${f.sev}** [${t2(f.t)}] ${f.msg}\n`;
  md += "\n";
}
if (speech.length) {
  md += `## Таблица реплик\n\n| Время | Файл | Речь в миксе, dBFS | Фон, dBFS | SBR, дБ | Усиление vs mp3, дБ | Сдвиг, мс | Корр. | Слов/с |\n|---|---|---|---|---|---|---|---|---|\n`;
  for (const s of speech.sort((a, b) => a.start - b.start)) md += `| ${t2(s.start)} | ${s.file} | ${fmt(s.level)} | ${fmt(s.bgLevel)} | ${fmt(s.sbr)} | ${fmt(s.gainDb)} | ${s.offMs} | ${fmt(s.corr, 2)} | ${fmt(s.wps)} |\n`;
  md += "\n";
}
if (cutsT.length) md += `## Смены плана (${cutsT.length})\n\n${cutsT.map(t2).join(" · ")}\n\n`;
md += `## Earshot\n\n`;
if (!earshot) md += `Earshot в этом запуске не выполнялся (в workflow выбрано \`earshot = off\` или шаг не дошёл до записи результатов).\n`;
else {
  md += `Режим: \`${earshot.mode}\`. Результаты команд (подробные выводы — в папке \`earshot/\` артефакта):\n\n| Команда | Код | Время, с | Файл |\n|---|---|---|---|\n`;
  for (const c of earshot.commands) md += `| \`${c.cmd}\` | ${c.code} | ${fmt(c.sec, 0)} | ${c.file ?? "—"} |\n`;
  md += "\n";
  for (const c of earshot.commands) {
    const f = c.file && join(outDir, "earshot", c.file);
    if (f && existsSync(f) && c.code === 0) md += `<details><summary>${c.cmd}</summary>\n\n\`\`\`\n${readFileSync(f, "utf8").split("\n").slice(0, 60).join("\n")}\n\`\`\`\n\n</details>\n\n`;
  }
}
writeFileSync(join(outDir, "report.md"), md);
writeFileSync(join(outDir, "report.json"), JSON.stringify({ video, total, loud: loud && { I: loud.I, LRA: loud.LRA, TP: loud.TP }, findings, speech, music, sfx: sfxRes, cuts: cutsT, earshot }, null, 2));
console.log(md);
console.log(`\nОтчёт: ${join(outDir, "report.md")}`);
// --strict: жёсткая проверка разборчивости (CI): ни одна реплика не должна иметь запас голоса над фоном < 8 дБ
if (STRICT) {
  const bad = findings.filter((f) => f.sev === "ВАЖНО");
  if (bad.length) { console.error(`\nFAIL: ${bad.length} важных замечаний (речь забита фоном / нет звука):\n${bad.map((f) => `  [${t2(f.t)}] ${f.msg}`).join("\n")}`); process.exit(1); }
  console.log("\nПроверка разборчивости речи пройдена (SBR ≥ 8 дБ у всех реплик)");
}
