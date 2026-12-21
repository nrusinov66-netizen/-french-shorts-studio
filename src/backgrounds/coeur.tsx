import React from "react";
import type { BgProps } from "./shared";
import { W, H } from "./shared";

// Декорации ролика №5 «Le cœur qui devait l'arrêter». Графика без портретов: силуэты, стадионы, сердце, мяч, цифры.
// По правилу уникальности локаций эти фоны больше нигде не используются.
const has = (fx: string[], n: string) => fx.includes(n);
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Силуэт игрока (без лица): тёмная фигура с контровым светом. */
const Sil: React.FC<{ x: number; y: number; s: number; pose: "stand" | "walk" | "run" | "bag" | "kick" | "hands"; time: number; flip?: boolean }> = ({ x, y, s, pose, time, flip }) => {
  const ph = time * (pose === "run" ? 9 : 4.5);
  const sw = pose === "stand" || pose === "bag" || pose === "hands" ? 0.06 : pose === "kick" ? 0.2 : 0.5;
  const l1 = Math.sin(ph) * sw, l2 = -Math.sin(ph) * sw;
  const leg = (a: number, x0: number) => `M ${x0} -120 L ${x0 + Math.sin(a) * 120} ${-120 + Math.cos(a) * 120} L ${x0 + Math.sin(a) * 135} 0`;
  const arm = (a: number, x0: number, len = 130) => `M ${x0} -255 L ${x0 + Math.sin(a) * len} ${-255 + Math.cos(a) * len}`;
  const raised = pose === "hands";
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx={0} cy={4} rx={90} ry={14} fill="#000" opacity={0.45} />
      <g stroke="#0a0a12" strokeWidth={34} strokeLinecap="round" fill="none">
        <path d={leg(l1, -22)} />
        <path d={leg(l2, 22)} />
      </g>
      <path d="M -52 -270 Q -60 -190 -40 -110 L 40 -110 Q 60 -190 52 -270 Q 0 -295 -52 -270 Z" fill="#0a0a12" />
      <circle cx={0} cy={-318} r={36} fill="#0a0a12" />
      <g stroke="#0a0a12" strokeWidth={26} strokeLinecap="round" fill="none">
        {raised ? <><path d="M -50 -255 L -95 -330 L -90 -400" /><path d="M 50 -255 L 95 -330 L 90 -400" /></> : <><path d={arm(-l1 * 0.9 - 0.08, -54)} /><path d={arm(-l2 * 0.9 + 0.08, 54)} /></>}
      </g>
      {pose === "bag" && <g><rect x={46} y={-150} width={74} height={58} rx={8} fill="#0a0a12" stroke="#ffd58a" strokeOpacity={0.45} strokeWidth={3} /><path d="M 62 -150 Q 83 -180 104 -150" fill="none" stroke="#0a0a12" strokeWidth={9} /></g>}
      <path d="M 40 -270 Q 56 -190 40 -112" fill="none" stroke="#ffd58a" strokeOpacity={0.55} strokeWidth={4} />
      <path d="M 30 -340 Q 40 -318 30 -292" fill="none" stroke="#ffd58a" strokeOpacity={0.6} strokeWidth={4} />
    </g>
  );
};

