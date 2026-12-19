import React from "react";
import type { BgProps } from "./shared";
import { O, W, Planks } from "./shared";
import { hash } from "../engine/anim";

const has = (fx: string[], n: string) => fx.includes(n);

const Screen: React.FC<{ x: number; y: number; w: number; h: number; time: number; seed: number; on: boolean; skew?: number }> = ({ x, y, w, h, time, seed, on, skew = 0 }) => (
  <g transform={`translate(${x} ${y}) skewY(${skew})`}>
    <rect x={-10} y={-10} width={w + 20} height={h + 20} rx={14} fill="#10101a" {...O} strokeWidth={6} />
    <rect x={0} y={0} width={w} height={h} rx={6} fill={on ? "#1a2a5a" : "#0b0d18"} />
    {on && (
      <g>
        {Array.from({ length: 9 }, (_, i) => {
          const px = ((hash(i + seed) * w + time * (40 + hash(i * 3 + seed) * 90)) % w);
          const py = hash(i * 7 + seed) * h;
          const c = ["#ff4d6d", "#ffd34a", "#4dd2ff", "#7dff9a", "#c77dff"][i % 5];
          return <rect key={i} x={px} y={py} width={34 + hash(i) * 46} height={10 + hash(i + 5) * 20} rx={5} fill={c} opacity={0.9} />;
        })}
        <path d={`M 0 ${h * 0.75} L ${w} ${h * 0.75}`} stroke="#ffffff" strokeOpacity={0.25} strokeWidth={4} />
        <circle cx={w / 2 + Math.sin(time * 3 + seed) * w * 0.25} cy={h / 2 + Math.cos(time * 2.3 + seed) * h * 0.2} r={16} fill="none" stroke="#fff" strokeWidth={4} />
      </g>
    )}
    <rect x={w / 2 - 18} y={h + 10} width={36} height={60} fill="#1b1b28" {...O} strokeWidth={4} />
  </g>
);

/** Тайная комната-«геймерская» Одетт. Флаги: screens (мониторы включены, неон), day (дневная версия, мониторы выключены). */
export const GamerRoomBack: React.FC<BgProps> = ({ time, fx }) => {
  const on = has(fx, "screens");
  const rgb = (i: number) => `hsl(${(time * 120 + i * 40) % 360} 90% 60%)`;
  return (
    <g>
      <rect x={0} y={0} width={W} height={1130} fill={on ? "#1b1236" : "#33284a"} />
      {Array.from({ length: 11 }, (_, i) => (
        <rect key={i} x={i * 100} y={0} width={50} height={1130} fill="rgba(255,255,255,0.04)" />
      ))}
      <rect x={0} y={1040} width={W} height={90} fill={on ? "#150d2b" : "#2a2040"} />
      <Planks y0={1130} base={on ? "#2b1d3a" : "#4a3a52"} line={on ? "#170f26" : "#2f2438"} />
      {/* ковёр с кружевной салфеткой (бабушкин уют) */}
      <ellipse cx={540} cy={1560} rx={430} ry={120} fill="#7a3a5a" {...O} strokeWidth={5} />
      <ellipse cx={540} cy={1560} rx={330} ry={84} fill="none" stroke="#f2d7e2" strokeWidth={6} strokeDasharray="14 12" />
      {/* вязаные салфетки и открытка на стене */}
      <g>
        <rect x={90} y={230} width={170} height={210} fill="#f3e3b0" {...O} />
        <circle cx={175} cy={310} r={40} fill="#d97aa0" {...O} strokeWidth={4} />
        <path d="M 120 400 Q 175 350 230 400" fill="none" stroke="#7a3a5a" strokeWidth={6} />
        <rect x={800} y={200} width={190} height={130} fill={on ? "#ff6b9a" : "#c9a0b8"} {...O} />
        <text x={895} y={278} textAnchor="middle" fontFamily="'DejaVu Sans', sans-serif" fontWeight={900} fontSize={34} fill="#10101a">#1 FR</text>
      </g>
      {/* стол */}
      <rect x={60} y={880} width={960} height={40} rx={14} fill="#6d4429" {...O} strokeWidth={6} />
      <rect x={110} y={920} width={34} height={230} fill="#4a2e1c" {...O} />
      <rect x={936} y={920} width={34} height={230} fill="#4a2e1c" {...O} />
      {/* мониторы */}
      <Screen x={90} y={560} w={270} h={200} time={time} seed={3} on={on} skew={6} />
      <Screen x={400} y={500} w={280} h={230} time={time} seed={11} on={on} />
      <Screen x={730} y={560} w={270} h={200} time={time} seed={19} on={on} skew={-6} />
      {/* RGB-клавиатура */}
      <rect x={300} y={846} width={480} height={34} rx={8} fill="#161625" {...O} strokeWidth={4} />
      {Array.from({ length: 16 }, (_, i) => (
        <rect key={i} x={312 + i * 29} y={854} width={22} height={18} rx={4} fill={on ? rgb(i) : "#3a3a50"} />
      ))}
      {/* чашка липового чая на салфетке */}
      <ellipse cx={170} cy={874} rx={60} ry={12} fill="#f3e3b0" {...O} strokeWidth={4} />
      <rect x={140} y={820} width={56} height={54} rx={10} fill="#f2ede0" {...O} strokeWidth={4} />
      <path d="M 196 836 Q 226 840 196 862" fill="none" stroke="#10101a" strokeWidth={5} />
      <path d={`M 160 806 Q ${156 + Math.sin(time * 2) * 8} 780 168 756 M 176 806 Q ${182 + Math.sin(time * 2.3) * 8} 776 174 752`} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={5} strokeLinecap="round" />
      {/* неоновая подсветка */}
      {on && (
        <g style={{ mixBlendMode: "screen" }}>
          <rect x={0} y={0} width={W} height={1130} fill="#5a3aff" opacity={0.14} />
          <ellipse cx={540} cy={760} rx={620} ry={520} fill="#6a5cff" opacity={0.18} />
        </g>
      )}
    </g>
  );
};
