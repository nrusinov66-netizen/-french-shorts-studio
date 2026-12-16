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


// ───────── Дополнительные эффекты и атмосферы ─────────
const click = (g = 1) => lowpass(bandNoise(0.05, () => 2200, 1.5, (p) => decay(14)(p) * 2.4 * g), 5000);
const creakShort = (sec, base) => {
  const o = buf(sec);
  let ph = 0;
  for (let i = 0; i < o.length; i++) {
    const p = i / o.length;
    ph += (base + 90 * p + 25 * Math.sin(p * 17) + rnd() * 5) / SR;
    o[i] = ((ph % 1) * 2 - 1) * bell(p) * 0.5;
  }
  return lowpass(o, 1300);
};
const heavy = (sec, f0, f1, g) => sine(sec, (p) => f1 + (f0 - f1) * Math.exp(-10 * p), (p) => decay(3.4)(p) * g);

sounds.door_open = mix(click(1), delay(creakShort(1.1, 110), 0.08), delay(heavy(0.5, 90, 55, 0.35), 0.9));
sounds.door_close = mix(heavy(0.7, 110, 48, 1), lowpass(bandNoise(0.35, () => 420, 1, (p) => decay(10)(p) * 1.6), 900), delay(click(0.8), 0.12));
// Падение/удар предмета об пол + отскок.
sounds.thud = mix(
  heavy(0.9, 85, 38, 1),
  lowpass(bandNoise(0.5, () => 500, 0.9, (p) => decay(11)(p) * 1.8), 900),
  delay(heavy(0.5, 70, 40, 0.4), 0.22),
);
// Шорох бумаги.
sounds.paper = (() => {
  const o = buf(0.95);
  const n = bandNoise(0.95, (p) => 4200 + 2500 * Math.sin(p * 40), 0.9, () => 1);
  for (let i = 0; i < o.length; i++) {
    const t = i / SR;
    const crinkle = Math.abs(Math.sin(t * 61) * Math.sin(t * 23.7 + 1.3) * Math.sin(t * 9.1));
    o[i] = n[i] * crinkle ** 1.6 * bell(t / 0.95) * 2.2;
  }
  return o;
})();
// Тиканье часов: 4 тика с чередованием высоты.
sounds.tick = (() => {
  const t1 = (f) => mix(sine(0.05, () => f, (p) => decay(18)(p) * 0.7), lowpass(bandNoise(0.03, () => 3000, 1.5, (p) => decay(25)(p) * 1.4), 6000));
  return mix(...[0, 1, 2, 3].map((k) => delay(t1(k % 2 ? 1900 : 2400), k * 1.0)));
})();
// Тревожный низкий удар.
sounds.lowhit = mix(
  sine(2.2, (p) => 46 + 30 * Math.exp(-7 * p), (p) => decay(1.9)(p) * 1.0),
  sine(2.2, (p) => 49 + 28 * Math.exp(-7 * p), (p) => decay(2.1)(p) * 0.7),
  lowpass(bandNoise(0.8, () => 300, 0.7, (p) => decay(7)(p) * 1.2), 700),
);

// Атмосферы длиной 18 с (фон сцены; громкость задаётся в story.json).
const AMB = 18;
const slow = (t, f, ph = 0) => 0.5 + 0.5 * Math.sin(TAU * f * t + ph);
const scale = (b, g) => b.map((x) => x * g);
sounds.amb_room = (() => {
  const rumble = lowpass(buf(AMB).map(() => rnd()), 110);
  const hum = sine(AMB, () => 50, () => 0.05);
  const air = bandNoise(AMB, () => 900, 0.7, (p) => 0.05 * (0.6 + 0.4 * slow(p * AMB, 0.13)));
  return mix(scale(rumble, 9), hum, air);
})();
sounds.amb_street = (() => {
  const traffic = lowpass(buf(AMB).map(() => rnd()), 260).map((x, i) => x * (0.5 + 0.5 * slow(i / SR, 0.09)));
  const wind = bandNoise(AMB, () => 520, 0.8, (p) => 0.12 * (0.4 + 0.6 * slow(p * AMB, 0.17, 1)));
  const hiss = bandNoise(AMB, () => 3200, 0.6, () => 0.02);
  return mix(scale(traffic, 8), wind, hiss);
})();
sounds.amb_night = (() => {
  const wind = bandNoise(AMB, () => 360, 1.1, (p) => 0.2 * (0.3 + 0.7 * slow(p * AMB, 0.11)));
  const crickets = buf(AMB).map((_, i) => {
    const t = i / SR;
    const chirp = Math.max(0, Math.sin(TAU * 7.5 * t)) ** 3 * (slow(t, 0.35) > 0.45 ? 1 : 0.15);
    return Math.sin(TAU * 4300 * t) * chirp * 0.035;
  });
  const city = lowpass(buf(AMB).map(() => rnd()), 140);
  return mix(wind, crickets, scale(city, 5));
})();
sounds.amb_bakery = (() => {
  const warm = lowpass(buf(AMB).map(() => rnd()), 180);
  const fire = buf(AMB);
  for (let i = 0; i < fire.length; i++) if (Math.abs(rnd()) > 0.9993) for (let k = 0; k < 90 && i + k < fire.length; k++) fire[i + k] += rnd() * Math.exp(-k / 18) * 0.6;
  const hum = sine(AMB, () => 60, () => 0.04);
  return mix(scale(warm, 7), lowpass(fire, 4500), hum);
})();

