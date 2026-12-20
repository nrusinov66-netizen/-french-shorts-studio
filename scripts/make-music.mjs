#!/usr/bin/env node
// Оригинальная детективная музыка, синтезируется кодом (без внешних файлов, API и лицензий третьих лиц).
// Музыка принадлежит проекту: сгенерирована из story/story.json (CC0 / public domain — делайте с ней что угодно).
//   node scripts/make-music.mjs  → public/music/detective.wav
// Форма следует сюжету: у каждой сцены есть `tension` (0..1), `musicRiser` (подъём перед раскрытием)
// и `musicCut` (мощный аккорд и резкий обрыв в финале).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SR = 44100;
const TAU = Math.PI * 2;
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const story = JSON.parse(readFileSync(join(root, "story", "story.json"), "utf8"));
const fps = story.meta.fps ?? 60;
const TAIL = 0.4;
const CUT_TAIL = 0.35; // сек. звучит финальный аккорд, затем жёсткий обрыв (то же значение в export-script.mjs)

// ── время сцен (как в src/engine/timing.ts) ──
const est = (t) => Math.max(0.9, t.trim().split(/\s+/).length * 0.33 + 0.25);
let cursor = 0;
const scenes = story.scenes.map((sc) => {
  let c = 0.15, end = 0;
  for (const l of sc.lines) {
    const st = l.at ?? c;
    const d = l.dur ?? est(l.text);
    end = Math.max(end, st + d);
    c = st + d + 0.15;
  }
  const dur = Math.round((sc.duration ?? end + TAIL) * fps) / fps;
  const o = { sc, t0: cursor, t1: cursor + dur };
  cursor += dur;
  return o;
});
const storyEnd = cursor;
const total = storyEnd + (story.meta.endCard ? story.meta.endCardDuration ?? 3 : 0);

// ── кривая напряжения ──
let prevT = 0.15;
const segs = scenes.map((s) => {
  const a = prevT, b = s.sc.tension ?? prevT;
  prevT = b;
  return { ...s, a, b };
});
const tension = (t) => {
  const s = segs.find((x) => t >= x.t0 && t < x.t1) ?? segs[segs.length - 1];
  const p = Math.min(1, Math.max(0, (t - s.t0) / (s.t1 - s.t0)));
  return s.a + (s.b - s.a) * (p * p * (3 - 2 * p));
};
const smooth = (lo, hi, x) => { const p = Math.min(1, Math.max(0, (x - lo) / (hi - lo))); return p * p * (3 - 2 * p); };

const N = Math.ceil(total * SR);
const pad = new Float32Array(N), dry = new Float32Array(N);
let seed = 777;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const add = (buf, start, len, fn, gain = 1) => {
  const i0 = Math.max(0, Math.round(start * SR));
  const n = Math.min(Math.round(len * SR), N - i0);
  for (let i = 0; i < n; i++) buf[i0 + i] += fn(i / SR, i / n) * gain;
};
const saw = (ph) => (ph % 1) * 2 - 1;

// ── гармония: Dm | Bb | Gm | A7, 1 такт = 4 доли ──
const comedy = story.meta.musicStyle === "comedy-suspense"; // комедийный саспенс: игривое пиццикато → триллер по мере роста напряжения
const BPM = comedy ? 104 : 92, beat = 60 / BPM, bar = beat * 4, eighth = beat / 2;
const chords = [
  { pad: [146.83, 174.61, 220], bass: 73.42, mel: [293.66, 0, 349.23, 329.63, 293.66, 0, 277.18, 0] },
  { pad: [116.54, 146.83, 174.61], bass: 58.27, mel: [233.08, 0, 293.66, 261.63, 233.08, 0, 220, 0] },
  { pad: [98, 116.54, 146.83], bass: 49, mel: [196, 0, 233.08, 220, 196, 0, 185, 0] },
  { pad: [110, 138.59, 164.81, 196], bass: 55, mel: [220, 0, 277.18, 329.63, 392, 0, 277.18, 0] },
];

