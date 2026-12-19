import React from "react";
import type { CharacterDef } from "../types";
import type { FaceParams } from "./poses";
import { LINE, LINE_W } from "./poses";
import { usePremium } from "../engine/premium";

export type HeadProps = {
  def: CharacterDef;
  uid: string;
  face: FaceParams;
  look: number; // -1..1
  blink: number; // 0..1
  hood: boolean;
  gazeX?: number;
  gazeY?: number;
};

const has = (def: CharacterDef, a: string): boolean => (def.accessories ?? []).includes(a as never);
const S = { stroke: LINE, strokeWidth: LINE_W, strokeLinejoin: "round", strokeLinecap: "round" } as const;

const mouthShape = (w: number, open: number, curve: number): { fill: string; line: string } => {
  const cy = -curve * 11;
  if (open < 0.06) {
    return { fill: "", line: `M ${-w} ${cy} Q 0 ${curve * 24 + 2} ${w} ${cy}` };
  }
  const depth = open * 44 + 6;
  const top = `M ${-w} ${cy} Q 0 ${curve * 10 - 4} ${w} ${cy}`;
  const bottom = `Q ${w * 0.7} ${depth + curve * 8} 0 ${depth + curve * 8} Q ${-w * 0.7} ${depth + curve * 8} ${-w} ${cy} Z`;
  return { fill: `${top} ${bottom}`, line: "" };
};

