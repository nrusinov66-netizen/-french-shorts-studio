// Проверка звука в готовом MP4:  node scripts/verify-audio.mjs [out/video.mp4]
// Требует out/voiceover/cues.json (создаётся `npm run voiceover`) и ffmpeg/ffprobe.
// Проверяет: звуковая дорожка есть; озвучка и эффекты слышны в своих окнах; музыка действительно в файле
// (окна «только музыка», низкий диапазон дрона, обрыв в финале); нет клиппинга; нет резких скачков громкости.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const video = resolve(process.argv[2] ?? join(root, "out", "video.mp4"));
const cuesPath = join(root, "out", "voiceover", "cues.json");
if (!existsSync(video)) { console.error("Нет видео:", video); process.exit(2); }
if (!existsSync(cuesPath)) { console.error("Нет cues.json — сначала npm run voiceover"); process.exit(2); }
const cues = JSON.parse(readFileSync(cuesPath, "utf8"));
const story = JSON.parse(readFileSync(join(root, "story", "story.json"), "utf8"));
const endCard = story.meta.endCard ? story.meta.endCardDuration ?? 3 : 0;

const probe = spawnSync("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=codec_name:format=duration", "-of", "json", video], { encoding: "utf8" });
const pj = JSON.parse(probe.stdout || "{}");
let fails = 0;
const fail = (m) => { fails++; console.log("FAIL", m); };
const ok = (m) => console.log("ok  ", m);
if (!pj.streams?.length) { console.error("FAIL: в MP4 нет звуковой дорожки"); process.exit(1); }
const dur = Number(pj.format.duration);
console.log(`Аудиодорожка: ${pj.streams[0].codec_name}, длительность ${dur.toFixed(2)} с (ожидалось ≈ ${(cues.totalSec + endCard).toFixed(2)} с)`);
if (Math.abs(dur - (cues.totalSec + endCard)) > 1.5) fail("длительность не совпадает с историей");

function stats(t, d, filter = "") {
  const af = (filter ? filter + "," : "") + "volumedetect";
  const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-ss", String(Math.max(0, t)), "-t", String(d), "-i", video, "-vn", "-af", af, "-f", "null", "-"], { encoding: "utf8" });
  const g = (k) => { const m = new RegExp(`${k}:\\s*(-?[\\d.]+|-inf) dB`).exec(r.stderr); return m ? (m[1] === "-inf" ? -120 : parseFloat(m[1])) : -120; };
  return { mean: g("mean_volume"), max: g("max_volume") };
}

// 1) озвучка и эффекты
// допуск 0,05 с на округления: эффект, поставленный ровно на конец речи, не считаем лежащим «под голосом»
const overlapsVoice = (a, b) => cues.voice.some((v) => a < v.end - 0.05 && b > v.start);
for (const v of cues.voice) {
  const { max } = stats(v.start + 0.1, Math.min(0.6, v.end - v.start - 0.1));
  max > -45 ? ok(`голос ${v.file.split("/").pop()} @${v.start.toFixed(2)}с ${max.toFixed(1)} дБ`) : fail(`голос ${v.file} @${v.start.toFixed(2)}с: тишина (${max} дБ)`);
}
let sfxChecked = 0, sfxSkipped = 0;
for (const s of cues.sfx) {
  // Эффект проверяем в «свободном» окне без речи: целиком (0,8 с) или хотя бы по атаке (0,25 с), если дальше идёт голос.
  const full = !overlapsVoice(s.t, s.t + 0.8);
  const attack = !full && s.name !== "riser" && !overlapsVoice(s.t, s.t + 0.27);
  if (!full && !attack) { sfxSkipped++; console.log(`skip ${s.name}@${s.t.toFixed(2)}с (целиком под голосом)`); continue; }
  const { max } = stats(s.t + 0.02, full ? 0.8 : 0.25);
  sfxChecked++;
  max > -45 ? ok(`эффект ${s.name} @${s.t.toFixed(2)}с ${max.toFixed(1)} дБ${attack ? " (по атаке, дальше речь)" : ""}`) : fail(`эффект ${s.name} @${s.t.toFixed(2)}с: тишина (${max} дБ)`);
}
console.log(`Эффекты: проверено ${sfxChecked} из ${cues.sfx.length}, пропущено ${sfxSkipped} (целиком под речью)`);

