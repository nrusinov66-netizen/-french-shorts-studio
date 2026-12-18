#!/usr/bin/env node
// Подбор постоянного мужского голоса: список доступных голосов, бесплатные французские мужские из библиотеки,
// короткая тестовая озвучка кандидатов и инструментальный анализ аудио. Ключ берётся из ELEVENLABS_API_KEY и нигде не печатается.
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const KEY = process.env.ELEVENLABS_API_KEY;
if (!KEY) { console.error("нет ELEVENLABS_API_KEY"); process.exit(1); }
const API = "https://api.elevenlabs.io";
const H = { "xi-api-key": KEY, "content-type": "application/json" };
const out = "out/voice-scout"; mkdirSync(out, { recursive: true });
const get = async (p) => { const r = await fetch(API + p, { headers: H }); const t = await r.text(); if (!r.ok) throw new Error(`${r.status} ${p}: ${t.slice(0, 200)}`); return JSON.parse(t); };

const TEXT = "Il est minuit. Dans l’ascenseur, le bouton du treizième étage vient de s’allumer… Mon immeuble n’a que douze étages. Alors, qui l’a appuyé ? Je retiens mon souffle. Et la porte s’ouvre.";
const sub = await get("/v1/user/subscription");
console.log(`Тариф: ${sub.tier}, символов: ${sub.character_count}/${sub.character_limit}`);

// 1. Голоса аккаунта
const mine = (await get("/v1/voices")).voices;
console.log(`\nГолоса аккаунта (${mine.length}):`);
for (const v of mine) console.log(` - ${v.name} | ${v.voice_id} | ${v.category} | ${JSON.stringify(v.labels ?? {})}`);

// 2. Бесплатные французские мужские голоса библиотеки
let lib = [];
try {
  const q = new URLSearchParams({ language: "fr", gender: "male", page_size: "100", sort: "usage_character_count_1y" });
  lib = (await get(`/v1/shared-voices?${q}`)).voices ?? [];
} catch (e) { console.log("библиотека недоступна:", e.message); }
const free = lib.filter((v) => v.free_users_allowed !== false);
console.log(`\nБиблиотека: французских мужских ${lib.length}, доступных бесплатным аккаунтам ${free.length}`);
for (const v of free.slice(0, 25)) console.log(` * ${v.name} | ${v.voice_id} | ${v.accent ?? ""} | ${v.age ?? ""} | ${v.descriptive ?? ""} | ${v.use_case ?? ""} | cat=${v.category} | использований/год ${v.usage_character_count_1y}`);

// 3. Кандидаты: мужские голоса аккаунта + 3 лучших бесплатных библиотечных
const cand = [];
for (const v of mine) if (v.category === "premade" && /^(Brian|Adam|Daniel|Bill|Eric) /.test(v.name)) cand.push({ id: v.voice_id, name: v.name, src: "account", labels: v.labels });
const want = /deep|whisper|thriller|dark|husky|raspy|gravel/i;
const pick = free.filter((v) => want.test(`${v.descriptive} ${v.name}`) && v.use_case === "narrative_story").slice(0, 4);
if (process.env.TRY_LIBRARY === "1") for (const v of pick) cand.push({ id: v.voice_id, name: v.name, src: "library", owner: v.public_owner_id, labels: { descriptive: v.descriptive, accent: v.accent } });
const myIds = new Set(mine.map((v) => v.voice_id));
const maxTest = Number(process.env.MAX_TEST ?? 6);

const f0 = (file) => {
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
  const b = r.stdout; const x = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.length / 4));
  const N = 640, hop = 320, res = []; let rmsAll = 0;
  for (let i = 0; i + N < x.length; i += hop) {
    let e = 0; for (let k = 0; k < N; k++) e += x[i + k] * x[i + k]; e /= N; rmsAll += e;
    if (e < 1e-4) continue;
    let best = 0, bl = 0;
    for (let l = 53; l <= 267; l++) { let s = 0; for (let k = 0; k + l < N; k++) s += x[i + k] * x[i + k + l]; if (s > best) { best = s; bl = l; } }
    if (bl && best / (e * N) > 0.5) res.push(16000 / bl);
  }
  res.sort((a, b) => a - b);
  return { median: res.length ? res[Math.floor(res.length / 2)] : NaN, voicedFrames: res.length };
};
const loud = (file) => {
  const o = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const t = o.slice(o.lastIndexOf("Summary:"));
  return { lufs: parseFloat((t.match(/I:\s+(-?[\d.]+)\s+LUFS/) ?? [])[1]), tp: parseFloat((t.match(/Peak:\s+(-?[\d.]+)\s+dBFS/) ?? [])[1]) };
};
const dur = (file) => parseFloat(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }).stdout);