const Ball: React.FC<{ x: number; y: number; r: number; rot?: number }> = ({ x, y, r, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <circle r={r} fill="#f4f4f4" stroke="#10101a" strokeWidth={r * 0.1} />
    <path d={`M 0 ${-r * 0.35} L ${r * 0.33} ${-r * 0.11} L ${r * 0.2} ${r * 0.28} L ${-r * 0.2} ${r * 0.28} L ${-r * 0.33} ${-r * 0.11} Z`} fill="#10101a" />
  </g>
);

/** Значение ЭКГ (комплекс PQRST) для фазы u в долях удара. */
const ecgVal = (u: number) => {
  const f = u - Math.floor(u);
  const g = (c: number, w: number, a: number) => a * Math.exp(-Math.pow((f - c) / w, 2));
  return g(0.18, 0.035, 0.18) + g(0.3, 0.012, -0.22) + g(0.33, 0.014, 1.0) + g(0.36, 0.012, -0.34) + g(0.6, 0.06, 0.3);
};

const EcgLine: React.FC<{ y: number; amp: number; phase: number; color: string; alpha?: number; flat?: number; cycles?: number }> = ({ y, amp, phase, color, alpha = 1, flat = 0, cycles = 2.4 }) => {
  const n = 220;
  let d = "";
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * W;
    const v = ecgVal(phase - (1 - i / n) * cycles) * amp * (1 - flat);
    d += `${i ? "L" : "M"} ${x.toFixed(1)} ${(y - v).toFixed(1)} `;
  }
  return (
    <g opacity={alpha}>
      <path d={d} fill="none" stroke={color} strokeWidth={26} strokeLinejoin="round" strokeLinecap="round" opacity={0.18} />
      <path d={d} fill="none" stroke={color} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />
      <path d={d} fill="none" stroke="#fff" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" opacity={0.7} />
    </g>
  );
};

/** Хук: красная кардиолиния ускоряется рядом с «15» и уходит в чёрный. */
export const EcgHookBack: React.FC<BgProps> = ({ time }) => {
  const phase = time * 1.1 + 0.55 * time * time;
  const fade = 1 - smooth(5.0, 5.8, time);
  const pulse = 1 + 0.06 * Math.max(0, ecgVal(phase - 0.4)) ;
  return (
    <g>
      <rect width={W} height={H} fill="#060509" />
      <g opacity={0.22 * fade} stroke="#7a1420" strokeWidth={2}>
        {Array.from({ length: 12 }, (_, i) => <path key={`v${i}`} d={`M ${i * 100} 0 L ${i * 100} ${H}`} />)}
        {Array.from({ length: 20 }, (_, i) => <path key={`h${i}`} d={`M 0 ${i * 100} L ${W} ${i * 100}`} />)}
      </g>
      <ellipse cx={W / 2} cy={900} rx={560} ry={420} fill="#b01a2c" opacity={0.18 * fade} />
      <g opacity={fade}>
        <text x={W / 2} y={620} textAnchor="middle" fontFamily="'Cinzel','Georgia',serif" fontWeight={900} fontSize={430 * pulse} fill="#f1e7d0" style={{ paintOrder: "stroke" }} stroke="#10101a" strokeWidth={10}>15</text>
        <text x={W / 2} y={720} textAnchor="middle" fontFamily="'Inter','Arial',sans-serif" fontWeight={800} fontSize={54} letterSpacing={18} fill="#ff6b78">ANS</text>
        <EcgLine y={1080} amp={330} phase={phase} color="#ff2e44" />
      </g>
    </g>
  );
};

