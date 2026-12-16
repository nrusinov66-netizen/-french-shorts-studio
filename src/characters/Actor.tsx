import React from "react";
import type { CharacterDef, FaceName, HeldItem, Keyframe, LoopName, PoseName } from "../types";
import { clamp, easeInOut, easeOutBack, easeOutCubic, findSegment, forwardFill, hash, lerp } from "../engine/anim";
import { FACE_TABLE, POSE_TABLE, type FaceParams, type PoseParams } from "./poses";
import { Human, type Rig } from "./Human";
import { Cat } from "./Cat";

export const WORLD_W = 1080;
export const WORLD_H = 1920;
const BASE_SCALE = 1.45;

type Full = {
  t: number;
  dur?: number;
  x: number; y: number; scale: number; facing: number; rot: number; hop: number;
  pose: PoseName; face: FaceName; hold: HeldItem | null; hood: boolean; visible: boolean; loop: LoopName;
};

const DEFAULTS = {
  x: 0.5, y: 0.645, scale: 1, facing: 0, rot: 0, hop: 0,
  pose: "idle" as PoseName, face: "neutral" as FaceName, hold: null as HeldItem | null,
  hood: false, visible: true, loop: "none" as LoopName,
};

/** Разворачивает timeline: заполняет пропуски и выбирает ракурс по направлению движения. */
export function buildKeys(timeline: Keyframe[], isCat: boolean): Full[] {
  const sorted = [...timeline].sort((a, b) => a.t - b.t);
  const patched: Keyframe[] = [];
  let prevX: number | undefined;
  for (const k of sorted) {
    const copy = { ...k };
    if (copy.facing === undefined && prevX !== undefined && copy.x !== undefined && Math.abs(copy.x - prevX) > 0.02) {
      copy.facing = copy.x > prevX ? 0.8 : -0.8;
    }
    if (copy.x !== undefined) prevX = copy.x;
    patched.push(copy);
  }
  const base = { ...DEFAULTS, pose: (isCat ? "stand" : "idle") as PoseName };
  return forwardFill(patched, base) as unknown as Full[];
}

export type ActorProps = {
  def: CharacterDef;
  keys: Full[];
  uid: string;
  time: number;
  /** 0..1 — персонаж говорит прямо сейчас. */
  speaking: number;
  /** 0..1 — говорит кто-то другой (кивки слушателя). */
  listening?: number;
  seed: number;
};

const mix = (a: PoseParams, b: PoseParams, p: number): PoseParams => ({
  sL: lerp(a.sL, b.sL, p), bL: lerp(a.bL, b.bL, p), sR: lerp(a.sR, b.sR, p), bR: lerp(a.bR, b.bR, p),
  lean: lerp(a.lean, b.lean, p), head: lerp(a.head, b.head, p), drop: lerp(a.drop, b.drop, p),
  spread: lerp(a.spread, b.spread, p), sy: lerp(a.sy, b.sy, p),
});

const mixFace = (a: FaceParams, b: FaceParams, p: number): FaceParams => ({
  eye: lerp(a.eye, b.eye, p), pupil: lerp(a.pupil, b.pupil, p), browA: lerp(a.browA, b.browA, p),
  browY: lerp(a.browY, b.browY, p), mouthW: lerp(a.mouthW, b.mouthW, p), mouthO: lerp(a.mouthO, b.mouthO, p),
  mouthC: lerp(a.mouthC, b.mouthC, p), sweat: lerp(a.sweat, b.sweat, p), blush: lerp(a.blush, b.blush, p),
  arc: lerp(a.arc, b.arc, p),
});

