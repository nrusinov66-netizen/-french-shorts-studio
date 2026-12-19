import React, { createContext, useContext } from "react";
import { hash } from "./anim";

/** Режим визуального стиля. `premium` включается через story.meta.style; по умолчанию стиль прежний (classic). */
export const StyleContext = createContext<{ premium: boolean }>({ premium: false });
export const usePremium = (): boolean => useContext(StyleContext).premium;

/** Общие SVG-фильтры и градиенты премиального стиля (id глобальны для документа). */
export const PremiumDefs: React.FC = () => (
  <defs>
    {/* Свет и объём на персонажах: тёплый контровой свет сверху-слева, мягкая тень снизу-справа внутри силуэта. */}
    <filter id="pm-light" x="0" y="0" width="1080" height="1920" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
      <feOffset in="SourceAlpha" dx="9" dy="9" result="o1" />
      <feComposite in="SourceAlpha" in2="o1" operator="out" result="litEdge" />
      <feGaussianBlur in="litEdge" stdDeviation="2" result="litB" />
      <feFlood floodColor="#ffe3b3" floodOpacity="0.9" result="warm" />
      <feComposite in="warm" in2="litB" operator="in" result="rim" />
      <feOffset in="SourceAlpha" dx="-30" dy="-34" result="o2" />
      <feComposite in="SourceAlpha" in2="o2" operator="out" result="shEdge" />
      <feGaussianBlur in="shEdge" stdDeviation="11" result="shB" />
      <feFlood floodColor="#1b0f3a" floodOpacity="0.32" result="cool" />
      <feComposite in="cool" in2="shB" operator="in" result="shade0" />
      <feComposite in="shade0" in2="SourceAlpha" operator="in" result="shade" />
      <feMerge>
        <feMergeNode in="SourceGraphic" />
        <feMergeNode in="shade" />
        <feMergeNode in="rim" />
      </feMerge>
    </filter>
    {/* Лёгкая расфокусировка заднего плана (глубина резкости). */}
    <filter id="pm-dof" x="-5%" y="-5%" width="110%" height="110%">
      <feGaussianBlur stdDeviation="2.4" />
    </filter>
    <filter id="pm-soft" x="-30%" y="-100%" width="160%" height="300%">
      <feGaussianBlur stdDeviation="9" />
    </filter>
    <filter id="pm-bokeh" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="14" />
    </filter>
    <linearGradient id="pm-cloth" x1="0" y1="0" x2="1" y2="0.35">
      <stop offset="0" stopColor="#fff" stopOpacity="0.2" />
      <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
      <stop offset="1" stopColor="#0a0620" stopOpacity="0.34" />
    </linearGradient>
    <linearGradient id="pm-ray" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fff2cf" stopOpacity="0.9" />
      <stop offset="1" stopColor="#fff2cf" stopOpacity="0" />
    </linearGradient>
  </defs>
);

/** Слои цветокоррекции и атмосферы поверх мира (но под субтитрами). */
export const PremiumGrade: React.FC<{ time: number; tension: number; warm: boolean }> = ({ time, tension, warm }) => {
  const cold = Math.max(0, tension - 0.45);
  const seed = Math.floor(time * 24) % 97;
  const rays = [0, 1, 2].map((i) => ({
    x: 120 + i * 230 + Math.sin(time * 0.35 + i * 2) * 36,
    w: 110 + i * 40,
    o: 0.05 + 0.035 * Math.sin(time * 0.5 + i),
  }));
  return (
    <>
      {/* сплит-тонирование: тёплые света, холодные тени; в напряжённых сценах — холоднее */}
      <div style={{ position: "absolute", inset: 0, mixBlendMode: "soft-light", opacity: 0.55, background: `linear-gradient(180deg, rgba(${warm ? "255,196,120" : "120,150,255"},0.55) 0%, rgba(40,${40 + Math.round(30 * (1 - cold))},${110 + Math.round(60 * cold)},0.7) 100%)` }} />
      {/* лучи света из окна */}
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, mixBlendMode: "screen", pointerEvents: "none" }}>
        {rays.map((r, i) => (
          <polygon key={i} points={`${r.x},0 ${r.x + r.w},0 ${r.x + r.w + 520},1500 ${r.x + 200},1500`} fill="url(#pm-ray)" opacity={r.o * (1 - 0.6 * cold)} />
        ))}
        {/* боке на переднем плане */}
        {[0, 1, 2, 3, 4].map((i) => (
          <circle key={i} cx={hash(i + 3) * 1080 + Math.sin(time * 0.3 + i) * 30} cy={120 + hash(i + 8) * 1500 + Math.cos(time * 0.25 + i) * 24} r={50 + hash(i + 1) * 70} fill={i % 2 ? "#ffd9a0" : "#a9c3ff"} opacity={0.07} filter="url(#pm-bokeh)" />
        ))}
      </svg>
      {/* затемнение пола и верха — композиционная глубина */}
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(5,3,15,0.35) 0%, rgba(5,3,15,0) 22%, rgba(5,3,15,0) 62%, rgba(5,3,15,0.32) 100%)" }} />
      {/* плёночное зерно */}
      <svg width={1080} height={1920} viewBox="0 0 540 960" style={{ position: "absolute", left: 0, top: 0, mixBlendMode: "overlay", opacity: 0.16, pointerEvents: "none" }}>
        <filter id="pm-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="1" seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  1.2 1.2 1.2 0 -0.6" />
        </filter>
        <rect width={540} height={960} filter="url(#pm-grain)" />
      </svg>
    </>
  );
};

/** Французская типографика: неразрывные пробелы перед ? ! : ; » и после «, настоящее многоточие. */
export const frTypo = (s: string): string =>
  s
    .replace(/\.{3}/g, "…")
    .replace(/\s+([?!:;»])/g, "\u00A0$1")
    .replace(/«\s*/g, "«\u00A0")
    .replace(/\s*»/g, "\u00A0»")
    .replace(/'/g, "’");
