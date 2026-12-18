import React from "react";
import type { CharacterDef, HeldItem } from "../types";
import type { FaceParams } from "./poses";
import { LINE, LINE_W } from "./poses";
import { Head } from "./Head";
import { Prop } from "./Prop";
import { usePremium } from "../engine/premium";

export type Rig = {
  sL: number; bL: number; sR: number; bR: number;
  lean: number; head: number; drop: number; spread: number; sy: number;
  /** Смещение стоп (px): x вбок, y вверх. */
  footL: { x: number; y: number };
  footR: { x: number; y: number };
  /** Дополнительное вертикальное покачивание корпуса. */
  bob: number;
};

export type HumanProps = {
  def: CharacterDef;
  uid: string;
  rig: Rig;
  face: FaceParams;
  look: number;
  blink: number;
  gazeX?: number;
  gazeY?: number;
  hood: boolean;
  hold: HeldItem | null;
  mainSide: "L" | "R";
  time: number;
};

const S = { stroke: LINE, strokeWidth: LINE_W, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const rad = (d: number): number => (d * Math.PI) / 180;

type P = { x: number; y: number };

const ik = (h: P, f: P, l1: number, l2: number, side: -1 | 1): P => {
  const dx = f.x - h.x;
  const dy = f.y - h.y;
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.5);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d || 1);
  const hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = dx / (Math.hypot(dx, dy) || 1);
  const uy = dy / (Math.hypot(dx, dy) || 1);
  return { x: h.x + ux * a - uy * hh * side, y: h.y + uy * a + ux * hh * side };
};

const arm = (sh: P, s: number, b: number, out: 1 | -1, l1 = 68, l2 = 66): { el: P; hand: P } => {
  const el = { x: sh.x + out * Math.sin(rad(s)) * l1, y: sh.y + Math.cos(rad(s)) * l1 };
  const a2 = s + b;
  const hand = { x: el.x + out * Math.sin(rad(a2)) * l2, y: el.y + Math.cos(rad(a2)) * l2 };
  return { el, hand };
};

