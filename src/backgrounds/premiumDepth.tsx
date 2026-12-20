import React from "react";
import type { BackgroundName } from "../types";
import { hash } from "../engine/anim";

const W = 1080;
const H = 1920;

type Kind = "room" | "exterior" | "none";
type Cfg = {
  kind: Kind;
  /** Линия пола (где кончается стена). */
  floorY?: number;
  /** Тип пола: planks — рисуем линии перспективы; tile — рисунок уже в перспективе. */
  floor?: "planks" | "tile";
  /** Окно-источник света (центр), если есть. */
  window?: { x: number; y: number };
  /** Принудительно холодный (лунный) свет. */
  cold?: boolean;
};

const CFG: Partial<Record<BackgroundName, Cfg>> = {
  living_room: { kind: "room", floorY: 1130, floor: "planks", window: { x: 830, y: 425 } },
  bedroom_night: { kind: "room", floorY: 1130, floor: "planks", window: { x: 830, y: 420 }, cold: true },
  bedroom_wide: { kind: "room", floorY: 1130, floor: "planks", window: { x: 830, y: 420 }, cold: true },
  salon_odette: { kind: "room", floorY: 1130, floor: "tile", window: { x: 540, y: 430 } },
  palier_deco: { kind: "room", floorY: 1180, floor: "tile" },
  hall_boites: { kind: "room", floorY: 1150, floor: "tile", window: { x: 800, y: 600 } },
  boulangerie_jour: { kind: "room", floorY: 1120, floor: "tile", window: { x: 790, y: 420 } },
  gamer_room: { kind: "room", floorY: 1130, floor: "planks" },
  hallway: { kind: "room", floorY: 1120, floor: "tile" },
  bakery_inside: { kind: "room", floorY: 1120, floor: "tile", window: { x: 300, y: 420 } },
  stairwell: { kind: "room" },
  elevator_cab: { kind: "room" },
  street_night: { kind: "exterior", floorY: 1100, cold: true },
  building_night: { kind: "exterior", floorY: 1500, cold: true },
  bakery_outside: { kind: "exterior", floorY: 1100, cold: true },
};

const Defs: React.FC = () => (
  <defs>
    <linearGradient id="pd-ceil" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#05030f" stopOpacity="0.55" />
      <stop offset="1" stopColor="#05030f" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="pd-sideL" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#05030f" stopOpacity="0.5" />
      <stop offset="1" stopColor="#05030f" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="pd-sideR" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0" stopColor="#05030f" stopOpacity="0.5" />
      <stop offset="1" stopColor="#05030f" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="pd-base" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#05030f" stopOpacity="0" />
      <stop offset="1" stopColor="#05030f" stopOpacity="0.34" />
    </linearGradient>
    <linearGradient id="pd-gloss" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
      <stop offset="1" stopColor="#fff" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="pd-haze" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#7d86c8" stopOpacity="0" />
      <stop offset="1" stopColor="#7d86c8" stopOpacity="0.28" />
    </linearGradient>
    <radialGradient id="pd-warm" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#ffe2a8" stopOpacity="0.55" />
      <stop offset="1" stopColor="#ffe2a8" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="pd-cold" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#9db8ff" stopOpacity="0.5" />
      <stop offset="1" stopColor="#9db8ff" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="pd-patchW" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#ffe2a8" stopOpacity="0.34" />
      <stop offset="1" stopColor="#ffe2a8" stopOpacity="0.05" />
    </linearGradient>
    <linearGradient id="pd-patchC" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#9db8ff" stopOpacity="0.3" />
      <stop offset="1" stopColor="#9db8ff" stopOpacity="0.04" />
    </linearGradient>
  </defs>
);

