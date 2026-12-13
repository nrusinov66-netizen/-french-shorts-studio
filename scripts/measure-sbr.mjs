#!/usr/bin/env node
// Точное измерение «голос над фоном» без оценки по форме волны.
//   node scripts/measure-sbr.mjs out/mix-voice.wav out/mix-bg.wav [--min 8] [--strict]
// Оба файла — аудио-рендеры одной и той же композиции: только голос и только фон (музыка + эффекты + атмосфера),
// см. MIX_ONLY в src/Story.tsx. Для каждой реплики (окно из out/voiceover/cues.json) считается RMS голоса и RMS фона
// в одном и том же окне: SBR = RMS_голоса − RMS_фона, дБ. Это прямое измерение (фон не угадывается).
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const strictI = args.indexOf("--strict"); const STRICT = strictI >= 0 && (args.splice(strictI, 1), true);
const MIN = parseFloat(opt("--min", "8"));
const [vf, bf] = args.map((x) => resolve(x));
const root = resolve(opt("--root", process.cwd()));
const SR = 24000;
const dec = (f) => { const r = spawnSync("ffmpeg", ["-v", "error", "-i", f, "-ac", "1", "-ar", String(SR), "-f", "f32le", "-"], { maxBuffer: 1 << 30 }); return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, Math.floor(r.stdout.length / 4)); };
if (!vf || !bf || !existsSync(vf) || !existsSync(bf)) { console.error("Нужны два файла: голос и фон"); process.exit(2); }
const cues = JSON.parse(readFileSync(join(root, "out", "voiceover", "cues.json"), "utf8"));
const V = dec(vf), B = dec(bf);
const ms = (x, a, b) => { a = Math.max(0, Math.floor(a * SR)); b = Math.min(x.length, Math.floor(b * SR)); let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return b > a ? s / (b - a) : 0; };
const db = (e) => (e > 1e-12 ? 10 * Math.log10(e) : -120);
let bad = 0, worst = 99;
console.log(`Точное измерение (голос и фон отрендерены отдельно), порог ≥ ${MIN} дБ\n`);
console.log("| время | реплика | голос, dBFS | фон, dBFS | запас, дБ |\n|---|---|---|---|---|");
for (const v of cues.voice) {
  const ev = ms(V, v.start, v.end), eb = ms(B, v.start, v.end);
  const sbr = db(ev) - db(eb);
  worst = Math.min(worst, sbr);
  const m = Math.floor(v.start / 60), s = (v.start % 60).toFixed(2).padStart(5, "0");
  console.log(`| ${m}:${s} | ${v.file.split("/").pop()} | ${db(ev).toFixed(1)} | ${db(eb).toFixed(1)} | ${sbr.toFixed(1)}${sbr < MIN ? " ⚠" : ""} |`);
  if (sbr < MIN) bad++;
}
console.log(`\nХудший запас: ${worst.toFixed(1)} дБ; реплик ниже ${MIN} дБ: ${bad}`);
if (STRICT && bad) { console.error(`FAIL: ${bad} реплик с запасом голоса над фоном < ${MIN} дБ`); process.exit(1); }