const results = [];
let tested = 0;
for (const c of cand) {
  if (tested >= maxTest) break;
  if (c.src === "library" && !myIds.has(c.id)) {
    const r = await fetch(`${API}/v1/voices/add/${c.owner}/${c.id}`, { method: "POST", headers: H, body: JSON.stringify({ new_name: `scout ${c.name}`.slice(0, 40) }) });
    if (!r.ok) { console.log(`- ${c.name}: добавить из библиотеки нельзя (${r.status}: ${(await r.text()).slice(0, 160)})`); results.push({ ...c, error: `add ${r.status}` }); continue; }
    const j = await r.json(); c.id = j.voice_id ?? c.id; c.added = true;
  }
  const body = { text: TEXT, model_id: "eleven_multilingual_v2", language_code: "fr", voice_settings: { stability: 0.38, similarity_boost: 0.8, style: 0.55, speed: 1.1, use_speaker_boost: true } };
  const r = await fetch(`${API}/v1/text-to-speech/${c.id}?output_format=mp3_44100_128`, { method: "POST", headers: H, body: JSON.stringify(body) });
  if (!r.ok) { console.log(`- ${c.name}: озвучка недоступна (${r.status}: ${(await r.text()).slice(0, 200)})`); results.push({ ...c, error: `tts ${r.status}` }); continue; }
  const file = `${out}/${c.name.replace(/[^\w]+/g, "_")}.mp3`;
  writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  tested++;
  const d = dur(file), l = loud(file), p = f0(file);
  results.push({ ...c, file, seconds: +d.toFixed(2), charsPerSec: +(TEXT.length / d).toFixed(1), lufs: l.lufs, peak: l.tp, f0: Math.round(p.median), voiced: p.voicedFrames });
}

// 4. Voice Design (доступно на бесплатном тарифе): создаём свой французский «нуар»-голос рассказчика
let designed = null;
if (process.env.DESIGN !== "0") {
  const desc = "Voix masculine française grave et profonde, légèrement rauque, accent parisien naturel, ton de narrateur de thriller psychologique, débit rapide et tendu, pauses dramatiques, expressif et captivant";
  const r = await fetch(`${API}/v1/text-to-voice/design`, { method: "POST", headers: H, body: JSON.stringify({ voice_description: desc, text: TEXT + " Personne ne sait ce qui m’attend derrière cette porte, et pourtant, je fais un pas en avant.", model_id: "eleven_multilingual_ttv_v2", auto_generate_text: false }) });
  if (!r.ok) console.log("Voice Design недоступен:", r.status, (await r.text()).slice(0, 200));
  else {
    const j = await r.json(); const rows = [];
    for (const [i, pv] of (j.previews ?? []).entries()) {
      const file = `${out}/design_${i}.mp3`; writeFileSync(file, Buffer.from(pv.audio_base_64, "base64"));
      const d = dur(file), l = loud(file), p = f0(file);
      rows.push({ id: pv.generated_voice_id, file, seconds: +d.toFixed(2), lufs: l.lufs, peak: l.tp, f0: Math.round(p.median), voiced: p.voicedFrames });
      console.log(`design_${i} | ${pv.generated_voice_id} | ${d.toFixed(1)} с | ${l.lufs} LUFS | пик ${l.tp} | F0 ${Math.round(p.median)} Гц (кадров ${p.voicedFrames})`);
    }
    // выбираем самый глубокий при достаточной озвученности (≥ 85 % от максимума)
    const maxV = Math.max(...rows.map((x) => x.voiced));
    const ok = rows.filter((x) => x.voiced >= 0.85 * maxV && x.f0 >= 75).sort((a, b) => a.f0 - b.f0);
    const best = ok[0] ?? rows[0];
    if (best && process.env.SAVE_DESIGN === "1") {
      const sv = await fetch(`${API}/v1/text-to-voice`, { method: "POST", headers: H, body: JSON.stringify({ voice_name: "Narrateur Noir FR", voice_description: desc, generated_voice_id: best.id }) });
      if (!sv.ok) console.log("сохранить голос нельзя:", sv.status, (await sv.text()).slice(0, 200));
      else { designed = await sv.json(); console.log(`СОХРАНЁН голос Narrateur Noir FR | ${designed.voice_id}`); }
    }
  }
}
console.log("\n== РЕЗУЛЬТАТЫ ==");
for (const r of results) console.log(r.error ? `${r.name}: ОШИБКА ${r.error}` : `${r.name} | ${r.id} | ${r.src} | ${r.seconds} с | ${r.charsPerSec} зн/с | ${r.lufs} LUFS | пик ${r.peak} | медианный F0 ${r.f0} Гц (озвуч. кадров ${r.voiced})`);
writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 1));