// 2) музыка и атмосфера
const m = cues.music;
if (!m || m.cutAt === null) {
  console.log("skip: у финала нет musicCut — проверка обрыва пропущена");
} else {
  const post = stats(m.afterCut[0], m.afterCut[1] - m.afterCut[0]);
  const postLow = stats(m.afterCut[0], m.afterCut[1] - m.afterCut[0], "highpass=f=40,lowpass=f=110");
  post.mean > -60 ? ok(`атмосфера слышна после обрыва музыки: ${post.mean.toFixed(1)} дБ`) : fail(`после обрыва полная тишина (${post.mean} дБ): атмосфера не попала в MP4`);
  // низкий диапазон (дрон/бас музыки): до обрыва заметно выше, чем после
  const preLow = stats(Math.max(0, m.cutAt - 40), 39, "highpass=f=40,lowpass=f=110");
  preLow.mean > postLow.mean + 8 ? ok(`музыка (низкий диапазон) в MP4: ${preLow.mean.toFixed(1)} дБ до обрыва против ${postLow.mean.toFixed(1)} дБ после`) : fail(`музыки в MP4 нет: низкий диапазон ${preLow.mean.toFixed(1)} дБ до обрыва против ${postLow.mean.toFixed(1)} дБ после`);
  // обрыв: непосредственно перед ним громко, сразу после — тихо
  // (низкие частоты ниже 200 Гц: там аккорд и бочка музыки, а не голос)
  const pre = stats(m.cutAt - 0.5, 0.3, "lowpass=f=200");
  const postB = stats(m.afterCut[0], m.afterCut[1] - m.afterCut[0], "lowpass=f=200");
  pre.max > postB.max + 15 ? ok(`резкий обрыв музыки: ${pre.max.toFixed(1)} → ${postB.max.toFixed(1)} дБ (ниже 200 Гц)`) : fail(`обрыва не слышно: ${pre.max.toFixed(1)} → ${postB.max.toFixed(1)} дБ`);
  // окна «только музыка» выше, чем после обрыва
  let good = 0;
  for (const [a, b] of m.windows) {
    const w = stats(a, b - a);
    const pass = w.mean > post.mean + 4;
    good += pass ? 1 : 0;
    console.log(`${pass ? "ok  " : "FAIL"} окно «только музыка» @${a}–${b}с: ${w.mean.toFixed(1)} дБ (после обрыва ${post.mean.toFixed(1)})`);
  }
  if (m.windows.length && good < m.windows.length) fail("в окнах без голоса и эффектов музыка не слышна");
  if (!m.windows.length) console.log("note: окон «только музыка» нет (озвучка плотная) — музыка подтверждена по низкому диапазону");
}

// 3) клиппинг и итоговая громкость
const all = stats(0, dur + 1);
all.max <= -0.3 ? ok(`клиппинга нет: пик ${all.max.toFixed(1)} дБ`) : fail(`возможен клиппинг: пик ${all.max.toFixed(1)} дБ`);
{
  const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", video, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 1 << 28 });
  const sum = r.stderr.slice(r.stderr.lastIndexOf("Summary:"));
  const g = (re) => { const x = re.exec(sum); return x ? parseFloat(x[1]) : NaN; };
  const I = g(/I:\s*(-?[\d.]+) LUFS/), TP = g(/Peak:\s*(-?[\d.]+) dBFS/);
  console.log(`Громкость: ${I} LUFS, true peak ${TP} dBTP`);
  I >= -17.5 && I <= -14.5 ? ok(`итоговая громкость ${I} LUFS (цель −16 ±1,5)`) : fail(`громкость ${I} LUFS вне диапазона −17,5…−14,5`);
  TP <= -1 ? ok(`true peak ${TP} dBTP ≤ −1`) : fail(`true peak ${TP} dBTP выше −1`);
}

// 4) резкие скачки громкости (окна по 0,25 с); у эффектов и реплик скачок задуман — считаем только «беспричинные»
{
  const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", video, "-vn", "-af", "asetnsamples=n=11025:p=0,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level:file=-", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 1 << 28 });
  const rms = [...r.stdout.matchAll(/RMS_level=(-?[\d.]+|-inf)/g)].map((x) => (x[1] === "-inf" ? -120 : parseFloat(x[1])));
  const near = (t) => [...cues.busy, ...cues.voice.map((v) => [v.start - 0.3, v.start + 0.5]), ...cues.sfx.map((s) => [s.t - 0.3, s.t + 0.5])].some(([a, b]) => t >= a - 0.3 && t <= b + 0.3) || (m?.cutAt != null && Math.abs(t - m.cutAt) < 0.6) || t < 1.2 || t > cues.totalSec - 0.3;
  const jumps = [];
  for (let i = 1; i < rms.length; i++) {
    const t = i * 0.25;
    if (rms[i] > -60 && rms[i - 1] > -60 && Math.abs(rms[i] - rms[i - 1]) > 14 && !near(t)) jumps.push(`${t.toFixed(2)}с (${rms[i - 1].toFixed(0)}→${rms[i].toFixed(0)} дБ)`);
  }
  console.log(jumps.length ? `WARN резкие беспричинные скачки: ${jumps.join(", ")}` : `ok   беспричинных скачков громкости нет (${rms.length} окон по 0,25 с)`);
}

if (fails) { console.error(`\n${fails} проверок звука не пройдено`); process.exit(1); }
console.log("\nЗвук в MP4 проверен.");
