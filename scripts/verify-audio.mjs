// Проверка звука в готовом MP4:  node scripts/verify-audio.mjs [out/video.mp4]
// Требует out/voiceover/cues.json (создаётся `npm run voiceover`) и ffmpeg/ffprobe.
// 1) в файле есть звуковая дорожка; 2) в окнах озвученных реплик и эффектов звук не тишина.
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

const probe = spawnSync("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=codec_name:format=duration", "-of", "json", video], { encoding: "utf8" });
const pj = JSON.parse(probe.stdout || "{}");
if (!pj.streams?.length) { console.error("FAIL: в MP4 нет звуковой дорожки"); process.exit(1); }
console.log(`Аудиодорожка: ${pj.streams[0].codec_name}, длительность ${Number(pj.format.duration).toFixed(2)} с`);

/** Пиковая громкость (дБ) окна [t, t+d]. */
function level(t, d) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-ss", String(Math.max(0, t)), "-t", String(d), "-i", video, "-vn", "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" });
  const m = /max_volume:\s*(-?[\d.]+|-inf) dB/.exec(r.stderr);
  return m ? (m[1] === "-inf" ? -120 : parseFloat(m[1])) : -120;
}
const SILENT = -45; // дБ: ниже — считаем тишиной
let fails = 0;
const check = (label, t, d) => {
  const db = level(t, d);
  const ok = db > SILENT;
  if (!ok) fails++;
  console.log(`${ok ? "ok  " : "FAIL"} ${label} @${t.toFixed(2)}с: ${db.toFixed(1)} дБ`);
};

const overlapsVoice = (a, b) => cues.voice.some((v) => a < v.end && b > v.start);
for (const v of cues.voice) check(`голос ${v.file.split("/").pop()}`, v.start + 0.1, Math.min(0.6, v.end - v.start - 0.1));
for (const s of cues.sfx) {
  if (overlapsVoice(s.t, s.t + 0.4)) { console.log(`skip ${s.name}@${s.t.toFixed(2)}с (под голосом)`); continue; }
  check(`эффект ${s.name}`, s.t + 0.02, 0.8);
}
if (fails) { console.error(`\n${fails} проверок звука не пройдено`); process.exit(1); }
console.log("\nЗвук в MP4 проверен.");
