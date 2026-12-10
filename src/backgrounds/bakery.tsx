import React from "react";
import { Checker, Cobbles, Moon, O, Stars, W, type BgProps } from "./shared";

export const BakeryOutsideBack: React.FC<BgProps> = ({ time, fx }) => {
  const warm = fx.includes("glow_warm");
  const pulse = 0.8 + 0.2 * Math.sin(time * 7);
  return (
    <g>
      <defs>
        <linearGradient id="bo-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1038" />
          <stop offset="1" stopColor="#3a3a85" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={1150} fill="url(#bo-sky)" />
      <Stars time={time} x={0} y={0} w={1080} h={300} count={30} seed={21} />
      <Moon x={880} y={170} r={60} time={time} />
      {/* фасад */}
      <rect x={-20} y={250} width={1120} height={900} fill="#c2a98a" {...O} strokeWidth={7} />
      {Array.from({ length: 12 }, (_, r) =>
        Array.from({ length: 8 }, (_, c) => (
          <rect key={`${r}-${c}`} x={c * 140 + (r % 2) * 70 - 40} y={260 + r * 74} width={130} height={64} rx={4} fill="none" stroke="rgba(90,60,40,.28)" strokeWidth={3} />
        )),
      )}
      {/* верхние окна */}
      {[120, 440, 760].map((x, i) => (
        <g key={x}>
          <rect x={x} y={290} width={190} height={190} fill="#1b2146" {...O} />
          <path d={`M ${x + 95} 290 L ${x + 95} 480 M ${x} 385 L ${x + 190} 385`} {...O} strokeWidth={4} />
          <rect x={x - 14} y={480} width={218} height={26} fill="#6b4a3a" {...O} />
          {i !== 1 && <circle cx={x + 40} cy={470} r={14} fill="#c75a7a" stroke="#1b1b24" strokeWidth={3} />}
        </g>
      ))}
      {/* вывеска */}
      <rect x={110} y={560} width={860} height={150} rx={16} fill="#2a4b3b" {...O} strokeWidth={7} />
      <rect x={128} y={578} width={824} height={114} rx={10} fill="none" stroke="#e0b13a" strokeWidth={5} />
      <text x={540} y={634} textAnchor="middle" fontFamily="Georgia, 'DejaVu Serif', serif" fontWeight={700} fontSize={64} fill="#f0cf6a" letterSpacing={6}>BOULANGERIE</text>
      <text x={540} y={678} textAnchor="middle" fontFamily="Georgia, 'DejaVu Serif', serif" fontSize={32} fill="#f0cf6a" letterSpacing={14}>LILAS · 1962</text>
      {/* тент */}
      <path d="M 60 730 L 1020 730 L 1060 850 L 20 850 Z" fill="#9a3b3b" {...O} strokeWidth={6} />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={`M ${60 + i * 120 + 60} 730 L ${20 + i * 130 + 65} 850 L ${20 + i * 130 + 130} 850 L ${60 + i * 120 + 120} 730 Z`} fill="#e9e0cf" opacity={0.92} />
      ))}
      <path d="M 20 850 Q 85 890 150 850 Q 215 890 280 850 Q 345 890 410 850 Q 475 890 540 850 Q 605 890 670 850 Q 735 890 800 850 Q 865 890 930 850 Q 995 890 1060 850" fill="none" {...O} />
      {/* витрина */}
      <rect x={60} y={900} width={470} height={290} fill="#0e1330" {...O} strokeWidth={7} />
      <path d="M 70 910 L 250 1180 M 400 910 L 330 1000" stroke="rgba(255,255,255,.18)" strokeWidth={5} />
      <path d="M 300 900 L 270 1000 L 330 1060" stroke="rgba(255,255,255,.4)" strokeWidth={3} fill="none" />
      <rect x={40} y={1190} width={510} height={34} fill="#6b4a3a" {...O} />
      {/* дверь */}
      <rect x={620} y={870} width={320} height={420} fill="#b4513f" {...O} strokeWidth={7} />
      <rect x={660} y={910} width={240} height={250} fill={warm ? "#ffd873" : "#0e1330"} {...O} />
      {warm && <path d="M 660 1160 L 900 1160 L 1060 1330 L 500 1330 Z" fill="#ffd873" opacity={0.28 * pulse} />}
      <circle cx={900} cy={1100} r={12} fill="#e0b13a" {...O} strokeWidth={4} />
      <g transform="rotate(-5 780 1010)">
        <rect x={730} y={960} width={100} height={60} rx={6} fill="#fff7dc" {...O} strokeWidth={4} />
        <text x={780} y={1000} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={700} fontSize={26} fill="#a63d3d">FERMÉ</text>
      </g>
      {/* фонарь */}
      <path d="M 1000 720 L 1040 720 L 1040 760 L 1000 760 Z" fill="#2a2f3f" {...O} />
      <Cobbles y0={1290} y1={1930} base="#4b4f78" alt="#3c4066" />
      <rect x={0} y={1270} width={W} height={26} fill="#6b6a8a" {...O} />
    </g>
  );
};