/** Мадейра: Фуншал у океана на закате, мяч катится к берегу. */
export const FunchalOceanBack: React.FC<BgProps> = ({ time }) => {
  const bx = 120 + time * 90;
  const wave = (k: number) => Math.sin(time * 1.4 + k) * 8;
  return (
    <g>
      <defs>
        <linearGradient id="fo-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2e4a86" /><stop offset="0.55" stopColor="#f0a070" /><stop offset="1" stopColor="#ffd9a0" /></linearGradient>
        <linearGradient id="fo-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a6d96" /><stop offset="1" stopColor="#0f3558" /></linearGradient>
      </defs>
      <rect width={W} height={900} fill="url(#fo-sky)" />
      <circle cx={760} cy={720} r={120} fill="#fff1c0" opacity={0.95} />
      <circle cx={760} cy={720} r={230} fill="#ffd98a" opacity={0.25} />
      <rect y={800} width={W} height={520} fill="url(#fo-sea)" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${-40 + i * 140} ${860 + i * 34 + wave(i)} q 60 -16 120 0`} stroke="#bfe6ff" strokeOpacity={0.5} strokeWidth={5} fill="none" strokeLinecap="round" />)}
      <path d="M 640 800 L 880 800 L 960 1300 L 560 1300 Z" fill="#ffe3a0" opacity={0.2} />
      {/* холм с домами */}
      <path d="M 0 620 Q 300 470 560 700 L 560 1010 L 0 1010 Z" fill="#35633d" />
      {Array.from({ length: 22 }, (_, i) => {
        const col = i % 6, row = Math.floor(i / 6);
        const x = 30 + col * 88 + (row % 2) * 40, y = 690 + row * 70 - col * 22;
        const c = ["#f4e4c6", "#f2c88a", "#e9a07a", "#f7efdc"][(i * 3) % 4];
        return (
          <g key={i}>
            <rect x={x} y={y} width={64} height={52} fill={c} stroke="#3b2a10" strokeWidth={3} />
            <path d={`M ${x - 6} ${y} L ${x + 32} ${y - 26} L ${x + 70} ${y} Z`} fill="#c8512e" stroke="#3b2a10" strokeWidth={3} />
            <rect x={x + 22} y={y + 18} width={20} height={26} fill="#3b2a10" opacity={0.6} />
          </g>
        );
      })}
      {/* набережная */}
      <rect y={1320} width={W} height={600} fill="#6a5a4a" />
      <rect y={1300} width={W} height={36} fill="#a89a84" stroke="#3b2a10" strokeWidth={4} />
      {Array.from({ length: 7 }, (_, r) => Array.from({ length: 10 }, (_, c) => (
        <path key={`${r}-${c}`} d={`M ${c * 130 - r * 6} ${1340 + r * 84} h 120 v 78 h -120 Z`} fill={(r + c) % 2 ? "#7a6a58" : "#8a7a66"} stroke="#4a3c2c" strokeWidth={3} />
      )))}
      <ellipse cx={bx} cy={1500} rx={60} ry={14} fill="#000" opacity={0.3} />
      <Ball x={bx} y={1465} r={46} rot={time * 220} />
    </g>
  );
};

/** Ночной перрон с силуэтом и дорожной сумкой. */
export const QuaiNuitBack: React.FC<BgProps> = ({ time }) => {
  const sx = 160 + smooth(0.2, 4.5, time) * 420;
  return (
    <g>
      <defs><linearGradient id="qn-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1030" /><stop offset="1" stopColor="#3a2f5a" /></linearGradient></defs>
      <rect width={W} height={1300} fill="url(#qn-sky)" />
      {Array.from({ length: 30 }, (_, i) => <circle key={i} cx={(i * 197) % W} cy={(i * 83) % 600} r={2.4 + (i % 3)} fill="#fff" opacity={0.4 + 0.4 * Math.abs(Math.sin(time * 1.2 + i))} />)}
      {/* огни аэропорта вдали */}
      {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={40 + i * 76} cy={1000 + (i % 2) * 8} r={9} fill={i % 3 ? "#ffd58a" : "#ff6b78"} opacity={0.5 + 0.5 * Math.abs(Math.sin(time * 2 + i))} />)}
      <rect y={1030} width={W} height={50} fill="#1a1530" />
      {/* терминал */}
      <rect x={0} y={760} width={W} height={280} fill="#26203f" />
      {Array.from({ length: 9 }, (_, i) => <rect key={i} x={30 + i * 116} y={800} width={80} height={90} fill="#ffe3a0" opacity={0.75} stroke="#10101a" strokeWidth={4} />)}
      {/* перрон */}
      <rect y={1300} width={W} height={620} fill="#3a3550" />
      <path d={`M 0 1300 L ${W} 1300`} stroke="#ffd34a" strokeWidth={10} />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${i * 135} 1300 L ${i * 135 - 280 + 540 * 0} 1920`} stroke="#2a2640" strokeWidth={4} />)}
      {/* фонарь */}
      <path d="M 820 600 L 820 1320" stroke="#10101a" strokeWidth={14} />
      <path d="M 770 580 L 870 580 L 850 640 L 790 640 Z" fill="#ffe9a8" stroke="#10101a" strokeWidth={6} />
      <path d="M 770 640 L 870 640 L 1000 1320 L 640 1320 Z" fill="#ffe9a8" opacity={0.14} />
      <Sil x={sx} y={1480} s={1.15} pose="bag" time={time} />
    </g>
  );
};

