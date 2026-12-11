#!/usr/bin/env node
// Генератор звуковых эффектов без внешних файлов и API: пишет WAV в public/sfx.
//   node scripts/make-sfx.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SR = 44100;
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "sfx");
mkdirSync(outDir, { recursive: true });

let seed = 12345;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const buf = (sec) => new Float32Array(Math.round(sec * SR));
const TAU = Math.PI * 2;

/** Полосовой фильтр (state-variable), центр может меняться по времени. */
function bandNoise(sec, fc, q, amp) {
  const out = buf(sec);
  let low = 0, band = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const f = 2 * Math.sin((Math.PI * fc(t / sec)) / SR);
    const x = rnd();
    low += f * band;
    const high = x - low - band / q;
    band += f * high;
    out[i] = band * amp(t / sec);
  }
  return out;
}

const mix = (...bs) => {
  const n = Math.max(...bs.map((b) => b.length));
  const o = new Float32Array(n);
  for (const b of bs) for (let i = 0; i < b.length; i++) o[i] += b[i];
  return o;
};

const sine = (sec, f, amp, phase0 = 0) => {
  const o = buf(sec);
  let ph = phase0;
  for (let i = 0; i < o.length; i++) {
    const t = i / SR;
    ph += (TAU * f(t / sec)) / SR;
    o[i] = Math.sin(ph) * amp(t / sec, t);
  }
  return o;
};

const lowpass = (b, fc) => {
  const a = 1 - Math.exp((-TAU * fc) / SR);
  let y = 0;
  return b.map((x) => (y += a * (x - y)));
};

const delay = (b, sec) => {
  const o = new Float32Array(b.length + Math.round(sec * SR));
  o.set(b, Math.round(sec * SR));
  return o;
};

const bell = (p) => Math.sin(Math.PI * Math.min(1, Math.max(0, p))) ** 1.4;
const decay = (k) => (p) => Math.exp(-k * p);

const sounds = {
  // Быстрый свист для переходов.
  whoosh: bandNoise(0.7, (p) => 350 + 3200 * p * p, 1.6, (p) => bell(p) * 1.6),
  // Низкий удар (вспышки, «слэм»-титры).
  impact: mix(
    sine(1.2, (p) => 38 + 70 * Math.exp(-9 * p), (p) => decay(3.2)(p) * 1.0),
    lowpass(bandNoise(0.6, () => 900, 0.8, (p) => decay(9)(p) * 1.4), 1800),
  ),
  // Нарастание перед раскрытием.
  riser: mix(
    bandNoise(2.2, (p) => 250 + 4200 * p * p, 2.2, (p) => p ** 2 * 1.5),
    sine(2.2, (p) => 140 + 780 * p * p, (p) => p ** 2.2 * 0.5),
  ),
  // Короткий «поп» для плашек.
  pop: sine(0.16, (p) => 720 - 480 * p, (p) => decay(7)(p) * 0.9),
  // Тревожный аккорд (повороты сюжета).
  sting: mix(
    ...[311, 330, 466, 494].map((f) => sine(1.6, () => f, (p, t) => decay(2.4)(p) * 0.28 * (0.75 + 0.25 * Math.sin(t * 38)))),
    sine(1.2, (p) => 45 + 50 * Math.exp(-8 * p), (p) => decay(3)(p) * 0.9),
  ),
  // Сердцебиение: два удара, дважды.
  heartbeat: (() => {
    const thump = (g) => sine(0.3, (p) => 62 - 22 * p, (p) => decay(9)(p) * g);
    const beat = mix(thump(1), delay(thump(0.75), 0.24));
    return mix(beat, delay(beat, 0.9));
  })(),
  // Скрип двери.
  creak: (() => {
    const o = buf(1.7);
    let ph = 0;
    for (let i = 0; i < o.length; i++) {
      const p = i / o.length;
      const f = 95 + 70 * Math.sin(p * 9 + Math.sin(p * 31)) * 0.5 + 55 * p + rnd() * 6;
      ph += f / SR;
      const saw = (ph % 1) * 2 - 1;
      o[i] = saw * bell(p) * 0.55;
    }
    return mix(lowpass(o, 1400), bandNoise(1.7, () => 1800, 5, (p) => bell(p) * 0.12));
  })(),
  // Уведомление/запись.
  ding: mix(
    sine(0.9, () => 1318.5, (p) => decay(6)(p) * 0.6),
    sine(0.9, () => 2637, (p) => decay(9)(p) * 0.25),
  ),
  // Топот/шаги на месте (два шага).
  steps: (() => {
    const step = lowpass(bandNoise(0.18, () => 320, 1.2, (p) => decay(12)(p) * 2.2), 700);
    return mix(step, delay(step, 0.32), delay(step, 0.64), delay(step, 0.96));
  })(),
  // Сирена полиции (короткий цикл).
  siren: sine(2.4, (p) => 760 + 360 * Math.sin(p * TAU * 2.5), (p) => bell(Math.min(1, p * 1.05)) * 0.35),
};

const toWav = (b) => {
  let peak = 0;
  for (const v of b) peak = Math.max(peak, Math.abs(v));
  const g = peak > 0 ? 0.85 / peak : 1;
  const n = b.length;
  const fade = Math.min(200, n >> 2);
  const out = Buffer.alloc(44 + n * 2);
  out.write("RIFF", 0); out.writeUInt32LE(36 + n * 2, 4); out.write("WAVEfmt ", 8);
  out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22);
  out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34);
  out.write("data", 36); out.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const f = Math.min(1, i / fade, (n - 1 - i) / fade);
    out.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(b[i] * g * f * 32767))), 44 + i * 2);
  }
  return out;
};

for (const [name, data] of Object.entries(sounds)) {
  writeFileSync(join(outDir, `${name}.wav`), toWav(data));
  console.log(`sfx/${name}.wav  ${(data.length / SR).toFixed(2)}s`);
}
