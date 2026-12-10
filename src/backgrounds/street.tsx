import React from "react";
import { Cobbles, Moon, O, Stars, W, type BgProps } from "./shared";
import { hash } from "../engine/anim";

const Building: React.FC<{ x: number; y: number; w: number; h: number; color: string; seed: number; time: number; roof: string }> = ({ x, y, w, h, color, seed, time, roof }) => {
  const cols = Math.max(2, Math.floor(w / 90));
  const rows = Math.max(2, Math.floor(h / 150));
  const cells: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const id = seed * 100 + r * 10 + c;
      const on = hash(id) > 0.55 && !(hash(id + 9) > 0.93 && Math.floor(time * 1.5) % 2 === 0);
      const wx = x + 24 + c * ((w - 48) / cols);
      const wy = y + 70 + r * ((h - 120) / rows);
      cells.push(
        <g key={id}>
          <rect x={wx} y={wy} width={46} height={78} fill={on ? "#ffd873" : "#19204a"} {...O} strokeWidth={4} />
          <path d={`M ${wx + 23} ${wy} L ${wx + 23} ${wy + 78}`} stroke="#1b1b24" strokeWidth={3} />
          <rect x={wx - 8} y={wy + 78} width={62} height={10} fill="#3a3f66" {...O} strokeWidth={3} />
        </g>,
      );
    }
  }
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={color} {...O} strokeWidth={6} />
      <path d={`M ${x - 12} ${y} L ${x + w / 2} ${y - 90} L ${x + w + 12} ${y} Z`} fill={roof} {...O} strokeWidth={6} />
      {cells}
    </g>
  );
};

const Lamp: React.FC<{ x: number; time: number; seed: number }> = ({ x, time, seed }) => {
  const f = 0.85 + 0.15 * Math.sin(time * 9 + seed) * hash(Math.floor(time * 5) + seed);
  return (
    <g>
      <ellipse cx={x} cy={1120} rx={150} ry={34} fill="#ffd873" opacity={0.22 * f} />
      <path d={`M ${x - 140} 440 L ${x + 140} 440 L ${x + 330} 1120 L ${x - 330} 1120 Z`} fill="#ffe9a3" opacity={0.06 * f} />
      <rect x={x - 10} y={500} width={20} height={620} fill="#2a2f3f" {...O} />
      <rect x={x - 26} y={1090} width={52} height={36} rx={8} fill="#2a2f3f" {...O} />
      <path d={`M ${x - 32} 500 L ${x + 32} 500 L ${x + 22} 440 L ${x - 22} 440 Z`} fill="#2a2f3f" {...O} />
      <circle cx={x} cy={474} r={17} fill="#fff1b8" opacity={f} stroke="#1b1b24" strokeWidth={3} />
    </g>
  );
};

export const StreetBack: React.FC<BgProps> = ({ time }) => (
  <g>
    <defs>
      <linearGradient id="st-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0b1038" />
        <stop offset="0.7" stopColor="#3a3a85" />
        <stop offset="1" stopColor="#7a5c9a" />
      </linearGradient>
    </defs>
    <rect x={0} y={0} width={W} height={1150} fill="url(#st-sky)" />
    <Stars time={time} x={0} y={0} w={1080} h={700} count={60} seed={11} />
    <Moon x={800} y={300} r={86} time={time} />
    <Building x={-40} y={520} w={300} h={640} color="#2b2a58" seed={1} time={time} roof="#3a3a6a" />
    <Building x={230} y={640} w={250} h={520} color="#3a2f5f" seed={2} time={time} roof="#4c3f78" />
    <Building x={560} y={560} w={280} h={600} color="#2f3563" seed={3} time={time} roof="#3f4a7c" />
    <Building x={820} y={700} w={290} h={460} color="#3a2f5f" seed={4} time={time} roof="#4c3f78" />
    <rect x={0} y={1110} width={W} height={60} fill="#4d4a6e" {...O} />
    <Cobbles y0={1170} y1={1930} base="#4b4f78" alt="#3c4066" />
    <Lamp x={190} time={time} seed={1} />
    <Lamp x={900} time={time} seed={2} />
  </g>
);