export const Human: React.FC<HumanProps> = ({ def, uid, rig, face, look, blink, hood, hold, mainSide, time, gazeX, gazeY }) => {
  const pm = usePremium();
  const skin = def.skin ?? "#f2c9a0";
  const top = def.top ?? "#4a6fd1";
  const accent = def.topAccent ?? "#ffffff";
  const bottom = def.bottom ?? "#2f3a5a";
  const shoes = def.shoes ?? "#5a3a24";
  const style = def.topStyle ?? "plain";
  const build = def.build ?? "normal";
  const hooded = hood && (def.accessories ?? []).includes("hood");
  const longSleeves = def.longSleeves ?? (style === "coat" || style === "robe" || style === "uniform" || hooded);
  const sw = build === "slim" ? 50 : build === "round" ? 70 : 58;
  const ww = build === "slim" ? 42 : build === "round" ? 82 : 50;
  const belly = build === "round" ? 18 : 0;

  const hipY = -160 + rig.drop + rig.bob;
  const hipL: P = { x: -26, y: hipY };
  const hipR: P = { x: 26, y: hipY };
  const fL: P = { x: -36 - rig.spread + rig.footL.x, y: -rig.footL.y };
  const fR: P = { x: 36 + rig.spread + rig.footR.x, y: -rig.footR.y };
  const legL = def.straightLegs ? 80.5 : 86;
  const kL = ik(hipL, fL, legL, legL, 1);
  const kR = ik(hipR, fR, legL, legL, -1);

  const shY = -288;
  const shL: P = { x: -(sw + 2), y: shY };
  const shR: P = { x: sw + 2, y: shY };
  const aL = arm(shL, rig.sL, rig.bL, -1);
  const aR = arm(shR, rig.sR, rig.bR, 1);
  const main = mainSide === "R" ? aR : aL;

  const torso =
    `M ${-sw} -272 Q ${-sw} -306 ${-sw + 22} -306 L ${sw - 22} -306 Q ${sw} -306 ${sw} -272 ` +
    `C ${ww + 4 + belly} -230 ${ww + belly} -190 ${ww} -160 L ${-ww} -160 C ${-ww - belly} -190 ${-ww - 4 - belly} -230 ${-sw} -272 Z`;

  const sleeveColor = longSleeves ? top : skin;
  const limb = (pts: P[], w: number, color: string) => {
    const d = pts.map((p, i) => `${i ? "L" : "M"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    return (
      <g>
        <path d={d} fill="none" stroke={LINE} strokeWidth={w + LINE_W * 2} strokeLinecap="round" strokeLinejoin="round" />
        <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  };

  const drawArm = (sh: P, a: { el: P; hand: P }, isMain: boolean) => (
    <g>
      {limb([sh, a.el], 32, top)}
      {limb([a.el, a.hand], longSleeves ? 29 : 24, sleeveColor)}
      <circle cx={a.hand.x} cy={a.hand.y} r={18} fill={skin} {...S} />
      {isMain && hold && (
        <g transform={`translate(${a.hand.x} ${a.hand.y})`}>
          <Prop item={hold} time={time} />
        </g>
      )}
    </g>
  );

  const shoe = (f: P, out: number) => (
    <ellipse cx={f.x + out * 7 + look * 6} cy={f.y - 5} rx={32} ry={15} fill={shoes} {...S} />
  );

  const outfit = () => {
    switch (style) {
      case "stripes":
        return (
          <g clipPath={`url(#tc-${uid})`}>
            {[-286, -256, -226, -196, -166].map((y) => (
              <rect key={y} x={-100} y={y} width={200} height={14} fill={accent} />
            ))}
          </g>
        );
      case "apron":
        return (
          <g>
            <path d={`M ${-sw * 0.62} -292 L ${sw * 0.62} -292 L ${ww * 0.95} -130 L ${-ww * 0.95} -130 Z`} fill={accent} {...S} />
            <path d={`M ${-sw * 0.62} -292 L ${-sw * 0.5} -306 M ${sw * 0.62} -292 L ${sw * 0.5} -306`} {...S} />
            <rect x={-26} y={-210} width={52} height={36} rx={6} fill="none" {...S} strokeWidth={4} />
          </g>
        );
      case "coat":
        return (
          <g>
            <path d={`M ${-ww - 8} -170 L ${-ww - 20} -96 L ${ww + 20} -96 L ${ww + 8} -170 Z`} fill={top} {...S} />
            <path d="M 0 -306 L 0 -96" {...S} strokeWidth={4} />
            {[-262, -222, -182, -142].map((y) => (
              <circle key={y} cx={12} cy={y} r={6} fill={accent} stroke={LINE} strokeWidth={3} />
            ))}
            <path d="M -30 -306 L 0 -262 L 30 -306" fill="none" {...S} />
          </g>
        );
      case "robe":
        return (
          <g>
            <path d={`M ${-ww - 8} -170 L ${-ww - 22} -92 L ${ww + 22} -92 L ${ww + 8} -170 Z`} fill={top} {...S} />
            <path d="M -34 -306 L 6 -214 L 34 -306" fill={accent} {...S} />
            <rect x={-ww - 4} y={-196} width={ww * 2 + 8} height={16} rx={6} fill={accent} {...S} />
          </g>
        );
      case "uniform":
        return (
          <g>
            <path d="M -30 -306 L 0 -270 L 30 -306 L 22 -270 L 0 -240 L -22 -270 Z" fill="#fff" {...S} strokeWidth={3} />
            <path d="M -8 -270 L 8 -270 L 12 -190 L 0 -176 L -12 -190 Z" fill={accent} {...S} strokeWidth={3} />
            <rect x={-ww} y={-178} width={ww * 2} height={16} fill="#1b1b24" />
            <circle cx={30} cy={-244} r={9} fill="#e8c24a" stroke={LINE} strokeWidth={3} />
          </g>
        );
      default:
        return <path d="M -24 -306 Q 0 -280 24 -306" fill="none" {...S} strokeWidth={4} />;
    }
  };

  const scarf = (def.accessories ?? []).includes("scarf");
  const hoodDownBack = !hooded && (def.accessories ?? []).includes("hood");

  const upper = `rotate(${rig.lean} 0 ${hipY + 10}) translate(0 ${rig.drop + rig.bob})`;
  const farFirst = mainSide === "R";

  return (
    <g>
      {pm ? (
        <g>
          <ellipse cx={26} cy={4} rx={120} ry={22} fill="#05030f" opacity={0.42} filter="url(#pm-soft)" />
          <ellipse cx={0} cy={2} rx={64} ry={11} fill="#05030f" opacity={0.35} />
        </g>
      ) : (
        <ellipse cx={0} cy={2} rx={78} ry={16} fill="rgba(0,0,0,0.25)" />
      )}
      {/* ноги */}
      {limb([hipL, kL, fL], 34, bottom)}
      {limb([hipR, kR, fR], 34, bottom)}
      {shoe(fL, -1)}
      {shoe(fR, 1)}
      <g transform={upper}>
        {hoodDownBack && <path d="M -44 -306 Q 0 -250 44 -306 Z" fill={top} {...S} />}
        <clipPath id={`tc-${uid}`}>
          <path d={torso} />
        </clipPath>
        {/* дальняя рука под торсом не нужна — рисуем обе после торса */}
        <path d={torso} fill={top} {...S} />
        {outfit()}
        {pm && (
          <g clipPath={`url(#tc-${uid})`}>
            <path d={torso} fill="url(#pm-cloth)" />
            <path d={`M ${-sw * 0.3} -250 Q ${-sw * 0.1} -215 ${-ww * 0.4} -168`} fill="none" stroke="#0a0620" strokeOpacity={0.22} strokeWidth={5} strokeLinecap="round" />
            <path d={`M ${sw * 0.45} -262 Q ${sw * 0.2} -226 ${ww * 0.5} -172`} fill="none" stroke="#0a0620" strokeOpacity={0.18} strokeWidth={4} strokeLinecap="round" />
            <path d={`M ${-sw * 0.6} -290 Q ${-sw * 0.4} -300 ${-sw * 0.1} -302`} fill="none" stroke="#fff" strokeOpacity={0.3} strokeWidth={6} strokeLinecap="round" />
          </g>
        )}
        {scarf && (
          <g>
            <path d="M -48 -312 Q 0 -280 48 -312 L 44 -292 Q 0 -262 -44 -292 Z" fill="#d94b4b" {...S} />
            <path d="M 18 -290 L 34 -230 L 14 -228 L 6 -280 Z" fill="#d94b4b" {...S} />
          </g>
        )}
        {farFirst ? drawArm(shL, aL, false) : drawArm(shR, aR, false)}
        <rect x={-14} y={-322} width={28} height={26} fill={skin} {...S} />
        <g transform={`translate(0 -392) rotate(${rig.head} 0 78)`}>
          <Head def={def} uid={uid} face={face} look={look} blink={blink} hood={hood} gazeX={gazeX} gazeY={gazeY} />
        </g>
        {farFirst ? drawArm(shR, aR, true) : drawArm(shL, aL, true)}
        {/* предмет рисуется внутри главной руки; заглушка, чтобы main использовался */}
        <g data-hand={`${main.hand.x.toFixed(0)},${main.hand.y.toFixed(0)}`} />
      </g>
    </g>
  );
};
