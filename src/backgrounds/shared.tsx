import React from "react";
import { hash } from "../engine/anim";
import { LINE } from "../characters/poses";

export const O = { stroke: LINE, strokeWidth: 5, strokeLinejoin: "round", strokeLinecap: "round" } as const;
export const W = 1080;
export const H = 1920;

export type BgProps = {
  time: number;
  fx: string[];
  /** Секунды звонка (с начала HUD-отсчёта) — чтобы таймер на телефоне не обнулялся между сценами. */
  clock?: number;
  /** Оставшиеся секунды HUD-отсчёта (null — отсчёт ещё не запущен). */
  eta?: number | null;
};

/** Мерцающие звёзды в прямоугольнике. */
export const Stars: React.FC<{ time: number; x: number; y: number; w: number; h: number; count: number; seed?: number }> = ({
  time, x, y, w, h, count, seed = 1,
}) => (
  <g>
    {Array.from({ length: count }, (_, i) => {
      const cx = x + hash(i * 3 + seed) * w;
      const cy = y + hash(i * 7 + seed + 1) * h;
      const r = 1.6 + hash(i + seed) * 3.2;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * (0.8 + hash(i) * 1.8) + i));
      return <circle key={i} cx={cx} cy={cy} r={r} fill="#fff6c8" opacity={tw} />;
    })}
  </g>
);

/** Брусчатка: ряды камней. */
export const Cobbles: React.FC<{ y0: number; y1: number; base: string; alt: string }> = ({ y0, y1, base, alt }) => {
  const rows: React.ReactNode[] = [];
  let y = y0;
  let r = 0;
  while (y < y1) {
    const h = 34 + (y - y0) * 0.1;
    const w = 70 + (y - y0) * 0.16;
    for (let x = -((r % 2) * w * 0.5) - 20; x < W + 40; x += w) {
      const c = hash(r * 31 + x) > 0.5 ? base : alt;
      rows.push(<rect key={`${r}-${x}`} x={x} y={y} width={w - 5} height={h - 4} rx={9} fill={c} stroke="rgba(10,10,25,.55)" strokeWidth={3} />);
    }
    y += h;
    r++;
  }
  return <g>{rows}</g>;
};

export const Window: React.FC<{ x: number; y: number; w: number; h: number; lit: boolean; glow?: string }> = ({ x, y, w, h, lit, glow = "#ffd873" }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={lit ? glow : "#1a2145"} {...O} strokeWidth={4} />
    <path d={`M ${x + w / 2} ${y} L ${x + w / 2} ${y + h} M ${x} ${y + h / 2} L ${x + w} ${y + h / 2}`} {...O} strokeWidth={3} />
  </g>
);

export const Moon: React.FC<{ x: number; y: number; r: number; time: number }> = ({ x, y, r, time }) => {
  const pulse = 1 + Math.sin(time * 1.2) * 0.03;
  return (
    <g>
      <circle cx={x} cy={y} r={r * 1.9 * pulse} fill="#fff2b3" opacity={0.1} />
      <circle cx={x} cy={y} r={r * 1.45 * pulse} fill="#fff2b3" opacity={0.16} />
      <circle cx={x} cy={y} r={r} fill="#fff6cf" {...O} />
      <circle cx={x - r * 0.3} cy={y - r * 0.2} r={r * 0.2} fill="#e8dc9d" />
      <circle cx={x + r * 0.35} cy={y + r * 0.3} r={r * 0.14} fill="#e8dc9d" />
      <circle cx={x + r * 0.15} cy={y - r * 0.5} r={r * 0.1} fill="#e8dc9d" />
    </g>
  );
};

/** Деревянный пол с досками. */
export const Planks: React.FC<{ y0: number; base: string; line: string }> = ({ y0, base, line }) => (
  <g>
    <rect x={0} y={y0} width={W} height={H - y0} fill={base} />
    {Array.from({ length: 9 }, (_, i) => {
      const y = y0 + 20 + i * i * 6 + i * 36;
      return <path key={i} d={`M 0 ${y} L ${W} ${y}`} stroke={line} strokeWidth={4} />;
    })}
    {Array.from({ length: 12 }, (_, i) => (
      <path key={i} d={`M ${i * 100 + (i % 2) * 40} ${y0} L ${i * 130 - 200} ${H}`} stroke={line} strokeWidth={3} opacity={0.6} />
    ))}
    <path d={`M 0 ${y0} L ${W} ${y0}`} {...O} />
  </g>
);

export const Checker: React.FC<{ y0: number; a: string; b: string }> = ({ y0, a, b }) => {
  const cells: React.ReactNode[] = [];
  const rows = 8;
  for (let r = 0; r < rows; r++) {
    const ya = y0 + (H - y0) * Math.pow(r / rows, 1.5);
    const yb = y0 + (H - y0) * Math.pow((r + 1) / rows, 1.5);
    const n = 8;
    for (let c = 0; c < n; c++) {
      const fa = (c - n / 2) * (1 + r * 0.55) * 60 + W / 2;
      const fb = (c + 1 - n / 2) * (1 + r * 0.55) * 60 + W / 2;
      const na = (c - n / 2) * (1 + (r + 1) * 0.55) * 60 + W / 2;
      const nb = (c + 1 - n / 2) * (1 + (r + 1) * 0.55) * 60 + W / 2;
      cells.push(
        <path key={`${r}-${c}`} d={`M ${fa} ${ya} L ${fb} ${ya} L ${nb} ${yb} L ${na} ${yb} Z`} fill={(r + c) % 2 ? a : b} stroke="rgba(0,0,0,.25)" strokeWidth={2} />,
      );
    }
  }
  return <g><rect x={0} y={y0} width={W} height={H - y0} fill={a} />{cells}<path d={`M 0 ${y0} L ${W} ${y0}`} {...O} /></g>;
};
