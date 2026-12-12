// Проверка, что в готовом MP4 есть реальное движение и частая смена планов (а не слайд-шоу):
//   node scripts/verify-motion.mjs [out/video.mp4]
// Кадры берутся через ffmpeg (10 к/с, 54x96, серый), сравниваются соседние.
// "calm" — почти неподвижный кадр; "cut" — резкий скачок между двумя спокойными соседями (смена плана).
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const video = resolve(process.argv[2] ?? join(root, "out", "video.mp4"));
if (!existsSync(video)) { console.error("Нет видео:", video); process.exit(2); }

const W = 54, H = 96, FPS = 10;
const r = spawnSync("ffmpeg", ["-v", "error", "-i", video, "-vf", `fps=${FPS},scale=${W}:${H}:flags=area,format=gray`, "-f", "rawvideo", "-"],
  { maxBuffer: 1 << 28 });
if (r.status !== 0) { console.error("ffmpeg не смог прочитать видео", r.stderr?.toString()); process.exit(2); }
const buf = r.stdout, fsz = W * H, n = Math.floor(buf.length / fsz);
const df = [];
for (let i = 1; i < n; i++) {
  let s = 0; const a = i * fsz, b = (i - 1) * fsz;
  for (let k = 0; k < fsz; k++) s += Math.abs(buf[a + k] - buf[b + k]);
  df.push(s / fsz);
}
const sec = df.length / FPS;
const body = df.slice(0, Math.max(1, df.length - 30)); // последние 3 с (кадр-пауза финала и end card) не оцениваем
let run = 0, longest = 0, calmN = 0;
for (const v of body) { if (v < 2.5) { run++; calmN++; longest = Math.max(longest, run); } else run = 0; }
const cuts = [];
for (let i = 1; i < body.length - 1; i++) if (body[i] > 14 && body[i - 1] < 9 && body[i + 1] < 9) cuts.push(i / FPS);
const mean = df.reduce((x, y) => x + y, 0) / df.length;
const per10 = []; for (let t = 0; t < sec; t += 10) per10.push(cuts.filter((c) => c >= t && c < t + 10).length);

let fails = 0;
const fail = (m) => { fails++; console.log("FAIL", m); };
const ok = (m) => console.log("ok  ", m);
console.log(`Движение: ${sec.toFixed(1)} с, средняя разница кадров ${mean.toFixed(2)}, спокойных ${(100 * calmN / body.length).toFixed(1)}%, самая длинная пауза ${(longest / FPS).toFixed(1)} с, резких смен плана ${cuts.length}`);
console.log("Смен плана по 10-секундным отрезкам:", per10.join(" "));
// Порог: прежняя версия (a95a6f0) имела 8 смен, паузы до 2.2 с. Новая должна быть заметно динамичнее.
cuts.length >= 12 ? ok(`смен плана ${cuts.length} (≥ 12)`) : fail(`мало смен плана: ${cuts.length} < 12`);
longest / FPS <= 1.5 ? ok("нет долгих статичных кадров (≤ 1.5 с)") : fail(`статичный кадр ${(longest / FPS).toFixed(1)} с > 1.5 с`);
const first3 = df.slice(0, 30).reduce((x, y) => x + y, 0) / 30;
first3 > 3 ? ok(`первые 3 с динамичны (средняя разница ${first3.toFixed(1)})`) : fail(`начало статично: ${first3.toFixed(1)}`);
if (fails) { console.log(`Проверка движения: ${fails} FAIL`); process.exit(1); }
console.log("Проверка движения пройдена");
