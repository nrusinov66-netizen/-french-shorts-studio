import React from "react";
import type { FxName } from "../types";
import { hash } from "./anim";

const W = 1080;
const H = 1920;

/** Экранные эффекты поверх сцены (не зависят от камеры). */
export const Fx: React.FC<{ fx: FxName[]; time: number }> = ({ fx, time }) => {
  const has = (n: FxName) => fx.includes(n);
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
      <defs>
        <radialGradient id="fx-vig" cx="50%" cy="48%" r="75%">
          <stop offset="0.55" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#05030f" stopOpacity={0.72} />
        </radialGradient>
        <radialGradient id="fx-warm" cx="50%" cy="60%" r="70%">
          <stop offset="0" stopColor="#ffb347" stopOpacity={0.28} />
          <stop offset="1" stopColor="#ff7a2f" stopOpacity={0} />
        </radialGradient>
      </defs>
      {has("glow_warm") && <rect width={W} height={H} fill="url(#fx-warm)" />}
      {has("fog") &&
        [0, 1, 2, 3].map((i) => {
          const x = ((time * (14 + i * 6) + i * 330) % (W + 700)) - 350;
          return <ellipse key={i} cx={x} cy={1180 + i * 70} rx={380} ry={60} fill="#cfd6ff" opacity={0.1} />;
        })}
      {has("rain") &&
        Array.from({ length: 70 }, (_, i) => {
          const sp = 1400 + hash(i) * 900;
          const y = ((time * sp + hash(i + 5) * H) % (H + 200)) - 100;
          const x = hash(i + 11) * (W + 200) - 100 - (y * 0.15);
          return <line key={i} x1={x} y1={y} x2={x - 14} y2={y + 56} stroke="#bcd4ff" strokeWidth={3} opacity={0.4} strokeLinecap="round" />;
        })}
      {(has("flour") || has("dust")) &&
        Array.from({ length: 36 }, (_, i) => {
          const x = (hash(i) * W + Math.sin(time * 0.7 + i) * 40 + time * 12 * (has("flour") ? 1 : 0.3)) % W;
          const y = ((hash(i + 7) * H + time * (has("flour") ? 46 : 14) * (0.5 + hash(i + 2))) % H);
          return <circle key={i} cx={x} cy={y} r={2 + hash(i + 3) * 4} fill={has("flour") ? "#fff8e7" : "#ffe9b0"} opacity={0.35 + 0.35 * hash(i + 9)} />;
        })}
      {has("fireflies") &&
        Array.from({ length: 14 }, (_, i) => {
          const x = hash(i) * W + Math.sin(time * 0.9 + i) * 50;
          const y = 900 + hash(i + 4) * 500 + Math.cos(time * 0.7 + i * 2) * 40;
          return <circle key={i} cx={x} cy={y} r={5} fill="#f3ff8a" opacity={0.4 + 0.6 * Math.abs(Math.sin(time * 2 + i))} />;
        })}
      {has("speedlines") &&
        Array.from({ length: 22 }, (_, i) => {
          const a = hash(i) * Math.PI * 2 + time * 0.2;
          const r1 = 520 + hash(i + 3) * 100 + ((time * 900 + i * 80) % 300);
          const r2 = r1 + 160 + hash(i + 1) * 160;
          return <line key={i} x1={540 + Math.cos(a) * r1} y1={960 + Math.sin(a) * r1 * 1.4} x2={540 + Math.cos(a) * r2} y2={960 + Math.sin(a) * r2 * 1.4} stroke="#fff" strokeWidth={5} opacity={0.5} strokeLinecap="round" />;
        })}
      {has("sirens") && (
        <g>
          <rect width={W} height={H} fill="#ff1f3d" opacity={Math.max(0, Math.sin(time * 9)) * 0.28} />
          <rect width={W} height={H} fill="#2f6bff" opacity={Math.max(0, -Math.sin(time * 9)) * 0.3} />
        </g>
      )}
      {has("flicker") && <rect width={W} height={H} fill="#000" opacity={hash(Math.floor(time * 14)) > 0.8 ? 0.32 : 0.04} />}
      {has("peephole") && (
        <g>
          <path d={`M 0 0 H ${W} V ${H} H 0 Z M 540 900 m -430 0 a 430 430 0 1 0 860 0 a 430 430 0 1 0 -860 0 Z`} fillRule="evenodd" fill="#04030a" />
          <circle cx={540} cy={900} r={430} fill="none" stroke="#d8c27a" strokeWidth={14} />
          <circle cx={540} cy={900} r={436} fill="none" stroke="#1b1b24" strokeWidth={6} />
          <ellipse cx={540} cy={900} rx={430} ry={430} fill="url(#fx-vig)" opacity={0.9} />
          <ellipse cx={400} cy={700} rx={120} ry={60} fill="#fff" opacity={0.07} transform="rotate(-35 400 700)" />
        </g>
      )}
      {has("slats") && (
        <g>
          {Array.from({ length: 17 }, (_, i) => {
            const y = 120 + i * 108;
            return <path key={i} d={`M 0 ${y} L ${W} ${y - 22} L ${W} ${y + 22} L 0 ${y + 44} Z`} fill="#6b4630" stroke="#1b1b24" strokeWidth={5} />;
          })}
          <rect x={0} y={0} width={64} height={H} fill="#3a2518" />
          <rect x={W - 64} y={0} width={64} height={H} fill="#3a2518" />
          <rect width={W} height={H} fill="#000" opacity={0.18} />
        </g>
      )}
      {has("vignette") && <rect width={W} height={H} fill="url(#fx-vig)" />}
    </svg>
  );
};
