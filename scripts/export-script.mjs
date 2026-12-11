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
  // Реплики стали длиннее/короче — разводим перекрытия и сдвигаем привязанные к времени ключи сцены.
  const r2 = (x) => Math.round(x * 100) / 100;
  for (const scene of story.scenes) {
    let delta = 0;
    let prevEnd = 0;
    const marks = [];
    for (const l of linesOf(scene).map((x) => ({ ...x }))) {
      const orig = scene.lines[l.index];
      const old = l.start;
      let start = old + delta;
      if (start < prevEnd + GAP) {
        delta += prevEnd + GAP - start;
        start = prevEnd + GAP;
      }
      marks.push([old, delta]);
      orig.at = r2(start);
      prevEnd = start + l.dur;
    }
    const shift = (t) => r2(t + marks.reduce((d, [o, dd]) => (t >= o - 1e-9 ? dd : d), 0));
    for (const c of scene.characters) for (const k of c.timeline) k.t = shift(k.t);
    for (const k of scene.camera ?? []) k.t = shift(k.t);
    for (const p of scene.popups ?? []) p.at = shift(p.at);
    for (const e of scene.sfx ?? []) e.at = shift(e.at);
    if (scene.duration) scene.duration = r2(scene.duration + delta);
  }
  writeFileSync(storyPath, JSON.stringify(story, null, 2) + "\n");
  console.log(`Подключено файлов озвучки: ${linked}`);
}

let t = 0;
const items = [];
const cues = { fps, voice: [], sfx: [], totalSec: 0 };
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
  for (const l of lines) {
    const file = `public/audio/${scene.id}_${l.index}.mp3`;
    if (existsSync(join(root, file))) cues.voice.push({ file, start: t + l.start, end: t + l.start + l.dur });
  }
  for (const e of scene.sfx ?? []) cues.sfx.push({ name: e.name, scene: scene.id, t: t + e.at });
  t += Math.round(sceneDur * fps) / fps;
}
cues.totalSec = t;

const ts = (sec) => {
  const ms = Math.round(sec * 1000);
  const p = (n, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

const out = join(root, "out", "voiceover");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "voiceover.json"), JSON.stringify(items, null, 2));
writeFileSync(join(out, "cues.json"), JSON.stringify(cues, null, 2));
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
