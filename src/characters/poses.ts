import type { FaceName, PoseName } from "../types";

/** Углы в градусах. 0 = рука вниз, положительные = в сторону от тела. */
export type PoseParams = {
  /** Плечо «левой» (главной противоположной) руки: подъём от тела. */
  sL: number;
  /** Сгиб предплечья: >0 — кисть вверх, <0 — к телу. */
  bL: number;
  sR: number;
  bR: number;
  /** Наклон корпуса. */
  lean: number;
  /** Наклон головы. */
  head: number;
  /** Насколько таз опущен (px). */
  drop: number;
  /** Дополнительный разворот стоп (px). */
  spread: number;
  /** Растяжение по вертикали. */
  sy: number;
};

const P = (o: Partial<PoseParams>): PoseParams => ({
  sL: 10, bL: -6, sR: 10, bR: -6, lean: 0, head: 0, drop: 0, spread: 0, sy: 1, ...o,
});

export const POSE_TABLE: Record<PoseName, PoseParams> = {
  idle: P({}),
  scared: P({ sL: 72, bL: 146, sR: 72, bR: 146, lean: -5, drop: 14, spread: 6, sy: 0.98 }),
  surprised: P({ sL: 96, bL: 36, sR: 96, bR: 36, lean: -7, sy: 1.04 }),
  point: P({ sL: 8, bL: -4, sR: 100, bR: 0, lean: 3 }),
  shrug: P({ sL: 38, bL: 96, sR: 38, bR: 96, head: 7 }),
  think: P({ sL: 14, bL: -4, sR: 50, bR: 168, head: -6 }),
  hold: P({ sL: 12, bL: -4, sR: 34, bR: 84 }),
  cheer: P({ sL: 158, bL: 6, sR: 158, bR: 6, lean: -2, sy: 1.05 }),
  crouch: P({ sL: 34, bL: -26, sR: 34, bR: -26, lean: 10, drop: 62, spread: 22 }),
  sneak: P({ sL: 24, bL: 40, sR: 24, bR: 40, lean: 12, head: 8, drop: 38, spread: 10 }),
  knead: P({ sL: 30, bL: -70, sR: 30, bR: -70, lean: 9, drop: 8 }),
  hips: P({ sL: 52, bL: -102, sR: 52, bR: -102, lean: -2, spread: 6 }),
  run: P({ sL: 40, bL: 64, sR: 40, bR: 64, lean: 12, drop: 12 }),
  freeze: P({ sL: 16, bL: 0, sR: 16, bR: 0, lean: -3, sy: 1.02 }),
  phone: P({ sL: 12, bL: -6, sR: 44, bR: 150 }),
  wave: P({ sL: 10, bL: -6, sR: 112, bR: 64 }),
  sad: P({ sL: 6, bL: -4, sR: 6, bR: -4, lean: 6, head: 14, drop: 6, sy: 0.98 }),
  reach: P({ sL: 12, bL: -4, sR: 104, bR: -10, lean: 7 }),
  sit_up: P({ sL: 30, bL: -78, sR: 30, bR: -78, lean: -2 }),
  // позы кота используют только lean/drop/sy
  sit: P({}),
  stand: P({}),
  arch: P({ lean: 0, sy: 1.12 }),
  pounce: P({ lean: 14, drop: 20 }),
};

export type FaceParams = {
  /** Открытость глаз (1 = обычно). */
  eye: number;
  /** Размер зрачка. */
  pupil: number;
  /** Наклон бровей: >0 сердитые (внутренний край вниз), <0 печальные/испуганные. */
  browA: number;
  /** Высота бровей (px, отрицательные = выше). */
  browY: number;
  mouthW: number;
  mouthO: number;
  mouthC: number;
  sweat: number;
  blush: number;
  /** Глаза-дуги (смех, сон): 0..1. */
  arc: number;
};

const F = (o: Partial<FaceParams>): FaceParams => ({
  eye: 1, pupil: 1, browA: 0, browY: 0, mouthW: 32, mouthO: 0, mouthC: 0.35, sweat: 0, blush: 0, arc: 0, ...o,
});

export const FACE_TABLE: Record<FaceName, FaceParams> = {
  neutral: F({}),
  happy: F({ eye: 0.95, browA: -4, browY: -4, mouthW: 40, mouthO: 0.25, mouthC: 1, blush: 0.6 }),
  scared: F({ eye: 1.25, pupil: 0.55, browA: -22, browY: -14, mouthW: 26, mouthO: 0.55, mouthC: -0.5, sweat: 1 }),
  surprised: F({ eye: 1.3, pupil: 0.8, browA: -8, browY: -18, mouthW: 22, mouthO: 0.75, mouthC: 0 }),
  shocked: F({ eye: 1.5, pupil: 0.4, browA: -10, browY: -22, mouthW: 30, mouthO: 1, mouthC: -0.1, sweat: 1 }),
  angry: F({ eye: 0.78, pupil: 0.9, browA: 24, browY: 6, mouthW: 44, mouthO: 0.2, mouthC: -0.8 }),
  sad: F({ eye: 0.85, browA: -20, browY: 2, mouthW: 30, mouthC: -0.9 }),
  worried: F({ eye: 1.05, browA: -16, browY: -6, mouthW: 30, mouthO: 0.1, mouthC: -0.35, sweat: 0.7 }),
  sly: F({ eye: 0.62, browA: 12, browY: -2, mouthW: 42, mouthC: 0.9, blush: 0.2 }),
  sleep: F({ eye: 0.1, arc: 1, browA: -4, mouthW: 22, mouthO: 0.12, mouthC: 0.1 }),
  determined: F({ eye: 0.92, browA: 14, browY: 2, mouthW: 36, mouthC: -0.1 }),
  laugh: F({ eye: 0.3, arc: 1, browA: -8, browY: -8, mouthW: 56, mouthO: 0.95, mouthC: 1, blush: 0.8 }),
  grin: F({ eye: 0.7, pupil: 0.7, browA: 20, browY: 0, mouthW: 78, mouthO: 0.35, mouthC: 1 }),
  tired: F({ eye: 0.5, browA: -6, browY: 4, mouthW: 28, mouthO: 0.18, mouthC: -0.2 }),
};

export const LINE = "#1b1b24";
export const LINE_W = 5;