/** Пустой дортуар академии: ряд кроватей, одна не заправлена и пустая, лунный свет. */
export const DortoirVideBack: React.FC<BgProps> = ({ time }) => {
  return (
    <g>
      <rect width={W} height={H} fill="#1a1a2e" />
      <rect y={1200} width={W} height={720} fill="#2c2a3e" />
      {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M 0 ${1200 + i * 90} L ${W} ${1200 + i * 90}`} stroke="#1a1a2e" strokeWidth={4} />)}
      <rect x={560} y={240} width={300} height={420} fill="#0a1030" stroke="#10101a" strokeWidth={10} />
      <circle cx={700} cy={380} r={46} fill="#fff6c8" />
      <path d="M 700 240 V 660 M 560 450 H 860" stroke="#10101a" strokeWidth={9} />
      <path d="M 520 660 L 900 660 L 1060 1320 L 320 1320 Z" fill="#cfd8ff" opacity={0.1 + 0.03 * Math.sin(time * 1.2)} />
      {/* кровати вдоль стены */}
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${60 + i * 60} ${760 + i * 150}) scale(${1 + i * 0.12})`}>
          <rect x={0} y={0} width={430} height={44} fill="#4a4660" stroke="#10101a" strokeWidth={5} />
          <rect x={0} y={44} width={430} height={86} fill={i === 1 ? "#e8e2d2" : "#6a7aa8"} stroke="#10101a" strokeWidth={5} />
          <rect x={14} y={20} width={110} height={34} rx={14} fill="#f4f0e6" stroke="#10101a" strokeWidth={4} />
          <rect x={0} y={130} width={18} height={80} fill="#10101a" /><rect x={412} y={130} width={18} height={80} fill="#10101a" />
        </g>
      ))}
      {/* сумка и мяч на полу */}
      <rect x={640} y={1500} width={200} height={110} rx={16} fill="#3d4a7a" stroke="#10101a" strokeWidth={6} />
      <Ball x={900} y={1580} r={54} />
    </g>
  );
};

/** Больница в абстракции: лампа, мягкая кардиограмма, рука врача вне фокуса. */
export const HopitalAbstraitBack: React.FC<BgProps> = ({ time }) => {
  const phase = time * 2.4;
  return (
    <g>
      <rect width={W} height={H} fill="#cfdce8" />
      <rect y={1300} width={W} height={620} fill="#9fb4c4" />
      {/* потолочная лампа */}
      <ellipse cx={540} cy={160} rx={420} ry={90} fill="#fff" opacity={0.95} />
      <path d="M 200 200 L 880 200 L 1080 1300 L 0 1300 Z" fill="#fff" opacity={0.2} />
      {/* монитор */}
      <rect x={110} y={700} width={560} height={380} rx={24} fill="#10161e" stroke="#3a4a5a" strokeWidth={10} />
      <EcgLine y={900} amp={120} phase={phase} color="#53e07a" />
      <text x={150} y={770} fontSize={46} fontFamily="'Inter','Arial',sans-serif" fontWeight={800} fill="#53e07a">{Math.round(150 + 20 * Math.sin(time * 2))}</text>
      <rect x={380} y={1080} width={80} height={220} fill="#3a4a5a" />
      {/* койка */}
      <rect x={0} y={1200} width={W} height={180} fill="#f4f6f8" stroke="#8ea0b0" strokeWidth={8} />
      <rect x={0} y={1380} width={W} height={50} fill="#8ea0b0" />
      {/* рука врача: размытый силуэт */}
      <g opacity={0.45} style={{ filter: "blur(14px)" }}>
        <path d="M 1080 760 Q 880 800 800 980 L 860 1060 Q 960 940 1080 940 Z" fill="#f0f4f7" />
        <path d="M 820 1010 q -40 40 -10 70 q 40 20 70 -30 Z" fill="#e8c4a0" />
      </g>
    </g>
  );
};