for (let b = 0; b * bar < total; b++) {
  const t0 = b * bar, ch = chords[b % 4], tn = tension(t0 + bar / 2);
  const cl = comedy ? 1 - smooth(0.42, 0.78, tn) : 0; // доля «комедии» в этом такте
  // Подушка: мягко входит и выходит внахлёст соседних тактов.
  for (const f of ch.pad) {
    for (const det of [0.997, 1.003]) {
      let ph = rnd() * 0.5;
      add(pad, t0 - 0.4, bar + 0.8, (t, p) => {
        ph += (f * det) / SR;
        const w = Math.min(1, t / 0.5, (bar + 0.8 - t) / 0.5);
        return saw(ph) * w * 0.07;
      }, (0.6 + 0.8 * tn) * (1 - 0.8 * cl));
    }
  }
  // Низкий дрон.
  let pb = 0;
  add(dry, t0 - 0.2, bar + 0.4, (t) => { pb += ch.bass / SR; return Math.sin(TAU * pb) * Math.min(1, t / 0.3, (bar + 0.4 - t) / 0.3) * 0.22; }, (0.7 + 0.5 * tn) * (1 - 0.7 * cl));
  // Комедийный слой: «крадущийся» ходящий бас-пиццикато, подпрыгивающий мотив и деревянный блок.
  if (cl > 0.02) {
    [1, 1.5, 1, 1.335].forEach((m, k) => {
      let ph = 0;
      add(dry, t0 + k * beat, 0.3, (t) => { ph += (ch.bass * 2 * m) / SR; return (Math.sin(TAU * ph) + 0.35 * Math.sin(TAU * 2 * ph)) * Math.exp(-9 * t) * 0.55; }, cl);
    });
    ch.mel.forEach((f, k) => {
      if (!f) return;
      let ph = 0;
      add(dry, t0 + k * eighth, 0.22, (t) => { ph += (f * 2) / SR; const tri = Math.asin(Math.sin(TAU * ph)) / (Math.PI / 2); return tri * Math.exp(-16 * t) * 0.22; }, cl * (k % 4 === 0 ? 1 : 0.7));
    });
    for (const k of [1, 3]) { let ph = 0; add(dry, t0 + k * beat, 0.07, (t) => { ph += 880 / SR; return Math.sin(TAU * ph) * Math.exp(-65 * t) * 0.3; }, cl); }
  }
  // Бас-остинато (восьмые, с ростом напряжения).
  const gb = smooth(0.22, 0.6, tn);
  if (gb > 0.01) {
    const pat = [1, 0, 1, 1, 0, 1, 0, 1];
    pat.forEach((on, k) => {
      if (!on) return;
      let ph = 0, lp = 0;
      add(dry, t0 + k * eighth, 0.3, (t) => { ph += ch.bass / SR; lp += 0.12 * (saw(ph) - lp); return lp * Math.exp(-9 * t) * 0.7; }, gb);
    });
  }
  // Пиццикато-мотив «детектив».
  const gm = smooth(0.12, 0.45, tn) * (1 - 0.5 * cl);
  if (gm > 0.01) {
    ch.mel.forEach((f, k) => {
      if (!f) return;
      let ph = 0;
      add(dry, t0 + k * eighth, 0.4, (t) => { ph += f / SR; return (Math.sin(TAU * ph) + 0.3 * Math.sin(TAU * 2 * ph)) * Math.exp(-10 * t) * 0.25; }, gm * (k % 4 === 0 ? 1 : 0.75));
    });
  }
  // Ритм: том на 1 и 3 доле, рим на 2 и 4, хэт шестнадцатыми.
  const gk = smooth(0.5, 0.72, tn), gh = smooth(0.7, 0.9, tn);
  if (gk > 0.01) {
    for (const k of [0, 2]) { let ph = 0; add(dry, t0 + k * beat, 0.3, (t) => { ph += (50 + 70 * Math.exp(-25 * t)) / SR; return Math.sin(TAU * ph) * Math.exp(-11 * t) * 0.8; }, gk); }
    for (const k of [1, 3]) add(dry, t0 + k * beat, 0.08, (t) => rnd() * Math.exp(-45 * t) * 0.25, gk * 0.7);
  }
  if (gh > 0.01) for (let k = 0; k < 16; k++) { let last = 0; add(dry, t0 + k * (beat / 4), 0.04, (t) => { const n = rnd(); const v = n - last; last = n; return v * Math.exp(-90 * t) * 0.12; }, gh * (k % 2 ? 0.6 : 1)); }
}