/** Слой глубины ПОВЕРХ фона, позади персонажей (только premium). */
export const DepthBack: React.FC<{ bg: BackgroundName; time: number; fx: string[] }> = ({ bg, time, fx }) => {
  const c = CFG[bg];
  if (!c || c.kind === "none") return null;
  const day = fx.includes("day");
  const cold = c.cold || (!day && !fx.includes("glow_warm"));
  const fy = c.floorY ?? 1130;

  if (c.kind === "exterior") {
    return (
      <g style={{ pointerEvents: "none" }}>
        <Defs />
        {/* воздушная дымка у горизонта: дальше — светлее и холоднее */}
        <rect x={0} y={fy - 420} width={W} height={520} fill="url(#pd-haze)" />
        <rect x={0} y={0} width={W} height={380} fill="url(#pd-ceil)" />
        {/* влажная мостовая: блик на земле */}
        <rect x={0} y={fy} width={W} height={260} fill="url(#pd-gloss)" opacity={0.7} />
      </g>
    );
  }

  const vx = 540;
  const vy = fy - 540;
  const lines: React.ReactNode[] = [];
  if (c.floor === "planks") {
    for (let k = -9; k <= 9; k++) {
      const bx = 540 + k * 210;
      const tx = vx + ((bx - vx) * (fy - vy)) / (H - vy);
      lines.push(<line key={`l${k}`} x1={tx} y1={fy} x2={bx} y2={H} stroke="rgba(30,12,8,0.10)" strokeWidth={2.5} />);
    }
    for (let i = 1; i <= 6; i++) {
      const y = fy + (H - fy) * Math.pow(i / 7, 1.6);
      lines.push(<line key={`h${i}`} x1={0} y1={y} x2={W} y2={y} stroke="rgba(30,12,8,0.08)" strokeWidth={2} />);
    }
  }

  const win = c.window;
  const patchId = cold ? "pd-patchC" : "pd-patchW";
  const glowId = cold ? "pd-cold" : "pd-warm";
  // световое пятно от окна на полу — параллелограмм, уходящий по перспективе
  const px = win ? win.x : 540;
  const patch = win ? `M ${px - 170} ${fy + 10} L ${px + 150} ${fy + 10} L ${px + 330} ${fy + 520} L ${px - 420} ${fy + 520} Z` : "";

  return (
    <g style={{ pointerEvents: "none" }}>
      <Defs />
      {lines}
      {/* глянец пола у стены */}
      <rect x={0} y={fy} width={W} height={300} fill="url(#pd-gloss)" />
      {/* тень плинтуса */}
      <rect x={0} y={fy - 70} width={W} height={70} fill="url(#pd-base)" />
      {win && <path d={patch} fill={`url(#${patchId})`} style={{ mixBlendMode: "screen" }} />}
      {win && <ellipse cx={win.x} cy={win.y} rx={520} ry={620} fill={`url(#${glowId})`} style={{ mixBlendMode: "screen" }} />}
      {/* потолок и углы комнаты темнее — ощущение объёма помещения */}
      <rect x={0} y={0} width={W} height={340} fill="url(#pd-ceil)" />
      <rect x={0} y={0} width={190} height={fy} fill="url(#pd-sideL)" />
      <rect x={W - 190} y={0} width={190} height={fy} fill="url(#pd-sideR)" />
      {/* пылинки в луче света */}
      {win &&
        Array.from({ length: 14 }, (_, i) => {
          const x = win.x - 240 + hash(i + 2) * 480 + Math.sin(time * 0.35 + i * 1.7) * 26;
          const y = win.y - 100 + ((hash(i + 9) * 900 + time * (14 + hash(i) * 16)) % 900);
          return <circle key={i} cx={x} cy={y} r={2 + hash(i + 4) * 3} fill={cold ? "#cfe0ff" : "#fff1c8"} opacity={0.32} />;
        })}
    </g>
  );
};

/** Передний план ПОВЕРХ персонажей: тёмные силуэты по краям, смещаются быстрее фона (параллакс). */
export const DepthFront: React.FC<{ bg: BackgroundName; time: number; fx?: string[] }> = ({ bg, time, fx = [] }) => {
  const c = CFG[bg];
  if (!c || c.kind !== "room") return null;
  const sway = Math.sin(time * 0.7) * 3;
  const day = fx.includes("day");
  const c1 = day ? "#4f6b3a" : "#0b0716";
  const c2 = day ? "#648547" : "#120a20";
  const c3 = day ? "#3d5430" : "#070410";
  return (
    <g style={{ pointerEvents: "none" }} opacity={0.88}>
      {/* листья комнатного растения в левом нижнем углу, вне центра кадра */}
      <g transform={`translate(${sway} 0)`}>
        <path d="M -40 1920 C -20 1700 40 1600 120 1540 C 110 1640 90 1760 130 1920 Z" fill={c1} />
        <path d="M 30 1920 C 40 1780 110 1690 210 1660 C 170 1760 160 1840 190 1920 Z" fill={c2} />
        <path d="M -40 1920 C -60 1800 -40 1700 20 1620 C 40 1720 30 1820 60 1920 Z" fill={c3} />
      </g>
      {/* край дверного косяка / шторы справа */}
      <path d="M 1080 380 L 1030 380 C 1050 800 1040 1300 1060 1920 L 1080 1920 Z" fill={day ? "#8a6a4a" : "#0b0716"} opacity={day ? 0.5 : 0.75} />
    </g>
  );
};