/** Пустая раздевалка: скамья, мяч, свет гаснет. */
export const VestiaireVideBack: React.FC<BgProps> = ({ time }) => {
  const dim = smooth(2.3, 3.4, time);
  const flick = time > 1.8 && time < 2.3 ? 0.6 + 0.4 * Math.sin(time * 40) : 1;
  return (
    <g>
      <rect width={W} height={H} fill="#1d2230" />
      <rect y={1160} width={W} height={760} fill="#3a3f52" />
      {Array.from({ length: 6 }, (_, r) => <path key={r} d={`M 0 ${1180 + r * r * 14 + r * 40} L ${W} ${1180 + r * r * 14 + r * 40}`} stroke="#2a2e3e" strokeWidth={4} />)}
      {/* шкафчики */}
      {Array.from({ length: 6 }, (_, i) => (
        <g key={i}>
          <rect x={i * 180} y={260} width={170} height={900} fill="#5a6a86" stroke="#10101a" strokeWidth={6} />
          <rect x={i * 180 + 20} y={320} width={130} height={16} fill="#10101a" opacity={0.6} />
          <circle cx={i * 180 + 140} cy={720} r={9} fill="#d8b050" />
          <rect x={i * 180 + 50} y={400} width={70} height={90} fill="#e8e2d2" opacity={0.7} />
        </g>
      ))}
      {/* скамья и мяч */}
      <rect x={140} y={1420} width={800} height={42} fill="#8a6a44" stroke="#10101a" strokeWidth={6} />
      <rect x={200} y={1462} width={30} height={160} fill="#10101a" /><rect x={850} y={1462} width={30} height={160} fill="#10101a" />
      <Ball x={560} y={1366} r={56} />
      {/* лампа */}
      <rect x={300} y={120} width={480} height={36} fill="#fff6c8" opacity={flick * (1 - dim)} />
      <path d="M 250 160 L 830 160 L 1080 1400 L 0 1400 Z" fill="#fff6c8" opacity={0.17 * flick * (1 - dim)} />
      <rect width={W} height={H} fill="#02030a" opacity={0.78 * dim + 0.1} />
    </g>
  );
};

