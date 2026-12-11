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

const voiceFor = (speaker) =>
  speaker === "narrator" ? story.meta.narratorVoiceId : story.characters[speaker]?.voiceId;

// Рассказчик читает ровно и мрачно, персонажи — живее.
const settings = (speaker) =>
  speaker === "narrator"
    ? { stability: 0.55, similarity_boost: 0.8, style: 0.35, use_speaker_boost: true }
    : { stability: 0.38, similarity_boost: 0.8, style: 0.55, use_speaker_boost: true };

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
      body: JSON.stringify({ text: clean(line.text), model_id: model, voice_settings: settings(line.speaker) }),
    });
    if (!res.ok) {
      console.error(`ElevenLabs ${res.status} для ${scene.id}[${i}]: ${(await res.text()).slice(0, 300)}`);
      if (res.status === 402)
        console.error("Голос из Voice Library недоступен на бесплатном тарифе. Укажите в story.json голос категории premade (Default voices) из вашего аккаунта.");
      process.exit(1);
    }
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    console.log(`✔ ${scene.id}_${i}.mp3  (${line.speaker})`);
    made++;
  }
}
console.log(`Сгенерировано: ${made}, пропущено: ${skipped}`);

const r = spawnSync("node", [join(root, "scripts", "export-script.mjs"), "--link"], { stdio: "inherit" });
process.exit(r.status ?? 1);
