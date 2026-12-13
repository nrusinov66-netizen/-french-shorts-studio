#!/usr/bin/env node
// Запуск Earshot (https://github.com/Leonxlnx/earshot) на готовом MP4 внутри GitHub Actions.
//   node scripts/earshot-analyze.mjs [out/video.mp4] [--mode full|measure]
// Earshot ставится на раннере (pip), локально ничего ставить не нужно. Скрипт НИКОГДА не роняет сборку:
// каждая команда запускается отдельно с таймаутом, коды выхода и выводы сохраняются в out/analysis/earshot/.
// Что реально умеет Earshot (по его README): LUFS/true peak/LRA/спектр/темп (measure), события и их время,
// согласование звука со сменами кадров (timeline), теги звуков (describe). Речь и разборчивость он НЕ оценивает.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const mi = args.indexOf("--mode");
const mode = mi >= 0 ? args.splice(mi, 2)[1] : "full";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const video = resolve(args[0] ?? join(root, "out", "video.mp4"));
const dir = join(root, "out", "analysis", "earshot");
mkdirSync(dir, { recursive: true });
const commands = [];
const write = (summary) => writeFileSync(join(dir, "summary.json"), JSON.stringify(summary, null, 2));
const summary = { mode, commands };

if (!existsSync(video)) { console.error("Нет видео:", video); write(summary); process.exit(0); }
if (spawnSync("earshot", ["--help"], { encoding: "utf8" }).error) {
  console.error("Команда earshot не найдена — шаг установки не выполнился. Пропуск.");
  commands.push({ cmd: "earshot --help", code: 127, sec: 0, file: null });
  write(summary);
  process.exit(0);
}

// звук из MP4 в WAV: Earshot надёжнее всего читает wav, а видео передаётся отдельно для сверки со сменами кадров
const wav = join(dir, "mix.wav");
spawnSync("ffmpeg", ["-v", "error", "-y", "-i", video, "-vn", "-ac", "2", "-ar", "44100", wav]);

function step(name, argv, outName, { timeout = 600 } = {}) {
  const t0 = Date.now();
  const r = spawnSync("earshot", argv, { encoding: "utf8", timeout: timeout * 1000, maxBuffer: 1 << 28, env: { ...process.env, PYTHONIOENCODING: "utf-8", TOKENIZERS_PARALLELISM: "false" } });
  const code = r.status ?? (r.signal ? 124 : 1);
  const text = `${r.stdout ?? ""}${r.stderr ? `\n--- stderr ---\n${r.stderr}` : ""}`;
  if (outName) writeFileSync(join(dir, outName), text);
  commands.push({ cmd: `earshot ${argv.map((a) => (a.startsWith("/") ? a.split("/").pop() : a)).join(" ")}`, code, sec: (Date.now() - t0) / 1000, file: outName ?? null });
  console.log(`earshot ${argv[0]} → код ${code}, ${((Date.now() - t0) / 1000).toFixed(0)} с`);
  if (outName) console.log(text.split("\n").slice(0, 45).join("\n")); // начало вывода — в лог шага, чтобы его можно было прочитать без скачивания артефакта
  return code;
}
// синтаксис опций в README не расписан полностью, поэтому пробуем документированный вариант, затем запасные
const tryAll = (name, variants, outName) => { for (const v of variants) if (step(name, v, outName) === 0) return true; return false; };

step("doctor", ["doctor"], "doctor.txt", { timeout: 120 });
tryAll("measure", [["measure", wav, "--json"], ["measure", wav]], "measure.txt");
if (mode === "full") {
  tryAll("timeline", [["timeline", wav, "--video", video, "--json"], ["timeline", wav, "--video", video], ["timeline", wav, "--json"], ["timeline", wav]], "timeline.txt");
  tryAll("describe", [["describe", wav, "--json"], ["describe", wav]], "describe.txt");
}
write(summary);
console.log(`Результаты Earshot: ${dir}`);
process.exit(0);