/** Рассвет на тренировочном поле; силуэт выходит и бьёт по мячу на ударе пульса. */
export const TerrainAubeBack: React.FC<BgProps> = ({ time }) => {
  const kickT = 3.0;
  const sx = 120 + smooth(0, kickT, time) * 380;
  const ballX = time < kickT ? 640 : 640 + (time - kickT) * 520;
  const ballY = time < kickT ? 1520 : 1520 - Math.sin(Math.min(1, (time - kickT) / 1.0) * Math.PI) * 160;
  return (
    <g>
      <defs>
        <linearGradient id="ta-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#47608f" /><stop offset="0.7" stopColor="#f0a98a" /><stop offset="1" stopColor="#ffe3b0" /></linearGradient>
      </defs>
      <rect width={W} height={1080} fill="url(#ta-sky)" />
      <circle cx={540} cy={1040} r={170} fill="#fff2c2" opacity={0.9} />
      <path d="M 0 1000 Q 280 900 540 990 Q 800 920 1080 1000 L 1080 1100 L 0 1100 Z" fill="#2c4a44" />
      <rect y={1080} width={W} height={840} fill="#2d6a38" />
      {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M 0 ${1100 + i * i * 9 + i * 20} L ${W} ${1100 + i * i * 9 + i * 20}`} stroke="#3d7d48" strokeWidth={30 + i * 6} opacity={0.4} />)}
      <path d="M 100 1130 L 980 1130 L 1180 1900 L -100 1900 Z" fill="none" stroke="#fff" strokeWidth={8} opacity={0.6} />
      {/* лучи света */}
      <path d="M 540 1040 L 0 1920 L 400 1920 Z" fill="#fff2c2" opacity={0.1} />
      <Sil x={sx} y={1680} s={1.2} pose={time < kickT - 0.3 ? "run" : "kick"} time={time} />
      <ellipse cx={ballX} cy={1700} rx={46} ry={10} fill="#000" opacity={0.3} />
      <Ball x={ballX} y={ballY} r={50} rot={time * 300} />
    </g>
  );
};

/** Тоннель стадиона: красно-золотые полосы и пять золотых сфер. */
export const TunnelStadeBack: React.FC<BgProps> = ({ time }) => {
  const stripes = 12;
  return (
    <g>
      <rect width={W} height={H} fill="#12070a" />
      <path d="M 0 0 L 1080 0 L 1080 1920 L 0 1920 Z" fill="#12070a" />
      {Array.from({ length: stripes }, (_, i) => {
        const k = (i + (time * 1.4) % 2) / stripes;
        const s = 1 - Math.pow(k, 1.4);
        const w = 1080 * s, h = 1700 * s;
        return <rect key={i} x={540 - w / 2} y={900 - h / 2} width={w} height={h} fill="none" stroke={i % 2 ? "#e8a82a" : "#d9283f"} strokeWidth={26 * (1 - s * 0.6) + 6} opacity={0.15 + 0.85 * (1 - s)} />;
      })}
      <ellipse cx={540} cy={900} rx={150} ry={230} fill="#fff6c8" opacity={0.9} />
      <ellipse cx={540} cy={900} rx={300} ry={420} fill="#ffe28a" opacity={0.25} />
      {/* пять золотых сфер */}
      {Array.from({ length: 5 }, (_, i) => {
        const show = clamp((time - 0.8 - i * 0.55) / 0.3);
        const x = 160 + i * 190, y = 1500 - Math.abs(2 - i) * 40;
        return (
          <g key={i} opacity={show} transform={`translate(${x} ${y - (1 - show) * 60})`}>
            <circle r={72} fill="#f4c542" stroke="#6a4a08" strokeWidth={6} />
            <circle cx={-22} cy={-24} r={22} fill="#fff6c8" opacity={0.7} />
            <circle r={110} fill="#ffd34a" opacity={0.12 + 0.08 * Math.sin(time * 3 + i)} />
          </g>
        );
      })}
    </g>
  );
};

/** Стадион финала: трибуны, силуэт уходит влево, в глубине команда поднимает трофей. */
export const StadeEuroBack: React.FC<BgProps> = ({ time }) => {
  const sx = 640 - smooth(0.3, 4.5, time) * 560;
  const lift = smooth(3.4, 5.2, time);
  return (
    <g>
      <defs><linearGradient id="se-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1030" /><stop offset="1" stopColor="#1f2a5a" /></linearGradient></defs>
      <rect width={W} height={900} fill="url(#se-sky)" />
      {/* трибуны */}
      <path d="M 0 400 L 1080 400 L 1080 1020 L 0 1020 Z" fill="#161a34" />
      {Array.from({ length: 150 }, (_, i) => <circle key={i} cx={(i * 71) % W} cy={430 + ((i * 37) % 560)} r={5 + (i % 3)} fill={["#ffd34a", "#d9283f", "#f2f2f2", "#2a6dd8"][i % 4]} opacity={0.5 + 0.4 * Math.abs(Math.sin(time * 2 + i))} />)}
      {[160, 540, 920].map((x, i) => <g key={i}><rect x={x - 12} y={60} width={24} height={340} fill="#10101a" /><ellipse cx={x} cy={80} rx={120} ry={40} fill="#fff6c8" /></g>)}
      {[160, 540, 920].map((x, i) => <path key={i} d={`M ${x - 100} 100 L ${x + 100} 100 L ${x + 420} 1000 L ${x - 420} 1000 Z`} fill="#fff6c8" opacity={0.06} />)}
      {/* поле */}
      <rect y={1000} width={W} height={920} fill="#2d6a38" />
      {Array.from({ length: 8 }, (_, i) => <rect key={i} y={1000 + i * i * 14 + i * 20} width={W} height={50 + i * 10} fill="#3d7d48" opacity={0.35} />)}
      <path d="M 60 1060 L 1020 1060" stroke="#fff" strokeWidth={6} opacity={0.6} />
      {/* команда с трофеем вдали */}
      <g transform="translate(760 1090)">
        {Array.from({ length: 6 }, (_, i) => <g key={i} transform={`translate(${i * 36 - 90} ${(i % 2) * 6}) scale(0.34)`}><path d="M -30 0 L -30 -150 Q 0 -190 30 -150 L 30 0 Z" fill="#c4202f" /><circle cy={-186} r={26} fill="#10101a" /></g>)}
        <g transform={`translate(0 ${-110 - lift * 60})`}><path d="M -16 0 L 16 0 L 22 -40 L -22 -40 Z M -10 -40 L 10 -40 L 8 -70 L -8 -70 Z" fill="#f4c542" stroke="#6a4a08" strokeWidth={3} /><circle cy={-80} r={18} fill="#f4c542" stroke="#6a4a08" strokeWidth={3} /></g>
      </g>
      <Sil x={sx} y={1760} s={1.2} pose="walk" time={time} flip />
    </g>
  );
};

/** Гигантское табло «900»: вспышки, силуэт мяча в сетке. */
export const Tableau900Back: React.FC<BgProps> = ({ time }) => {
  const flash = Math.max(0, Math.sin(time * 6)) * 0.25;
  return (
    <g>
      <rect width={W} height={H} fill="#06070f" />
      {Array.from({ length: 50 }, (_, i) => <circle key={i} cx={(i * 211) % W} cy={(i * 97) % 700} r={5 + (i % 4) * 2} fill="#fff" opacity={0.2 + 0.7 * Math.abs(Math.sin(time * 5 + i * 1.7)) * (i % 3 ? 0.5 : 1)} />)}
      <rect x={60} y={300} width={960} height={760} rx={30} fill="#0c1220" stroke="#e8a82a" strokeWidth={14} />
      <text x={W / 2} y={850} textAnchor="middle" fontFamily="'Inter','Arial Black',sans-serif" fontWeight={900} fontSize={420} fill="#ffd34a" stroke="#6a4a08" strokeWidth={10} style={{ paintOrder: "stroke" }}>900</text>
      <rect x={60} y={300} width={960} height={760} rx={30} fill="#fff" opacity={flash} />
      <text x={W / 2} y={440} textAnchor="middle" fontFamily="'Inter',sans-serif" fontWeight={800} fontSize={56} letterSpacing={14} fill="#ff6b78">BUTS</text>
      {/* ворота: сетка и мяч */}
      <rect y={1260} width={W} height={660} fill="#16341e" />
      <path d="M 90 1180 L 990 1180 L 990 1800 L 90 1800 Z" fill="#fff" opacity={0.05} />
      {Array.from({ length: 22 }, (_, i) => <path key={`a${i}`} d={`M ${90 + i * 43} 1180 L ${90 + i * 43} 1800`} stroke="#f2f2f2" strokeWidth={2} opacity={0.5} />)}
      {Array.from({ length: 15 }, (_, i) => <path key={`b${i}`} d={`M 90 ${1180 + i * 44} L 990 ${1180 + i * 44}`} stroke="#f2f2f2" strokeWidth={2} opacity={0.5} />)}
      <path d="M 90 1180 L 990 1180 M 90 1180 L 90 1800 M 990 1180 L 990 1800" stroke="#fff" strokeWidth={14} />
      <Ball x={540 + Math.sin(time * 2) * 10} y={1560 + Math.sin(time * 3) * 6} r={86} rot={time * 20} />
    </g>
  );
};

/** Ночная тренировка под прожектором, счётчик «1000?». */
export const EntrainementNuitBack: React.FC<BgProps> = ({ time }) => {
  const sx = 300 + Math.sin(time * 0.9) * 120;
  return (
    <g>
      <rect width={W} height={H} fill="#05060d" />
      {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i * 173) % W} cy={(i * 61) % 800} r={2 + (i % 3)} fill="#fff" opacity={0.3 + 0.4 * Math.abs(Math.sin(time + i))} />)}
      <rect y={1000} width={W} height={920} fill="#102418" />
      {/* прожектор */}
      <rect x={840} y={140} width={150} height={90} rx={10} fill="#222a3a" stroke="#10101a" strokeWidth={6} />
      <ellipse cx={915} cy={185} rx={52} ry={34} fill="#fff6c8" />
      <path d="M 880 220 L 960 220 L 360 1800 L -140 1800 Z" fill="#fff6c8" opacity={0.18} />
      <path d="M 880 220 L 960 220 L 600 1700 L 40 1700 Z" fill="#fff6c8" opacity={0.1} />
      <ellipse cx={300} cy={1700} rx={470} ry={90} fill="#fff6c8" opacity={0.18} />
      {/* конусы */}
      {[220, 400, 580, 760].map((x, i) => <path key={i} d={`M ${x} 1780 L ${x + 30} 1780 L ${x + 15} 1730 Z`} fill="#ff8a2e" stroke="#10101a" strokeWidth={3} />)}
      <Sil x={sx} y={1740} s={1.1} pose="run" time={time} />
      <Ball x={sx + 150} y={1722} r={34} rot={time * 400} />
      {/* счётчик */}
      <text x={W / 2} y={620} textAnchor="middle" fontFamily="'Inter','Arial Black',sans-serif" fontWeight={900} fontSize={250} fill="#ffd34a" stroke="#6a4a08" strokeWidth={8} style={{ paintOrder: "stroke" }}>1000?</text>
    </g>
  );
};

/** Петля: кардиолиния возвращается в ровный ритм и становится линией поля. */
export const BoucleCoeurBack: React.FC<BgProps> = ({ time }) => {
  const phase = time * 1.2;
  const flat = smooth(1.2, 3.4, time);
  return (
    <g>
      <rect width={W} height={H} fill="#060509" />
      <rect y={1250} width={W} height={670} fill="#2d6a38" opacity={smooth(2.4, 3.8, time)} />
      <path d={`M 0 1250 L ${W} 1250`} stroke="#fff" strokeWidth={8} opacity={smooth(2.8, 3.8, time) * 0.8} />
      <ellipse cx={W / 2} cy={900} rx={700} ry={620} fill="#b01a2c" opacity={0.14 + 0.5 * Math.max(0, ecgVal(phase + 0.1)) * (1 - 0.35 * flat)} />
      <rect x={((time * 420) % 1700) - 400} y={1250} width={300} height={670} fill="#fff" opacity={0.1 * smooth(2.6, 3.6, time)} transform={`skewX(-14)`} />
      <EcgLine y={960 + flat * 290} amp={330} phase={phase} color={flat > 0.9 ? "#fff" : "#ff2e44"} flat={flat} />
      <circle cx={W / 2} cy={1250} r={(150 + 22 * Math.max(0, ecgVal(time * 1.2 + 0.2))) * smooth(2.8, 3.8, time)} fill="none" stroke="#fff" strokeWidth={8} opacity={0.7} />
      {time > 3.0 && <g opacity={smooth(3.0, 3.6, time)}><ellipse cx={120 + ((time - 3.0) * 420) % 900} cy={1470} rx={46} ry={10} fill="#000" opacity={0.3} /><Ball x={120 + ((time - 3.0) * 420) % 900} y={1430} r={44} rot={time * 260} /></g>}
    </g>
  );
};

export const COEUR_BACKGROUND_NAMES = ["ecg_hook", "funchal_ocean", "quai_nuit", "dortoir_vide", "hopital_abstrait", "vestiaire_vide", "terrain_aube", "tunnel_stade", "stade_euro", "tableau_900", "entrainement_nuit", "boucle_coeur"] as const;
