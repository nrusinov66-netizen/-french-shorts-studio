#!/usr/bin/env node
// Озвучка всех реплик через ElevenLabs API и подключение файлов к story.json.
//   ELEVENLABS_API_KEY=... node scripts/generate-voice.mjs
// Голоса: characters.<id>.voiceId и meta.narratorVoiceId в story/story.json.
// Реплики с "tts": false пропускаются. Уже существующие файлы не перегенерируются (экономия кредитов).
// Нужен Node 18+ и (для подгонки длительности) ffprobe.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const key = process.env.ELEVENLABS_API_KEY;
if (!key) {
  console.error("Не задан ELEVENLABS_API_KEY (в GitHub: Settings → Secrets and variables → Actions).");
  process.exit(1);
}
const model = process.env.ELEVEN_MODEL || "eleven_multilingual_v2";
const story = JSON.parse(readFileSync(join(root, "story", "story.json"), "utf8"));
const outDir = join(root, "public", "audio");
mkdirSync(outDir, { recursive: true });

// Режим одного диктора: story.meta.narratorVoiceId читает ВСЕ реплики (голоса персонажей не используются).
// Если у реплики speaker не "narrator", а у персонажа нет voiceId — читает диктор.
// meta.singleVoice: true — ВСЕ реплики (и «реплики» персонажей) читает один и тот же голос story.meta.narratorVoiceId.
const voiceFor = (speaker) =>
  story.meta.singleVoice || speaker === "narrator" ? story.meta.narratorVoiceId : story.characters[speaker]?.voiceId || story.meta.narratorVoiceId;

// Каждая реплика выравнивается до одной целевой громкости (LUFS), чтобы голос всегда стоял над музыкой и эффектами
// одинаково, независимо от интонации (tone). ffmpeg есть на раннере; без него файл остаётся как есть.
const VOICE_LUFS = Number(process.env.VOICE_LUFS ?? -17);
function normalizeVoice(file) {
  const m = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8" });
  if (m.error) { console.warn("ffmpeg не найден — выравнивание громкости голоса пропущено"); return null; }
  const sum = m.stderr.slice(m.stderr.lastIndexOf("Summary:"));
  let lufs = parseFloat((/I:\s*(-?[\d.]+) LUFS/.exec(sum) ?? [])[1]);
  if (!Number.isFinite(lufs) || lufs < -60) {
    const v = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" });
    const mv = parseFloat((/mean_volume:\s*(-?[\d.]+) dB/.exec(v.stderr) ?? [])[1]);
    if (!Number.isFinite(mv)) return null;
    lufs = mv - 3; // грубо: короткая реплика короче окна LUFS
  }
  const gain = Math.max(-12, Math.min(18, VOICE_LUFS - lufs));
  const tmp = `${file}.norm.mp3`;
  const r = spawnSync("ffmpeg", ["-y", "-v", "error", "-i", file, "-af", `volume=${gain.toFixed(2)}dB,alimiter=limit=0.89:level=false:attack=3:release=40`, "-ar", "44100", "-b:a", "192k", tmp]);
  if (r.status !== 0) { console.warn(`нормализация ${file} не удалась — оставлен исходный mp3`); return null; }
  writeFileSync(file, readFileSync(tmp));
  spawnSync("rm", ["-f", tmp]);
  return { from: lufs, gain };
}

// Один и тот же голос, но подача меняется по сюжету (line.tone): спокойно / напряжённо / шёпотом / жёстко.
const TONES = {
  // speed — множитель темпа ElevenLabs (1 = как раньше). Разные подачи ускорены по-разному (≈ +6…+14 %).
  calm: { stability: 0.55, similarity_boost: 0.8, style: 0.35, speed: 1.08 },
  tense: { stability: 0.38, similarity_boost: 0.8, style: 0.55, speed: 1.1 },
  whisper: { stability: 0.7, similarity_boost: 0.8, style: 0.2, speed: 1.05 },
  punch: { stability: 0.3, similarity_boost: 0.8, style: 0.7, speed: 1.12 },
  climax: { stability: 0.25, similarity_boost: 0.8, style: 0.85, speed: 1.04 },
};
const settings = (line) => {
  const s = { ...(TONES[line.tone] ?? TONES.calm), use_speaker_boost: true };
  if (typeof line.speed === "number") s.speed = Math.min(1.2, Math.max(0.7, line.speed));
  return s;
};

const clean = (t) => t.replace(/[«»]/g, "").replace(/\s+/g, " ").trim();

let made = 0, skipped = 0;
for (const scene of story.scenes) {
  for (let i = 0; i < scene.lines.length; i++) {
    const line = scene.lines[i];
    const file = join(outDir, `${scene.id}_${i}.mp3`);
    const voice = voiceFor(line.speaker);
    if (line.tts === false || !voice || existsSync(file)) {
      if (!voice && line.tts !== false) console.warn(`нет voiceId для «${line.speaker}» (${scene.id}[${i}]) — пропуск`);
      skipped++;
      continue;
    }
    const res = await fetch(`${process.env.ELEVEN_API_BASE || "https://api.elevenlabs.io"}/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({ text: clean(line.text), model_id: model, language_code: "fr", voice_settings: settings(line) }),
    });
    if (!res.ok) {
      console.error(`ElevenLabs ${res.status} для ${scene.id}[${i}]: ${(await res.text()).slice(0, 300)}`);
      if (res.status === 402)
        console.error("Голос из Voice Library недоступен через API на этом тарифе. Добавьте голос в «My Voices» аккаунта/перейдите на платный тариф либо подтвердите другой голос — подстановку делать самостоятельно нельзя.");
      process.exit(1);
    }
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    const nrm = normalizeVoice(file);
    console.log(`✔ ${scene.id}_${i}.mp3  (${line.speaker} → голос ${voice})${nrm ? `, ${nrm.from.toFixed(1)} → ${VOICE_LUFS} LUFS (${nrm.gain >= 0 ? "+" : ""}${nrm.gain.toFixed(1)} дБ)` : ""}`);
    made++;
  }
}
console.log(`Сгенерировано: ${made}, пропущено: ${skipped}`);

const r = spawnSync("node", [join(root, "scripts", "export-script.mjs"), "--link"], { stdio: "inherit" });
process.exit(r.status ?? 1);