sounds.amb_lift = (() => {
  // шахта лифта: низкий гул троса и мотора, редкие металлические скрипы
  const rumble = lowpass(buf(AMB).map(() => rnd()), 90);
  const hum = sine(AMB, () => 62, () => 0.07);
  const motor = sine(AMB, () => 124 + 3 * Math.sin(0.9), () => 0.02);
  const air = bandNoise(AMB, () => 500, 0.8, (p) => 0.03 * (0.5 + 0.5 * slow(p * AMB, 0.17)));
  return mix(scale(rumble, 10), hum, motor, air);
})();

// ── v2: эффекты для хоррор-монтажа. Добавлены В КОНЕЦ (после всех остальных), чтобы общий ГПСЧ `rnd` не сдвигал старые звуки. ──
// Суб-удар: глубокий «бум» с затухающим хвостом (появление угрозы).
sounds.boom = mix(
  sine(2.4, (p) => 30 + 70 * Math.exp(-10 * p), (p) => decay(2.4)(p) * 1.3),
  sine(2.4, (p) => 58 + 40 * Math.exp(-8 * p), (p) => decay(3.5)(p) * 0.7),
  lowpass(bandNoise(0.7, () => 600, 0.7, (p) => decay(8)(p) * 1.5), 1400),
);
// Глитч: стробирующий цифровой шум и рваные тоны.
sounds.glitch = (() => {
  const n = Math.round(0.6 * SR), o = new Float32Array(n);
  let i = 0, on = true;
  while (i < n) {
    const len = Math.round((0.012 + 0.04 * Math.abs(rnd())) * SR);
    const kind = Math.abs(rnd());
    const f = 300 + 3400 * Math.abs(rnd());
    for (let k = 0; k < len && i < n; k++, i++) {
      if (!on) continue;
      const x = kind < 0.5 ? rnd() : Math.sign(Math.sin((TAU * f * i) / SR)) * 0.7;
      o[i] = x * (1 - 0.5 * (k / len));
    }
    on = Math.abs(rnd()) > 0.25 ? true : !on;
  }
  return mix(o, lowpass(o, 900).map((x) => x * 1.2));
})();
// Вибрация телефона: две «жужжащие» посылки.
sounds.buzz = (() => {
  const pulse = (len) => mix(
    sine(len, () => 170, (p, t) => Math.min(1, t / 0.01, (len - t) / 0.02) * (0.7 + 0.3 * Math.sin(TAU * 42 * t)) * 0.8),
    sine(len, () => 340, (p, t) => Math.min(1, t / 0.01, (len - t) / 0.02) * 0.25),
    lowpass(bandNoise(len, () => 1200, 1, () => 0.25), 2500),
  );
  return mix(pulse(0.32), delay(pulse(0.32), 0.42));
})();
// Уведомление: два коротких тона вверх.
sounds.notify = mix(
  sine(0.5, () => 880, (p) => decay(6)(p) * 0.8),
  delay(sine(0.6, () => 1318.5, (p) => decay(5)(p) * 0.8), 0.13),
);
// Тревожное дыхание: два вдоха-выдоха.
sounds.breath = bandNoise(2.2, (p) => 1100 + 500 * Math.sin(p * 12), 0.8, (p) => bell((p * 2) % 1) ** 1.2 * 1.6);
// Металлический скрежет кабины.
sounds.metal = mix(
  sine(1.9, (p) => 260 + 520 * p * (1 + 0.15 * Math.sin(p * 60)), (p) => bell(p) * 0.55),
  sine(1.9, (p) => 395 + 790 * p * (1 + 0.15 * Math.sin(p * 55)), (p) => bell(p) * 0.35),
  bandNoise(1.9, () => 2800, 3, (p) => bell(p) * 0.7 * (0.6 + 0.4 * Math.abs(Math.sin(p * 90)))),
);
// Стингер двойника: скрежещущий диссонанс + суб-удар.
sounds.stab = mix(
  ...[1244.5, 1318.5, 1480, 1865].map((f, k) => sine(1.5, (p) => f * (1 - 0.18 * p) , (p, t) => decay(3.2)(p) * 0.22 * (0.7 + 0.3 * Math.sin(t * (30 + 7 * k))))),
  sine(1.5, (p) => 40 + 60 * Math.exp(-9 * p), (p) => decay(3)(p) * 1.1),
  lowpass(bandNoise(0.4, () => 1500, 0.8, (p) => decay(12)(p) * 1.2), 3000),
);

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
