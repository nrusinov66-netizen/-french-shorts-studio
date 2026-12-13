#!/usr/bin/env node
// Мастеринг звука готового MP4: итоговая громкость ≈ −16 LUFS, true peak не выше −1 dBTP, без клиппинга.
//   node scripts/master-audio.mjs [out/video.mp4] [--lufs -16] [--tp -1.2]
// Картинка копируется без перекодирования. Цепочка: мягкий компрессор → усиление → лимитер.
// Громкость и true peak измеряются (EBU R128, ebur128=peak=true) в результате ПОСЛЕ кодирования в AAC; если пик
// выше допустимого или громкость мимо цели, усиление/потолок подбираются заново (до 5 попыток). Исходный файл при
// неудаче не трогаем и выходим с ошибкой. Результат пишется в out/analysis/mastering.json.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); if (i < 0) return d; const v = parseFloat(args[i + 1]); args.splice(i, 2); return v; };
const TARGET = opt("--lufs", -16);
const TP_LIMIT = opt("--tp", -1.2); // с запасом 0,2 дБ к требованию −1 dBTP
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const video = resolve(args[0] ?? join(root, "out", "video.mp4"));
if (!existsSync(video)) { console.error("Нет видео:", video); process.exit(2); }
const work = join(dirname(video), "master_tmp");
mkdirSync(work, { recursive: true });

const ff = (a) => spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-y", ...a], { encoding: "utf8", maxBuffer: 1 << 28 });
function measure(file) {
  const r = ff(["-i", file, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]);
  const sum = r.stderr.slice(r.stderr.lastIndexOf("Summary:"));
  const g = (re) => { const m = re.exec(sum); return m ? parseFloat(m[1]) : NaN; };
  return { I: g(/I:\s*(-?[\d.]+) LUFS/), LRA: g(/LRA:\s*(-?[\d.]+) LU/), TP: g(/Peak:\s*(-?[\d.]+) dBFS/) };
}
const before = measure(video);
console.log(`До мастеринга: ${before.I} LUFS, true peak ${before.TP} dBTP, LRA ${before.LRA} LU`);
if (!Number.isFinite(before.I)) { console.error("Не удалось измерить громкость (нет звука?)"); process.exit(2); }

const wavIn = join(work, "in.wav");
if (ff(["-i", video, "-vn", "-ac", "2", "-ar", "48000", "-c:a", "pcm_f32le", wavIn]).status !== 0) { console.error("ffmpeg не смог извлечь звук"); process.exit(2); }

let gain = TARGET - before.I + 1.0; // +1 дБ запас: лимитер и компрессор срежут часть
let ceilDb = -1.6; // потолок лимитера, дБFS (sample peak); true peak получается чуть выше
let best = null;
const attempts = [];
for (let k = 0; k < 5; k++) {
  const limit = Math.pow(10, ceilDb / 20);
  const chain = `acompressor=threshold=-22dB:ratio=2.2:attack=10:release=180:knee=6dB,volume=${gain.toFixed(2)}dB,alimiter=limit=${limit.toFixed(4)}:attack=3:release=60:level=false`;
  const wavOut = join(work, `out${k}.wav`);
  const outMp4 = join(work, `out${k}.mp4`);
  ff(["-i", wavIn, "-af", chain, "-c:a", "pcm_f32le", wavOut]);
  ff(["-i", video, "-i", wavOut, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", outMp4]);
  const m = measure(outMp4);
  attempts.push({ k, gain: +gain.toFixed(2), ceilDb: +ceilDb.toFixed(2), ...m });
  console.log(`Попытка ${k + 1}: усиление ${gain.toFixed(2)} дБ, потолок ${ceilDb.toFixed(2)} дБFS → ${m.I} LUFS, true peak ${m.TP} dBTP`);
  const okLoud = Math.abs(m.I - TARGET) <= 0.7, okTp = m.TP <= TP_LIMIT;
  if (okLoud && okTp) { best = { file: outMp4, ...m }; break; }
  if (!okTp) ceilDb -= Math.max(0.2, m.TP - TP_LIMIT + 0.15);
  if (!okLoud) gain += TARGET - m.I;
}
if (!best) { console.error("FAIL: не удалось уложиться в целевую громкость и true peak за 5 попыток", JSON.stringify(attempts)); process.exit(1); }
copyFileSync(video, join(work, "original.mp4"));
renameSync(best.file, video);
mkdirSync(join(root, "out", "analysis"), { recursive: true });
writeFileSync(join(root, "out", "analysis", "mastering.json"), JSON.stringify({ target: TARGET, tpLimit: TP_LIMIT, before, after: { I: best.I, TP: best.TP, LRA: best.LRA }, attempts }, null, 2));
spawnSync("rm", ["-rf", work]);
console.log(`Готово: ${best.I} LUFS, true peak ${best.TP} dBTP (цель ${TARGET} LUFS, пик ≤ ${TP_LIMIT} dBTP)`);
