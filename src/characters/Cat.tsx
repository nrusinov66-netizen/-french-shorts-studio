import React from "react";
import type { CharacterDef, PoseName } from "../types";
import type { FaceParams } from "./poses";
import { LINE, LINE_W } from "./poses";

const S = { stroke: LINE, strokeWidth: LINE_W, strokeLinejoin: "round", strokeLinecap: "round" } as const;

export type CatProps = {
  def: CharacterDef;
  pose: PoseName;
  face: FaceParams;
  blink: number;
  time: number;
  /** Вес ходьбы 0..1 и фаза шага. */
  gait: number;
  phase: number;
  speaking: number;
};

type Cfg = { bx: number; by: number; rx: number; ry: number; rot: number; hx: number; hy: number; leg: number; upright: boolean };

const CFG: Partial<Record<PoseName, Cfg>> = {
  stand: { bx: 0, by: -66, rx: 84, ry: 44, rot: 0, hx: 92, hy: -108, leg: 34, upright: false },
  sit: { bx: -8, by: -88, rx: 50, ry: 78, rot: -6, hx: 30, hy: -172, leg: 24, upright: true },
  arch: { bx: 0, by: -100, rx: 84, ry: 58, rot: 0, hx: 84, hy: -78, leg: 40, upright: false },
  pounce: { bx: 0, by: -48, rx: 86, ry: 38, rot: 8, hx: 96, hy: -70, leg: 22, upright: false },
};

export const Cat: React.FC<CatProps> = ({ def, pose, face, blink, time, gait, phase, speaking }) => {
  const fur = def.fur ?? "#2a2a33";
  const acc = def.furAccent ?? "#f3eadb";
  const key: PoseName = pose in CFG ? pose : "stand";
  const c = (CFG[key] ?? CFG.stand) as Cfg;
  const eyeOpen = Math.max(0.08, face.eye * (1 - blink));
  const tailSway = Math.sin(time * 3.2) * (key === "arch" ? 6 : 16);
  const mouthOpen = Math.max(face.mouthO, speaking * 0.5);

  const legAt = (x: number, ph: number) => {
    const lift = gait > 0.01 ? Math.max(0, Math.sin(ph)) * 16 * gait : 0;
    const sw = gait > 0.01 ? Math.cos(ph) * 14 * gait : 0;
    const len = c.leg + 22;
    return (
      <g>
        <path d={`M ${x} ${-len} L ${x + sw} ${-lift}`} stroke={LINE} strokeWidth={26 + LINE_W * 2} strokeLinecap="round" />
        <path d={`M ${x} ${-len} L ${x + sw} ${-lift}`} stroke={fur} strokeWidth={26} strokeLinecap="round" />
        <ellipse cx={x + sw + 6} cy={-lift - 3} rx={20} ry={11} fill={acc} {...S} />
      </g>
    );
  };

  const tail = c.upright
    ? `M -46 -34 C -110 -30 -120 -90 ${-84 + tailSway} -104`
    : key === "arch"
      ? `M -78 -90 C -112 -150 ${-90 + tailSway} -200 ${-70 + tailSway} -250`
      : `M -78 -72 C -130 -80 -120 -150 ${-100 + tailSway} ${-170 + tailSway * 0.3}`;

  return (
    <g>
      <ellipse cx={0} cy={2} rx={92} ry={14} fill="rgba(0,0,0,0.25)" />
      <path d={tail} fill="none" stroke={LINE} strokeWidth={24 + LINE_W * 2} strokeLinecap="round" />
      <path d={tail} fill="none" stroke={fur} strokeWidth={24} strokeLinecap="round" />
      {!c.upright && (
        <>
          {legAt(-52, phase + Math.PI)}
          {legAt(-26, phase)}
        </>
      )}
      <g transform={`rotate(${c.rot} ${c.bx} ${c.by})`}>
        <ellipse cx={c.bx} cy={c.by} rx={c.rx} ry={c.ry} fill={fur} {...S} />
        {c.upright ? (
          <>
            <ellipse cx={c.bx + 14} cy={c.by + 8} rx={26} ry={50} fill={acc} {...S} strokeWidth={4} />
            <ellipse cx={c.bx - 26} cy={-36} rx={42} ry={34} fill={fur} {...S} />
          </>
        ) : (
          <ellipse cx={c.bx + 16} cy={c.by + c.ry * 0.5} rx={c.rx * 0.5} ry={c.ry * 0.5} fill={acc} stroke="none" />
        )}
        {key === "arch" &&
          [-60, -30, 0, 30, 60].map((x) => (
            <path key={x} d={`M ${x - 9} ${c.by - c.ry + 6} L ${x} ${c.by - c.ry - 18} L ${x + 9} ${c.by - c.ry + 6}`} fill={fur} {...S} strokeWidth={4} />
          ))}
      </g>
      {c.upright ? (
        <>
          <ellipse cx={c.bx + 34} cy={-24} rx={16} ry={26} fill={acc} {...S} />
          <ellipse cx={c.bx + 6} cy={-14} rx={16} ry={26} fill={acc} {...S} />
        </>
      ) : (
        <>
          {legAt(26, phase)}
          {legAt(54, phase + Math.PI)}
        </>
      )}
      {/* голова */}
      <g transform={`translate(${c.hx} ${c.hy}) rotate(${key === "arch" ? 12 : 0})`}>
        <path d="M -34 -22 L -30 -64 L -6 -36 Z" fill={fur} {...S} />
        <path d="M 34 -22 L 30 -64 L 6 -36 Z" fill={fur} {...S} />
        <path d="M -27 -30 L -26 -50 L -14 -38 Z" fill="#f29aa8" />
        <path d="M 27 -30 L 26 -50 L 14 -38 Z" fill="#f29aa8" />
        <ellipse cx={0} cy={0} rx={46} ry={38} fill={fur} {...S} />
        <ellipse cx={0} cy={14} rx={26} ry={18} fill={acc} stroke="none" />
        {face.arc > 0.5 ? (
          <>
            <path d="M -30 -4 Q -18 -14 -6 -4" fill="none" {...S} />
            <path d="M 6 -4 Q 18 -14 30 -4" fill="none" {...S} />
          </>
        ) : (
          [-18, 18].map((x) => (
            <g key={x} transform={`translate(${x} -4) scale(1 ${eyeOpen})`}>
              <ellipse rx={13} ry={16} fill="#f7e24a" {...S} strokeWidth={4} />
              <ellipse rx={4.5 * face.pupil + 1} ry={14} fill={LINE} />
            </g>
          ))
        )}
        <path d="M -6 12 L 6 12 L 0 19 Z" fill="#f29aa8" stroke={LINE} strokeWidth={3} strokeLinejoin="round" />
        {mouthOpen > 0.15 ? (
          <ellipse cx={0} cy={28} rx={9} ry={4 + mouthOpen * 10} fill="#6e1626" {...S} strokeWidth={3} />
        ) : (
          <path d="M 0 19 Q -10 30 -18 24 M 0 19 Q 10 30 18 24" fill="none" {...S} strokeWidth={3.5} />
        )}
        {[-1, 1].flatMap((s) =>
          [-6, 4].map((dy) => (
            <path key={`${s}${dy}`} d={`M ${s * 28} ${14 + dy} L ${s * 66} ${8 + dy * 2}`} stroke={LINE} strokeWidth={2.5} strokeLinecap="round" />
          )),
        )}
      </g>
    </g>
  );
};
