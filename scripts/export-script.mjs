#!/usr/bin/env node
// Экспорт сценария для озвучки и субтитров из story/story.json.
//   node scripts/export-script.mjs          → out/voiceover/{script.txt,voiceover.json,subtitles.srt}
//   node scripts/export-script.mjs --link   → дополнительно подставляет в story.json озвучку из public/audio
//                                              (файлы вида public/audio/<id-сцены>_<номер-реплики>.mp3|wav|m4a|ogg)
//                                              и подгоняет длительность реплики под файл (нужен ffprobe).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const storyPath = join(root, "story", "story.json");
const story = JSON.parse(readFileSync(storyPath, "utf8"));
const fps = story.meta.fps ?? 60;
const link = process.argv.includes("--link");

const estimate = (text) => Math.max(1.2, text.trim().split(/\s+/).filter(Boolean).length * 0.36 + 0.4);
const GAP = 0.18;
const TAIL = 0.55;

const linesOf = (scene) => {
  let cursor = 0.15;
  return scene.lines.map((l, index) => {
    const start = l.at ?? cursor;
    const dur = l.dur ?? estimate(l.text);
    cursor = start + dur + GAP;
    return { ...l, index, start, dur };
  });
};

const probe = (file) => {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", file], { encoding: "utf8" });
  const v = parseFloat(r.stdout);
  return r.status === 0 && Number.isFinite(v) ? v : null;
};

if (link) {
  let linked = 0;
  for (const scene of story.scenes) {
    scene.lines.forEach((line, i) => {
      for (const ext of ["mp3", "wav", "m4a", "ogg"]) {
        const rel = `audio/${scene.id}_${i}.${ext}`;
        if (existsSync(join(root, "public", rel))) {
          line.audio = rel;
          const d = probe(join(root, "public", rel));
          if (d) line.dur = Math.round((d + 0.15) * 100) / 100;
          else console.warn(`ffprobe не найден: длительность реплики ${scene.id}[${i}] не изменена`);
          linked++;
          break;
        }
      }
    });
  }
  writeFileSync(storyPath, JSON.stringify(story, null, 2) + "\n");
  console.log(`Подключено файлов озвучки: ${linked}`);
}

let t = 0;
const items = [];
for (const scene of story.scenes) {
  const lines = linesOf(scene);
  const end = lines.reduce((m, l) => Math.max(m, l.start + l.dur), 0);
  const sceneDur = scene.duration ?? end + TAIL;
  for (const l of lines) {
    const who = l.speaker === "narrator" ? null : story.characters[l.speaker];
    items.push({
      scene: scene.id,
      index: l.index,
      speaker: l.speaker,
      voice: l.speaker === "narrator" ? "narrateur, voix calme et mystérieuse" : who?.voice ?? "",
      text: l.text,
      startSec: Math.round((t + l.start) * 1000) / 1000,
      durSec: Math.round(l.dur * 1000) / 1000,
      audioFile: `public/audio/${scene.id}_${l.index}.mp3`,
    });
  }
  t += Math.round(sceneDur * fps) / fps;
}

const ts = (sec) => {
  const ms = Math.round(sec * 1000);
  const p = (n, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

const out = join(root, "out", "voiceover");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "voiceover.json"), JSON.stringify(items, null, 2));
writeFileSync(
  join(out, "script.txt"),
  items.map((i) => `[${i.scene} #${i.index}] ${i.speaker.toUpperCase()} (${i.voice})\n${i.text}\n→ ${i.audioFile}\n`).join("\n"),
);
writeFileSync(
  join(out, "subtitles.srt"),
  items
    .map((i, n) => `${n + 1}\n${ts(i.startSec)} --> ${ts(i.startSec + i.durSec)}\n${i.text}\n`)
    .join("\n"),
);
console.log(`Реплик: ${items.length}. Файлы: ${out}`);