// ── подъёмы перед раскрытием и финальный обрыв ──
const stab = (t0, notes, gain) => {
  for (const f of notes) {
    let ph = rnd();
    add(dry, t0, 0.9, (t) => { ph += f / SR; return saw(ph) * Math.exp(-4.5 * t) * 0.16; }, gain);
  }
  let pb = 0;
  add(dry, t0, 1.4, (t) => { pb += (42 + 40 * Math.exp(-12 * t)) / SR; return Math.sin(TAU * pb) * Math.exp(-3 * t); }, gain);
};
let cutAbs = null;
for (const s of scenes) {
  const r = s.sc.musicRiser;
  if (r) {
    const a = s.t0 + r.from, b = s.t0 + r.to;
    let ph = 0, lp = 0;
    add(dry, a, b - a, (t, p) => {
      ph += (180 + 900 * p * p) / SR;
      lp += (0.05 + 0.5 * p) * (rnd() - lp);
      return (Math.sin(TAU * ph) * 0.35 + lp * 0.9) * p * p;
    }, 0.55);
    if (s.sc.musicCut === undefined || Math.abs(s.t0 + s.sc.musicCut - b) > 1e-3) stab(b, [146.83, 220, 293.66, 349.23], 0.55);
  }
  for (const h of s.sc.musicHits ?? []) {
    const g = h.gain ?? 1;
    stab(s.t0 + h.at, [36.71, 73.42, 146.83, 207.65, 311.13], 1.3 * g); // Dm с тритоном — «удар страха»
    add(dry, s.t0 + h.at, 0.25, (t) => rnd() * Math.exp(-14 * t), 0.5 * g);
  }
  if (s.sc.musicCut !== undefined) {
    const c = s.t0 + s.sc.musicCut;
    stab(c, [36.71, 73.42, 110, 146.83, 220, 277.18, 349.23, 415.3], 2.4); // Dm с тритоновой остротой, мощнее всех акцентов
    add(dry, c, 0.35, (t) => rnd() * Math.exp(-9 * t), 0.9); // удар «тарелки»
    cutAbs = c + CUT_TAIL;
  }
}

// ── фильтр подушки с открывающимся срезом по напряжению ──
let y1 = 0, y2 = 0;
const out = new Float32Array(N);
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const fc = 220 + 1800 * tension(t);
  const a = 1 - Math.exp((-TAU * fc) / SR);
  y1 += a * (pad[i] - y1);
  y2 += a * (y1 - y2);
  const swell = 0.8 + 0.2 * Math.sin(TAU * t / (bar * 2));
  out[i] = (y2 * swell + dry[i]) * (0.6 + 0.4 * tension(t));
}

// ── входы/выходы и обрыв ──
// Вход: напряжение с первой секунды — только короткий (0,12 с) заглаживающий вход против щелчка.
const fadeIn = Math.round(0.12 * SR);
for (let i = 0; i < Math.min(N, fadeIn); i++) out[i] *= i / fadeIn;
if (cutAbs !== null) {
  const ic = Math.round(cutAbs * SR), f = Math.round(0.008 * SR);
  for (let i = Math.max(0, ic - f); i < N; i++) out[i] *= i >= ic ? 0 : (ic - i) / f;
} else {
  const fo = Math.round(2 * SR);
  for (let i = Math.max(0, N - fo); i < N; i++) out[i] *= (N - i) / fo;
}

// ── нормализация (пик −1,5 dBFS) и WAV 16 бит ──
let peak = 0;
for (const v of out) peak = Math.max(peak, Math.abs(v));
const g = 0.84 / (peak || 1);
const wav = Buffer.alloc(44 + N * 2);
wav.write("RIFF", 0); wav.writeUInt32LE(36 + N * 2, 4); wav.write("WAVEfmt ", 8);
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
wav.write("data", 36); wav.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) wav.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(out[i] * g * 32767))), 44 + i * 2);
mkdirSync(join(root, "public", "music"), { recursive: true });
writeFileSync(join(root, "public", "music", "detective.wav"), wav);
console.log(`music/detective.wav  ${(N / SR).toFixed(1)} с, ${(wav.length / 1e6).toFixed(1)} МБ, обрыв: ${cutAbs === null ? "нет (плавное затухание)" : cutAbs.toFixed(2) + " с"}`);