export const BakeryInsideBack: React.FC<BgProps> = ({ time }) => {
  const fire = 0.8 + 0.2 * Math.sin(time * 11) + 0.1 * Math.sin(time * 23);
  return (
    <g>
      <rect x={0} y={0} width={W} height={1120} fill="#e6d3ae" />
      {/* плитка */}
      {Array.from({ length: 10 }, (_, r) =>
        Array.from({ length: 9 }, (_, c) => (
          <rect key={`${r}-${c}`} x={c * 125 - 20} y={460 + r * 70} width={120} height={64} rx={4} fill={(r + c) % 5 === 0 ? "#bfd9c7" : "#f6ecd2"} stroke="rgba(90,70,50,.3)" strokeWidth={3} />
        )),
      )}
      <rect x={0} y={0} width={W} height={450} fill="#9a6a45" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={`M ${i * 100} 0 L ${i * 100} 450`} stroke="rgba(60,30,10,.4)" strokeWidth={5} />
      ))}
      {/* окно */}
      <rect x={400} y={120} width={280} height={300} fill="#1b2146" {...O} strokeWidth={7} />
      <Stars time={time} x={410} y={130} w={260} h={140} count={9} seed={31} />
      <Moon x={560} y={220} r={32} time={time} />
      <path d="M 540 120 L 540 420 M 400 270 L 680 270" {...O} strokeWidth={6} />
      {/* полки */}
      <rect x={30} y={250} width={330} height={20} fill="#6b4329" {...O} />
      <rect x={30} y={430} width={330} height={20} fill="#6b4329" {...O} />
      {[50, 130, 210, 290].map((x, i) => (
        <g key={x}>
          <ellipse cx={x + 28} cy={238} rx={40} ry={16} fill="#e3a850" {...O} strokeWidth={4} />
          <ellipse cx={x + 28} cy={418} rx={34} ry={14} fill="#c98f52" {...O} strokeWidth={4} />
          {i % 2 === 0 && <path d={`M ${x + 8} 226 L ${x + 20} 214 M ${x + 30} 224 L ${x + 42} 212`} stroke="#a8662a" strokeWidth={4} strokeLinecap="round" />}
        </g>
      ))}
      <rect x={720} y={250} width={330} height={20} fill="#6b4329" {...O} />
      {[740, 830, 920].map((x) => (
        <rect key={x} x={x} y={150} width={70} height={100} rx={8} fill="#f3eadb" {...O} strokeWidth={4} />
      ))}
      {/* печь */}
      <g>
        <rect x={700} y={500} width={380} height={640} rx={20} fill="#8a4b38" {...O} strokeWidth={7} />
        {Array.from({ length: 7 }, (_, r) =>
          Array.from({ length: 4 }, (_, c) => (
            <rect key={`${r}-${c}`} x={710 + c * 94 + (r % 2) * 40} y={520 + r * 90} width={86} height={80} rx={4} fill="none" stroke="rgba(0,0,0,.25)" strokeWidth={3} />
          )),
        )}
        <path d="M 760 1130 L 760 800 Q 760 680 890 680 Q 1020 680 1020 800 L 1020 1130 Z" fill="#1a0d0a" {...O} strokeWidth={7} />
        <path d="M 790 1130 L 790 810 Q 790 712 890 712 Q 990 712 990 810 L 990 1130 Z" fill={`rgba(255,${120 + fire * 40},40,${0.65 + fire * 0.2})`} />
        {[820, 890, 950].map((x, i) => (
          <path key={x} d={`M ${x - 28} 1130 Q ${x - 40} ${1000 - fire * 30 - i * 10} ${x} ${900 - fire * 50} Q ${x + 40} ${1000 - fire * 30} ${x + 28} 1130 Z`} fill={i === 1 ? "#ffd24a" : "#ff8a2b"} opacity={0.95} />
        ))}
        <rect x={720} y={470} width={340} height={40} rx={10} fill="#5a2c20" {...O} />
        <path d="M 800 470 L 800 380 L 880 380 L 880 470" fill="#5a5a68" {...O} />
        <path d="M 760 1120 Q 890 1060 1020 1120" fill="none" stroke={`rgba(255,200,90,${0.2 * fire})`} strokeWidth={30} />
      </g>
      {/* лампы */}
      {[200, 560].map((x) => (
        <g key={x}>
          <path d={`M ${x} 0 L ${x} 120`} stroke="#1b1b24" strokeWidth={5} />
          <path d={`M ${x - 50} 190 Q ${x} 100 ${x + 50} 190 Z`} fill="#c9503f" {...O} />
          <circle cx={x} cy={196} r={14} fill="#fff2b3" />
          <ellipse cx={x} cy={210} rx={90} ry={26} fill="#fff2b3" opacity={0.14} />
        </g>
      ))}
      <Checker y0={1120} a="#e8dcc0" b="#6a8f77" />
      <ellipse cx={890} cy={1160} rx={260} ry={40} fill={`rgba(255,160,60,${0.25 * fire})`} />
    </g>
  );
};

export const BakeryInsideFront: React.FC<BgProps> = () => (
  <g>
    <rect x={-20} y={1500} width={1120} height={430} fill="#8a5b3a" {...O} strokeWidth={7} />
    <rect x={-20} y={1480} width={1120} height={40} fill="#c98f52" {...O} />
    <path d="M 120 1480 Q 120 1400 200 1400 L 330 1400 Q 400 1400 400 1480 Z" fill="#e3a850" {...O} />
    <path d="M 160 1400 L 330 1480" stroke="#a8662a" strokeWidth={5} />
    <rect x={700} y={1380} width={180} height={100} rx={10} fill="#3b4a5a" {...O} />
    <rect x={720} y={1396} width={140} height={34} rx={4} fill="#a8e0c0" stroke="#1b1b24" strokeWidth={3} />
  </g>
);

export const _bakeryW = W;
