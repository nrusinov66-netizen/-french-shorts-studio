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
  const B = has(fx, "viewB"), C = has(fx, "viewC"), D = has(fx, "viewD");
  const A = !B && !C && !D;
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
      {A && (<g>
        <rect x={90} y={230} width={170} height={210} fill="#f3e3b0" {...O} />
        <circle cx={175} cy={310} r={40} fill="#d97aa0" {...O} strokeWidth={4} />
        <path d="M 120 400 Q 175 350 230 400" fill="none" stroke="#7a3a5a" strokeWidth={6} />
        <rect x={800} y={200} width={190} height={130} fill={on ? "#ff6b9a" : "#c9a0b8"} {...O} />
        <text x={895} y={278} textAnchor="middle" fontFamily="'DejaVu Sans', sans-serif" fontWeight={900} fontSize={34} fill="#10101a">#1 FR</text>
      </g>)}
      {B && (
        <g>
          {/* окно с деревянными ставнями, закрываемыми на ночь */}
          <rect x={120} y={190} width={520} height={760} fill={on ? "#223a6a" : "#101836"} {...O} strokeWidth={9} />
          <rect x={120} y={190} width={260} height={760} fill="#7a4a2a" {...O} strokeWidth={7} />
          {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M 128 ${210 + i * 52} L 372 ${230 + i * 52}`} stroke="#3b2318" strokeWidth={9} />)}
          <rect x={380} y={190} width={260} height={760} fill="none" />
          <circle cx={520} cy={340} r={46} fill="#fff6c8" opacity={0.85} />
          <path d="M 90 150 Q 160 520 100 980 L 220 980 Q 190 520 260 150 Z" fill="#f2c0d2" stroke="#10101a" strokeWidth={4} opacity={0.95} />
          {/* торшер и книжный шкаф с кубками */}
          <path d="M 790 980 L 790 520" stroke="#10101a" strokeWidth={10} /><path d="M 730 520 L 850 520 L 820 440 L 760 440 Z" fill="#f6e7a8" {...O} strokeWidth={5} />
          <rect x={880} y={250} width={170} height={730} fill="#6d4429" {...O} strokeWidth={6} />
          {[0, 1, 2, 3].map((r) => <rect key={r} x={890} y={360 + r * 150} width={150} height={10} fill="#3b2318" />)}
          {[0, 1, 2].map((r) => <path key={r} d={`M 920 ${352 + r * 150} l 20 -60 h 40 l 20 60 z`} fill="#e8c860" stroke="#3b2318" strokeWidth={4} />)}
        </g>
      )}
      {C && (
        <g>
          {/* стена трофеев и постер турнира, дверь с кардиганом */}
          <rect x={60} y={240} width={480} height={330} fill={on ? "#3a2a6a" : "#2a2148"} {...O} strokeWidth={7} />
          <text x={300} y={340} textAnchor="middle" fontFamily="'DejaVu Sans', sans-serif" fontWeight={900} fontSize={64} fill="#ffd34a">TOURNOI</text>
          <text x={300} y={420} textAnchor="middle" fontFamily="'DejaVu Sans', sans-serif" fontWeight={900} fontSize={44} fill="#ff6b9a">FINALE MONDIALE</text>
          <circle cx={300} cy={490} r={30} fill="#ffd34a" {...O} strokeWidth={4} />
          <rect x={60} y={640} width={480} height={14} fill="#6d4429" {...O} strokeWidth={4} />
          {[0, 1, 2, 3].map((k) => (
            <g key={k}><path d={`M ${100 + k * 110} 640 l 14 -64 h 52 l 14 64 z`} fill="#e8c860" stroke="#3b2318" strokeWidth={4} /><rect x={118 + k * 110} y={560} width={34} height={20} fill="#e8c860" stroke="#3b2318" strokeWidth={3} /></g>
          ))}
          <rect x={640} y={190} width={340} height={940} fill="#6b3a2a" {...O} strokeWidth={8} />
          <rect x={680} y={240} width={260} height={360} fill="#7e4a36" stroke="#3b2318" strokeWidth={4} />
          <rect x={680} y={640} width={260} height={440} fill="#7e4a36" stroke="#3b2318" strokeWidth={4} />
          <path d="M 800 250 L 800 290 M 760 290 L 840 290" stroke="#e8c860" strokeWidth={8} />
          <path d="M 770 300 L 830 300 L 880 560 L 720 560 Z" fill="#9a4a86" {...O} strokeWidth={4} />
          <circle cx={920} cy={880} r={13} fill="#e8c860" {...O} strokeWidth={3} />
        </g>
      )}
      {D && (
        <g>
          {/* гигантский изогнутый монитор с чатом */}
          <path d="M 40 300 Q 540 220 1040 300 L 1040 820 Q 540 760 40 820 Z" fill="#10101a" {...O} strokeWidth={9} />
          <path d="M 70 328 Q 540 252 1010 328 L 1010 792 Q 540 734 70 792 Z" fill={on ? "#1a2a5a" : "#0b0d18"} />
          {on && Array.from({ length: 7 }, (_, i) => {
            const y = 380 + i * 58 - ((time * 40) % 58);
            const wv = 220 + ((i * 97) % 300);
            return <g key={i} opacity={y < 360 ? 0.3 : 1}><circle cx={110} cy={y} r={16} fill={["#ff4d6d", "#4dd2ff", "#7dff9a", "#c77dff"][i % 4]} /><rect x={140} y={y - 12} width={wv} height={24} rx={12} fill="#e8ecff" opacity={0.85} /></g>;
          })}
          <rect x={470} y={812} width={140} height={90} fill="#1b1b28" {...O} strokeWidth={5} />
          <rect x={380} y={900} width={320} height={26} rx={12} fill="#161625" {...O} strokeWidth={4} />
          {/* гарнитура на подставке */}
          <path d="M 880 900 q 0 -120 70 -120 q 70 0 70 120" fill="none" stroke="#e8e8f0" strokeWidth={16} strokeLinecap="round" />
          <rect x={860} y={880} width={36} height={60} rx={12} fill="#ff6b9a" {...O} strokeWidth={4} /><rect x={1004} y={880} width={36} height={60} rx={12} fill="#ff6b9a" {...O} strokeWidth={4} />
        </g>
      )}
      {A && (<g>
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
      </g>)}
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
