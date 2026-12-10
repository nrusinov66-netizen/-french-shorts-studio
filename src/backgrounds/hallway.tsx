import React from "react";
import { Checker, O, W, type BgProps } from "./shared";
import { hash } from "../engine/anim";

const Door: React.FC<{ x: number; y: number; w: number; h: number; color: string; num: string; lit?: boolean }> = ({ x, y, w, h, color, num, lit }) => (
  <g>
    <rect x={x - 16} y={y - 16} width={w + 32} height={h + 16} fill="#e9dcc0" {...O} />
    <rect x={x} y={y} width={w} height={h} fill={color} {...O} strokeWidth={6} />
    <rect x={x + w * 0.14} y={y + h * 0.1} width={w * 0.72} height={h * 0.34} rx={6} fill="rgba(0,0,0,.14)" stroke="rgba(0,0,0,.4)" strokeWidth={4} />
    <rect x={x + w * 0.14} y={y + h * 0.54} width={w * 0.72} height={h * 0.34} rx={6} fill="rgba(0,0,0,.14)" stroke="rgba(0,0,0,.4)" strokeWidth={4} />
    <circle cx={x + w * 0.86} cy={y + h * 0.5} r={11} fill="#e0b13a" {...O} strokeWidth={4} />
    <circle cx={x + w / 2} cy={y + h * 0.06} r={7} fill="#222" {...O} strokeWidth={3} />
    <rect x={x + w / 2 - 22} y={y - 62} width={44} height={36} rx={6} fill="#e0b13a" {...O} strokeWidth={4} />
    <text x={x + w / 2} y={y - 34} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={700} fontSize={28} fill="#1b1b24">{num}</text>
    {lit && <rect x={x + 6} y={y + h - 8} width={w - 12} height={8} fill="#ffe08a" />}
  </g>
);

export const HallwayBack: React.FC<BgProps> = ({ time }) => {
  const flick = 0.82 + 0.18 * Math.sin(time * 23) * hash(Math.floor(time * 7)) + (hash(Math.floor(time * 3)) > 0.88 ? -0.4 : 0);
  return (
    <g>
      <rect x={0} y={0} width={W} height={1120} fill="#cdb68f" />
      {Array.from({ length: 9 }, (_, r) =>
        Array.from({ length: 8 }, (_, c) => (
          <path key={`${r}-${c}`} d={`M ${c * 150 + (r % 2) * 75} ${r * 120 + 40} l 40 40 l -40 40 l -40 -40 Z`} fill="rgba(120,80,60,.18)" />
        )),
      )}
      <rect x={0} y={760} width={W} height={380} fill="#8d5f45" {...O} strokeWidth={4} />
      <path d="M 0 800 L 1080 800" stroke="rgba(0,0,0,.35)" strokeWidth={4} />
      <Checker y0={1120} a="#e8e0cf" b="#3a4a5a" />
      <Door x={40} y={450} w={230} h={620} color="#4f7a6a" num="6" />
      <Door x={420} y={430} w={240} h={640} color="#a63d3d" num="7" lit />
      <Door x={820} y={450} w={230} h={620} color="#4f6a8a" num="8" />
      {/* лампа */}
      <path d="M 540 0 L 540 150" stroke="#1b1b24" strokeWidth={5} />
      <path d="M 470 230 Q 540 130 610 230 Z" fill="#e0b13a" {...O} />
      <ellipse cx={540} cy={240} rx={40} ry={14} fill="#fff2b3" opacity={Math.max(0.2, flick)} />
      <path d="M 450 250 L 300 1130 L 780 1130 L 630 250 Z" fill="#fff2b3" opacity={0.08 * Math.max(0, flick)} />
      {/* бра */}
      {[330, 750].map((x) => (
        <g key={x}>
          <path d={`M ${x - 22} 330 Q ${x} 270 ${x + 22} 330 Z`} fill="#e0b13a" {...O} strokeWidth={4} />
          <circle cx={x} cy={344} r={12} fill="#ffe9a3" opacity={Math.max(0.3, flick)} />
        </g>
      ))}
    </g>
  );
};

export const HallwayFront: React.FC<BgProps> = () => (
  <g>
    <path d="M 330 1480 L 750 1480 L 790 1620 L 290 1620 Z" fill="#6b3d2b" {...O} />
    <text x={540} y={1566} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={700} fontSize={44} fill="#e9dcc0">BIENVENUE</text>
    <rect x={930} y={1380} width={160} height={300} rx={12} fill="#9a5b3a" {...O} />
    <path d="M 1010 1380 Q 960 1260 1000 1170 Q 1060 1250 1010 1380 M 1010 1380 Q 1070 1280 1040 1190" fill="#3f8f5a" {...O} />
  </g>
);

// W используется для общего импорта
export const _w = W;