export const Actor: React.FC<ActorProps> = ({ def, keys, uid, time, speaking, seed, listening = 0 }) => {
  const isCat = def.kind === "cat";
  const seg = findSegment(keys, time, 0.4);
  const { a, b, raw } = seg;
  const pe = easeInOut(raw);
  const pp = easeOutBack(raw, 0.9);
  const pf = easeOutCubic(raw);

  const x = lerp(a.x, b.x, pe);
  const y = lerp(a.y, b.y, pe);
  const scale = lerp(a.scale, b.scale, pe);
  const facing = lerp(a.facing, b.facing, pe);
  const rot = lerp(a.rot, b.rot, pe);
  const vis = lerp(a.visible ? 1 : 0, b.visible ? 1 : 0, raw);
  if (vis <= 0.01) return null;

  const moving = Math.abs(b.x - a.x) * WORLD_W + Math.abs(b.y - a.y) * WORLD_H > 4 && raw > 0 && raw < 1;
  const gaitAmt = moving ? Math.min(1, raw * 7, (1 - raw) * 7) : 0;
  const dist = Math.abs(x - a.x) * WORLD_W + Math.abs(y - a.y) * WORLD_H;
  const running = b.pose === "run";
  const gaitPhase = (dist / (running ? 78 : 56)) * Math.PI;

  // позы
  let pose = mix(POSE_TABLE[a.pose], POSE_TABLE[b.pose], pp);
  const face = mixFace(FACE_TABLE[a.face], FACE_TABLE[b.face], pf);

  // петли (loop) — применяются с весом при смене
  const loopW = (name: LoopName): number => (b.loop === name ? (a.loop === name ? 1 : raw) : a.loop === name ? 1 - raw : 0);
  let bob = 0;
  let dx = 0;
  let footL = { x: 0, y: 0 };
  let footR = { x: 0, y: 0 };
  const T = time;
  const w = (n: LoopName) => loopW(n);
  pose = { ...pose };
  const straight = !!def.straightLegs && b.pose !== "crouch" && a.pose !== "crouch";
  if (straight) pose.drop = 0;
  if (w("bounce") > 0) {
    bob -= Math.abs(Math.sin(T * Math.PI * 3.2)) * 20 * w("bounce");
    pose.sL += Math.sin(T * 9) * 8 * w("bounce");
    pose.sR -= Math.sin(T * 9) * 8 * w("bounce");
  }
  if (w("tremble") > 0) {
    dx += Math.sin(T * 85 + seed) * 3 * w("tremble");
    pose.lean += Math.sin(T * 61) * 1.6 * w("tremble");
    pose.bL += Math.sin(T * 70) * 6 * w("tremble");
    pose.bR += Math.cos(T * 74) * 6 * w("tremble");
  }
  if (w("sway") > 0) {
    pose.lean += Math.sin(T * Math.PI * 1.1 + seed) * 3.5 * w("sway");
    pose.head += Math.sin(T * Math.PI * 0.8 + seed) * 4 * w("sway");
  }
  if (w("wave") > 0) pose.bR += Math.sin(T * Math.PI * 4.4) * 30 * w("wave");
  if (w("knead") > 0) {
    const k = w("knead");
    pose.bL += Math.sin(T * Math.PI * 3.6) * 22 * k;
    pose.bR += Math.sin(T * Math.PI * 3.6 + Math.PI) * 22 * k;
    pose.sL += Math.cos(T * Math.PI * 3.6) * 8 * k;
    pose.sR += Math.cos(T * Math.PI * 3.6 + Math.PI) * 8 * k;
    pose.lean += Math.sin(T * Math.PI * 3.6) * 3 * k;
    bob += Math.abs(Math.sin(T * Math.PI * 3.6)) * 4 * k;
  }
  if (w("gesture") > 0) {
    pose.sR += Math.sin(T * 5.1 + seed) * 16 * w("gesture");
    pose.bR += Math.sin(T * 3.3) * 22 * w("gesture");
    pose.sL += Math.sin(T * 4.3 + 1) * 10 * w("gesture");
  }
  if (w("pace") > 0) {
    const ph = T * Math.PI * 2.4;
    footL = { x: 0, y: Math.max(0, Math.sin(ph)) * 18 * w("pace") };
    footR = { x: 0, y: Math.max(0, -Math.sin(ph)) * 18 * w("pace") };
    bob -= Math.abs(Math.sin(ph)) * 5 * w("pace");
  }
  // речь: кивки и жесты
  if (speaking > 0.01) {
    pose.head += Math.sin(T * 8.5 + seed) * 2.6 * speaking;
    pose.sR += Math.sin(T * 4.2 + seed) * 7 * speaking;
    pose.bR += Math.sin(T * 5.3) * 10 * speaking;
    bob -= Math.abs(Math.sin(T * 8.5 + seed)) * 1.5 * speaking;
  }
  // «жизнь» в покое: микро-движения головы, рук и корпуса, перенос веса — герой никогда не замирает как картинка
  {
    const still = 1 - Math.min(1, gaitAmt * 1.5);
    const fear = b.face === "scared" || b.face === "shocked" || b.face === "worried" ? 1.8 : 1;
    pose.head += (Math.sin(T * 0.7 + seed) * 1.6 + Math.sin(T * 1.9 + seed * 2) * 0.8) * fear * still;
    pose.lean += Math.sin(T * 0.5 + seed * 3) * 0.9 * still;
    pose.sL += Math.sin(T * 1.1 + seed) * 2.2 * still;
    pose.sR += Math.sin(T * 0.9 + seed * 2 + 1) * 2.2 * still;
    pose.bL += Math.sin(T * 1.7 + seed) * 3 * still;
    pose.bR += Math.sin(T * 1.4 + seed * 2) * 3 * still;
    dx += Math.sin(T * 0.6 + seed) * 3 * still;
    // слушатель кивает и чуть подаётся вперёд
    pose.head += Math.sin(T * 2.3 + seed) * 1.7 * listening * still;
    pose.lean += listening * 0.8 * still;
  }
  // дыхание
  pose.sy += Math.sin(T * Math.PI * 0.9 + seed) * 0.008;
  bob += Math.sin(T * Math.PI * 0.9 + seed) * 1.4;

  // ходьба
  if (gaitAmt > 0) {
    const stride = running ? 22 : straight ? 19 : 14;
    const lift = straight ? 4 : running ? 36 : b.pose === "sneak" ? 12 : 22;
    const s = Math.sin(gaitPhase);
    const c = Math.cos(gaitPhase);
    footL = { x: footL.x + s * stride * gaitAmt, y: footL.y + Math.max(0, c) * lift * gaitAmt };
    footR = { x: footR.x - s * stride * gaitAmt, y: footR.y + Math.max(0, -c) * lift * gaitAmt };
    bob -= Math.abs(c) * (straight ? 1 : running ? 12 : 6) * gaitAmt;
    pose.lean += s * 1.6 * gaitAmt;
    const armsDown = pose.sR < 40 && pose.sL < 40;
    const swing = running ? 34 : armsDown ? 13 : 0;
    pose.sL += s * swing * gaitAmt;
    pose.sR -= s * swing * gaitAmt;
    if (running) {
      pose.bL += s * 30 * gaitAmt;
      pose.bR -= s * 30 * gaitAmt;
    }
  }
  // прыжок
  if (b.hop && raw > 0 && raw < 1) bob -= Math.sin(Math.PI * raw) * b.hop;

  // зеркалирование: «правая» рука позы — главная, она со стороны взгляда
  const s = clamp((facing + 0.15) / 0.3);
  const rig: Rig = {
    sL: lerp(pose.sR, pose.sL, s), bL: lerp(pose.bR, pose.bL, s),
    sR: lerp(pose.sL, pose.sR, s), bR: lerp(pose.bL, pose.bR, s),
    lean: pose.lean, head: pose.head, drop: pose.drop, spread: pose.spread, sy: pose.sy,
    footL, footR, bob,
  };
  // «L» в мире — левая от зрителя. При взгляде влево главная рука — левая.
  const mainSide: "L" | "R" = facing < -0.05 ? "L" : "R";
  const hold = raw > 0.3 ? b.hold : a.hold;
  const hood = raw > 0.5 ? b.hood : a.hood;

  // моргание
  const period = 3.1 + hash(seed) * 1.6;
  const bt = (T + hash(seed + 3) * period) % period;
  const blink = bt < 0.15 ? 1 - Math.abs(bt / 0.075 - 1) : 0;

  // взгляд: быстрые «перескоки» глаз (саккады) каждые 1–2,5 с; во время речи — спокойнее
  const gp = 1.3 + hash(seed + 11) * 1.2;
  const gi = Math.floor((T + seed * 0.37) / gp);
  const gt = clamp(((T + seed * 0.37) - gi * gp) / 0.09);
  const amp = speaking > 0.01 ? 0.45 : 1;
  const gx = lerp((hash(gi * 3 + seed - 3) - 0.5) * 9, (hash(gi * 3 + seed) - 0.5) * 9, gt) * amp;
  const gy = lerp((hash(gi * 5 + seed - 4) - 0.5) * 5, (hash(gi * 5 + seed + 1) - 0.5) * 5, gt) * amp;

  // говорим: рот
  const talk = speaking > 0.01 ? speaking * (0.2 + 0.7 * hash(Math.floor(T * 9) + seed)) * (0.6 + 0.4 * Math.abs(Math.sin(T * 17))) : 0;
  const faceTalk: FaceParams = { ...face, mouthO: Math.max(face.mouthO, talk), mouthW: face.mouthW + talk * 4 };

  const px = x * WORLD_W + dx;
  const py = y * WORLD_H;
  const hScale = (def.height ?? 1) * BASE_SCALE * scale;
  const flip = facing < 0 ? -1 : 1;

  return (
    <g transform={`translate(${px.toFixed(2)} ${py.toFixed(2)}) rotate(${rot.toFixed(2)})`} opacity={vis}>
      <g transform={`scale(${(hScale * (isCat ? flip : 1)).toFixed(4)} ${(hScale * pose.sy).toFixed(4)})`}>
        {isCat ? (
          <Cat
            def={def}
            pose={b.pose}
            face={faceTalk}
            blink={blink}
            time={T}
            gait={gaitAmt}
            phase={gaitPhase * 1.5}
            speaking={speaking}
          />
        ) : (
          <Human
            def={def}
            uid={uid}
            rig={rig}
            face={faceTalk}
            look={clamp(facing, -1, 1)}
            blink={blink}
            gazeX={gx}
            gazeY={gy}
            hood={hood}
            hold={hold}
            mainSide={mainSide}
            time={T}
          />
        )}
      </g>
    </g>
  );
};
