#!/usr/bin/env node
// Бесплатное ускорение уже готовой озвучки (без ElevenLabs): atempo сохраняет высоту голоса.
// Темп разный по подачам (tone): calm +8 %, tense +10 %, whisper +5 %, punch +12 %, climax +4 %; у реплики можно задать `speed`.
// После ускорения громкость снова выравнивается до −17 LUFS, как в generate-voice.mjs.
//   node scripts/speedup-voice.mjs
import { existsSync, readFileSync, renameSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const story = JSON.parse(readFileSync(join(root, "story", "story.json"), "utf8"));
const SPEED = { calm: 1.08, tense: 1.1, whisper: 1.05, punch: 1.12, climax: 1.04 };
let n = 0;
for (const sc of story.scenes) {
  sc.lines.forEach((l, i) => {
    const f = join(root, "public", "audio", `${sc.id}_${i}.mp3`);
    if (l.tts === false || !existsSync(f)) return;
    const sp = Math.min(1.2, Math.max(0.7, l.speed ?? SPEED[l.tone] ?? SPEED.calm));
    const tmp = f + ".tmp.mp3";
    const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", f, "-af", `atempo=${sp},loudnorm=I=-17:TP=-1.5:LRA=11`, "-ar", "44100", "-b:a", "128k", tmp], { encoding: "utf8" });
    if (r.status !== 0) { console.error(`ffmpeg: ${sc.id}_${i}: ${r.stderr}`); process.exit(1); }
    renameSync(tmp, f);
    console.log(`⏩ ${sc.id}_${i}.mp3 ×${sp}`);
    n++;
  });
}
console.log(`Ускорено реплик: ${n}`);