/** Голова: лицо, волосы, головные уборы. Начало координат — центр головы. */
export const Head: React.FC<HeadProps> = ({ def, uid, face, look, blink, hood, gazeX = 0, gazeY = 0 }) => {
  const pm = usePremium();
  const skin = def.skin ?? "#f2c9a0";
  const hair = def.hair ?? "#4a3020";
  const style = def.hairStyle ?? "short";
  const hoodColor = def.top ?? "#3a3a52";
  const al = Math.abs(look);
  const fx = look * 28;
  const eyeSep = 30 * (1 - 0.1 * al);
  const eyeOpen = Math.max(0.04, face.eye * (1 - blink));
  const eyeColor = def.eyeColor ?? "#2b2b33";
  const browColor = style === "bald" || style === "bun" ? "#5a5560" : hair;
  const m = mouthShape(face.mouthW / 2, face.mouthO, face.mouthC);
  const mx = fx * 0.95;
  const my = 46;
  const hooded = hood && has(def, "hood");

  const eye = (side: -1 | 1) => {
    const far = side * look < 0; // дальний от зрителя глаз при повороте
    const sx = 1 - (far ? 0.22 * al : 0);
    const cx = fx + side * eyeSep * (far ? 1 - 0.15 * al : 1);
    const gx = look * 6 + gazeX;
    if (face.arc > 0.5) {
      // закрытые/смеющиеся глаза — дуги
      return (
        <path
         
          d={`M ${cx - 17 * sx} 2 Q ${cx} ${face.eye < 0.2 ? 14 : -14} ${cx + 17 * sx} 2`}
          fill="none"
          {...S}
        />
      );
    }
    return (
      <g transform={`translate(${cx} -2) scale(${sx} ${eyeOpen})`}>
        <ellipse cx={0} cy={0} rx={19} ry={25} fill="#fff" {...S} strokeWidth={LINE_W / Math.max(0.5, Math.min(eyeOpen, 1)) > 9 ? 9 : LINE_W} />
        {pm ? (
          <g>
            <clipPath id={`ec-${uid}-${side}`}>
              <ellipse cx={0} cy={0} rx={18} ry={24} />
            </clipPath>
            <g clipPath={`url(#ec-${uid}-${side})`}>
              <ellipse cx={0} cy={-14} rx={20} ry={14} fill="#2a1f3d" opacity={0.2} />
              <circle cx={gx} cy={3 + gazeY} r={13 * Math.max(0.7, face.pupil)} fill={eyeColor} />
              <circle cx={gx} cy={3 + gazeY} r={13 * Math.max(0.7, face.pupil)} fill="none" stroke="#000" strokeOpacity={0.45} strokeWidth={2.4} />
              <ellipse cx={gx} cy={9 + gazeY} rx={8} ry={5} fill="#fff" opacity={0.2} />
              <circle cx={gx} cy={3 + gazeY} r={5.2 * face.pupil} fill="#0a0812" />
              <circle cx={gx - 4.5} cy={-3 + gazeY} r={4.4} fill="#fff" />
              <circle cx={gx + 5} cy={8 + gazeY} r={2} fill="#fff" opacity={0.85} />
            </g>
            <path d="M -18 -8 Q 0 -30 18 -8" fill="none" stroke={LINE} strokeWidth={7} strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <circle cx={gx} cy={3 + gazeY} r={10.5 * face.pupil} fill={eyeColor} />
            <circle cx={gx - 3.5} cy={-2 + gazeY} r={3.4} fill="#fff" />
          </g>
        )}
      </g>
    );
  };

  const brow = (side: -1 | 1) => {
    const far = side * look < 0;
    const cx = fx + side * eyeSep * (far ? 1 - 0.15 * al : 1);
    const ang = side * -face.browA; // внутренний край ниже при browA>0
    const y = -42 + face.browY;
    return (
      <g transform={`translate(${cx} ${y}) rotate(${ang})`}>
        <path d="M -20 0 Q 0 -7 20 0" fill="none" stroke={LINE} strokeWidth={13} strokeLinecap="round" />
        <path d="M -20 0 Q 0 -7 20 0" fill="none" stroke={browColor} strokeWidth={6.5} strokeLinecap="round" />
      </g>
    );
  };

  const hairBack = () => {
    switch (style) {
      case "long":
        return (
          <path d="M -94 -10 C -116 -130 116 -130 94 -10 L 104 150 Q 0 186 -104 150 Z" fill={hair} {...S} />
        );
      case "curly":
        return (
          <g fill={hair} {...S}>
            {[
              [-96, -26], [-104, 18], [-96, 62], [96, -26], [104, 18], [96, 62],
              [-72, -64], [-36, -88], [0, -94], [36, -88], [72, -64],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r={36} />
            ))}
          </g>
        );
      case "bun":
        return (
          <g fill={hair} {...S}>
            <circle cx={0} cy={-104} r={32} />
            <path d="M -88 -6 C -100 -104 100 -104 88 -6 Z" />
          </g>
        );
      case "short":
        return <path d="M -90 -8 C -104 -112 104 -112 90 -8 Z" fill={hair} {...S} />;
      case "spiky":
        return (
          <path
            d="M -90 -8 L -96 -70 L -62 -58 L -58 -112 L -28 -80 L 0 -122 L 28 -80 L 58 -112 L 62 -58 L 96 -70 L 90 -8 Z"
            fill={hair}
            {...S}
          />
        );
      default:
        return null;
    }
  };

  const hairFront = () => {
    switch (style) {
      case "bald":
        return (
          <g fill={hair} {...S}>
            <ellipse cx={-80} cy={-8} rx={13} ry={22} />
            <ellipse cx={80} cy={-8} rx={13} ry={22} />
          </g>
        );
      case "curly":
        return (
          <g fill={hair} {...S}>
            {[[-58, -62], [-22, -72], [20, -74], [58, -62], [-80, -34], [80, -34]].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r={27} />
            ))}
          </g>
        );
      case "bun":
        return (
          <path
            d="M -86 -12 C -84 -92 -10 -100 40 -84 C 70 -74 84 -50 86 -12 C 74 -48 40 -56 8 -52 C -30 -50 -64 -34 -86 -12 Z"
            fill={hair}
            {...S}
          />
        );
      case "short":
        return (
          <path
            d="M -88 -14 C -92 -96 92 -96 88 -14 C 80 -44 66 -58 52 -50 C 38 -64 20 -44 4 -56 C -14 -66 -30 -42 -46 -52 C -62 -52 -78 -40 -88 -14 Z"
            fill={hair}
            {...S}
          />
        );
      case "long":
        return (
          <path
            d="M -90 -12 C -94 -100 94 -100 90 -12 C 70 -40 50 -62 26 -66 C 6 -48 -30 -50 -58 -38 C -72 -32 -84 -24 -90 -12 Z"
            fill={hair}
            {...S}
          />
        );
      case "spiky":
        return (
          <path
            d="M -88 -14 L -82 -58 L -50 -44 L -22 -70 L 10 -48 L 40 -68 L 64 -44 L 88 -58 L 88 -14 L 70 -34 L 40 -30 L 10 -40 L -26 -30 L -56 -34 Z"
            fill={hair}
            {...S}
          />
        );
      default:
        return null;
    }
  };

  const hat = () => {
    if (has(def, "kepi")) {
      return (
        <g {...S}>
          <path d="M -80 -50 C -80 -102 80 -102 80 -50 Z" fill="#26335f" />
          <rect x={-86} y={-60} width={172} height={20} rx={8} fill="#1c2547" />
          <path d="M -70 -42 Q 0 -10 80 -42 L 80 -36 Q 0 0 -70 -34 Z" fill="#111827" />
          <circle cx={0} cy={-78} r={11} fill="#e8c24a" />
        </g>
      );
    }
    if (has(def, "beanie")) {
      return (
        <g {...S}>
          <path d="M -86 -36 C -86 -122 86 -122 86 -36 Z" fill="#d94b4b" />
          <rect x={-90} y={-52} width={180} height={26} rx={12} fill="#a93232" />
          <circle cx={0} cy={-116} r={15} fill="#f3eadb" />
        </g>
      );
    }
    if (has(def, "chef_hat")) {
      return (
        <g {...S} fill="#ffffff">
          <rect x={-66} y={-76} width={132} height={34} rx={10} />
          <circle cx={-46} cy={-100} r={34} />
          <circle cx={0} cy={-120} r={40} />
          <circle cx={46} cy={-100} r={34} />
          <rect x={-66} y={-76} width={132} height={34} rx={10} stroke="none" />
        </g>
      );
    }
    return null;
  };

  const mustache = has(def, "mustache") && (
    <path
      d={`M ${mx} 30 Q ${mx - 26} 20 ${mx - 50} 38 Q ${mx - 28} 48 ${mx} 38 Q ${mx + 28} 48 ${mx + 50} 38 Q ${mx + 26} 20 ${mx} 30 Z`}
      fill={def.hair ?? "#777"}
      {...S}
    />
  );
  const beard = has(def, "beard") && (
    <path
      d={`M -76 20 Q -70 100 0 104 Q 70 100 76 20 Q 50 54 0 52 Q -50 54 -76 20 Z`}
      fill={def.hair ?? "#777"}
      {...S}
    />
  );

  return (
    <g>
      {hooded && (
        <path d="M -100 40 C -130 -150 130 -150 100 40 L 70 110 L -70 110 Z" fill={hoodColor} {...S} />
      )}
      {!hooded && hairBack()}
      {/* уши */}
      <circle cx={-84 + al * 8} cy={6} r={16 * (look > 0 ? 1 - 0.6 * al : 1)} fill={skin} {...S} />
      <circle cx={84 - al * 8} cy={6} r={16 * (look < 0 ? 1 - 0.6 * al : 1)} fill={skin} {...S} />
      {has(def, "earrings") && (
        <>
          <circle cx={-86 + al * 8} cy={30} r={6} fill="#f4c542" stroke={LINE} strokeWidth={3} />
          <circle cx={86 - al * 8} cy={30} r={6} fill="#f4c542" stroke={LINE} strokeWidth={3} />
        </>
      )}
      {/* лицо */}
      <path
        d="M -84 -6 C -84 -84 84 -84 84 -6 C 84 50 52 80 0 80 C -52 80 -84 50 -84 -6 Z"
        fill={skin}
        {...S}
      />
      {face.blush > 0.05 && (
        <>
          <ellipse cx={fx - 52} cy={32} rx={17} ry={10} fill="#ff7b8a" opacity={0.55 * face.blush} />
          <ellipse cx={fx + 52} cy={32} rx={17} ry={10} fill="#ff7b8a" opacity={0.55 * face.blush} />
        </>
      )}
      {has(def, "freckles") && (
        <g fill="#b8724a">
          {[-1, 1].flatMap((s) =>
            [[34, 26], [48, 34], [58, 24], [44, 20]].map(([x, y], i) => (
              <circle key={`${s}${i}`} cx={fx + s * x} cy={y} r={2.8} />
            )),
          )}
        </g>
      )}
      {eye(-1)}
      {eye(1)}
      {brow(-1)}
      {brow(1)}
      <path d={`M ${fx * 1.15 - 6} 18 Q ${fx * 1.15 + 2} 28 ${fx * 1.15 + 9} 19`} fill="none" {...S} strokeWidth={4} />
      <g transform={`translate(${mx} ${my})`}>
        {m.fill ? (
          <>
            <clipPath id={`mc-${uid}`}>
              <path d={m.fill} />
            </clipPath>
            <path d={m.fill} fill="#6e1626" />
            <g clipPath={`url(#mc-${uid})`}>
              <ellipse cx={0} cy={face.mouthO * 44 + 4} rx={face.mouthW * 0.32} ry={12} fill="#ee6f7d" />
              {face.mouthC > 0.5 && <rect x={-face.mouthW / 2} y={-14} width={face.mouthW} height={11} fill="#fff" />}
            </g>
            <path d={m.fill} fill="none" {...S} />
          </>
        ) : (
          <path d={m.line} fill="none" {...S} />
        )}
      </g>
      {mustache}
      {beard}
      {has(def, "glasses") && (
        <g fill="rgba(180,220,255,0.18)" {...S} strokeWidth={5}>
          <circle cx={fx - eyeSep} cy={-2} r={31} />
          <circle cx={fx + eyeSep} cy={-2} r={31} />
          <path d={`M ${fx - eyeSep + 30} -4 Q ${fx} -14 ${fx + eyeSep - 30} -4`} fill="none" />
        </g>
      )}
      {face.sweat > 0.1 && (
        <path
          d="M 64 -62 Q 78 -34 64 -24 Q 50 -34 64 -62 Z"
          fill="#7fd0ff"
          stroke={LINE}
          strokeWidth={4}
          opacity={Math.min(1, face.sweat)}
        />
      )}
      {!hooded && hairFront()}
      {pm && !hooded && style !== "bald" && (
        <g style={{ pointerEvents: "none" }}>
          <path d="M -74 -66 Q -40 -108 18 -104" fill="none" stroke="#fff1d0" strokeOpacity={0.42} strokeWidth={9} strokeLinecap="round" />
          <path d="M -52 -58 Q -26 -84 6 -86" fill="none" stroke="#fff1d0" strokeOpacity={0.25} strokeWidth={5} strokeLinecap="round" />
          <path d="M 60 -80 Q 84 -50 86 -8" fill="none" stroke="#000" strokeOpacity={0.14} strokeWidth={12} strokeLinecap="round" />
          <path d="M 70 20 Q 86 70 52 108" fill="none" stroke="#2a1030" strokeOpacity={0.12} strokeWidth={16} strokeLinecap="round" />
        </g>
      )}
      {hooded && (
        <g>
          <path
            d="M -92 20 C -118 -140 118 -140 92 20 C 90 -30 60 -70 0 -70 C -60 -70 -90 -30 -92 20 Z"
            fill={hoodColor}
            {...S}
          />
          <path d="M -80 -20 C -60 -58 60 -58 80 -20 C 50 -44 -50 -44 -80 -20 Z" fill="rgba(0,0,0,0.35)" />
        </g>
      )}
      {hat()}
      <defs />
      <title>{def.name}</title>
    </g>
  );
};
