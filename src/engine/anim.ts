// Небольшая библиотека для анимации по ключевым кадрам. Не зависит от Remotion.

export const clamp = (v: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, p: number): number => a + (b - a) * p;

export const easeInOut = (p: number): number => 0.5 - Math.cos(Math.PI * clamp(p)) / 2;
export const easeOutCubic = (p: number): number => 1 - Math.pow(1 - clamp(p), 3);
export const easeInCubic = (p: number): number => Math.pow(clamp(p), 3);
/** Мультяшный «перелёт» с возвратом. */
export const easeOutBack = (p: number, s = 1.2): number => {
  const q = clamp(p) - 1;
  return 1 + (s + 1) * q * q * q + s * q * q;
};
/** Затухающая пружина 0..1 (с лёгким перелётом). */
export const springOut = (p: number): number => {
  const q = clamp(p);
  if (q >= 1) return 1;
  return 1 - Math.exp(-6.5 * q) * Math.cos(q * 11);
};

/** Детерминированный псевдослучайный шум по числу (нужен, чтобы кадры рендерились одинаково). */
export const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

export type Segment<T> = { a: T; b: T; raw: number };

/**
 * Находит пару ключей, между которыми идёт переход в момент time.
 * Ключ `b` начинает переход в момент b.t и длится b.dur (или defaultDur) секунд.
 */
export function findSegment<T extends { t: number; dur?: number }>(
  keys: T[],
  time: number,
  defaultDur: number,
): Segment<T> {
  let idx = 0;
  for (let i = 0; i < keys.length; i++) {
    if (keys[i].t <= time) idx = i;
    else break;
  }
  const b = keys[idx];
  const a = keys[Math.max(0, idx - 1)];
  if (idx === 0) return { a: b, b, raw: 1 };
  const dur = Math.max(0.001, b.dur ?? defaultDur);
  return { a, b, raw: clamp((time - b.t) / dur) };
}

/** Заполняет пропущенные поля значениями из предыдущего ключа. */
export function forwardFill<K extends { t: number }, F extends Record<string, unknown>>(
  keys: K[],
  defaults: F,
): Array<K & F> {
  const sorted = [...keys].sort((x, y) => x.t - y.t);
  const out: Array<K & F> = [];
  let carry: Record<string, unknown> = { ...defaults };
  for (const k of sorted) {
    const merged: Record<string, unknown> = { ...carry };
    for (const [name, value] of Object.entries(k)) {
      if (value !== undefined) merged[name] = value;
    }
    carry = merged;
    out.push(merged as K & F);
  }
  return out;
}
