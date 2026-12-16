#!/usr/bin/env node
// Отдельная проверка краёв ролика: первые 3 с (хук) и последние 10 с (финал) итогового MP4.
//   node scripts/verify-edges.mjs out/video.mp4
import { spawnSync } from "node:child_process";

const file = process.argv[2] ?? "out/video.mp4";
const run = (args) => spawnSync("ffmpeg", ["-hide_banner", "-nostats", ...args], { encoding: "utf8", maxBuffer: 1 << 28 }).stderr;
const dur = parseFloat(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }).stdout);
if (!(dur > 0)) { console.error("не удалось определить длительность"); process.exit(1); }

const loud = (ss, t) => {
  const o = run(["-ss", String(ss), "-t", String(t), "-i", file, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]);
  const tail = o.slice(o.lastIndexOf("Summary:"));
  const g = (re) => { const m = tail.match(re); return m ? parseFloat(m[1]) : NaN; };
  return { lufs: g(/I:\s+(-?[\d.]+)\s+LUFS/), tp: g(/Peak:\s+(-?[\d.]+)\s+dBFS/) };
};
// уровень окнами по 0,25 с (RMS, дБ)
const windows = (ss, t) => {
  const o = run(["-ss", String(ss), "-t", String(t), "-i", file, "-vn", "-af", "asetnsamples=n=11025,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level", "-f", "null", "-"]);
  return [...o.matchAll(/RMS_level=(-?[\d.inf]+)/g)].map((m) => (m[1].includes("inf") ? -120 : parseFloat(m[1])));
};

const fails = [];
const check = (ok, msg) => { console.log(`${ok ? "OK    " : "ОШИБКА"} ${msg}`); if (!ok) fails.push(msg); };

// ── первые 3 с ──
const head = loud(0, 3), hw = windows(0, 3);
console.log(`\nПервые 3 с: ${head.lufs.toFixed(1)} LUFS, пик ${head.tp.toFixed(1)} dBFS, окна 0,25 с: ${hw.map((x) => x.toFixed(0)).join(" ")}`);
check(head.lufs >= -22, `хук достаточно громкий (${head.lufs.toFixed(1)} LUFS ≥ −22)`);
check(head.tp <= -1, `пик хука ≤ −1 dBFS (${head.tp.toFixed(1)})`);
check(hw[0] > -45 && hw[1] > -45, `звук с первых 0,5 с (нет тихого старта: ${hw[0].toFixed(0)}, ${hw[1].toFixed(0)} дБ)`);
check(hw.length > 4 && hw.slice(0, 12).every((x) => x > -50), "в первые 3 с нет провалов тишины (< −50 дБ)");
const mean = hw.reduce((a, b) => a + b, 0) / hw.length;
check(Math.max(...hw) - mean >= 3, `в хуке есть акцент/удар (пик окна на ${(Math.max(...hw) - mean).toFixed(1)} дБ выше среднего ≥ 3)`);

// ── финальные 10 с ──
const start = Math.max(0, dur - 10);
const tailL = loud(start, 10), tw = windows(start, 10);
console.log(`\nПоследние 10 с: ${tailL.lufs.toFixed(1)} LUFS, пик ${tailL.tp.toFixed(1)} dBFS, окна: ${tw.map((x) => x.toFixed(0)).join(" ")}`);
check(tailL.tp <= -1, `пик финала ≤ −1 dBFS (${tailL.tp.toFixed(1)})`);
check(tailL.lufs >= -26, `финал не провален по громкости (${tailL.lufs.toFixed(1)} LUFS ≥ −26)`);
check(Math.max(...tw) - Math.min(...tw) >= 12, `в финале есть контраст «удар → тишина» (${(Math.max(...tw) - Math.min(...tw)).toFixed(0)} дБ ≥ 12)`);

console.log(fails.length ? `\nИтог: ${fails.length} ошибок` : "\nИтог: края ролика в порядке");
process.exit(fails.length ? 1 : 0);
