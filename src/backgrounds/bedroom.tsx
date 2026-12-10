import React from "react";
import { O, Planks, Moon, Stars, W, type BgProps } from "./shared";

export const BedroomBack: React.FC<BgProps> = ({ time }) => {
  const colon = Math.floor(time * 2) % 2 === 0;
  return (
    <g>
      <defs>
        <linearGradient id="bd-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#38477e" />
          <stop offset="1" stopColor="#27315f" />
        </linearGradient>
        <linearGradient id="bd-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d1440" />
          <stop offset="1" stopColor="#35407f" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={1150} fill="url(#bd-wall)" />
      {Array.from({ length: 11 }, (_, i) => (
        <rect key={i} x={i * 100} y={0} width={50} height={1150} fill="rgba(255,255,255,0.035)" />
      ))}
      <path d="M 0 960 L 1080 960" stroke="rgba(0,0,0,.35)" strokeWidth={4} />
      <rect x={0} y={960} width={W} height={190} fill="#2d3868" />
      <Planks y0={1130} base="#6a4636" line="#4a2e22" />
      {/* окно */}
      <g>
        <rect x={430} y={190} width={420} height={560} rx={8} fill="url(#bd-sky)" {...O} strokeWidth={8} />
        <Stars time={time} x={440} y={200} w={400} h={400} count={26} seed={4} />
        <Moon x={700} y={340} r={62} time={time} />
        <path d="M 640 750 L 640 190 M 430 470 L 850 470" {...O} strokeWidth={8} />
        <rect x={415} y={740} width={450} height={26} rx={6} fill="#8a5b3a" {...O} />
        <path d="M 380 160 Q 440 400 400 790 L 500 790 Q 470 400 520 160 Z" fill="#c9505f" {...O} />
        <path d="M 900 160 Q 840 400 880 790 L 780 790 Q 810 400 760 160 Z" fill="#c9505f" {...O} />
        <rect x={360} y={140} width={580} height={22} rx={10} fill="#8a5b3a" {...O} />
      </g>
      {/* постер */}
      <g transform="rotate(-4 160 380)">
        <rect x={70} y={260} width={180} height={240} fill="#f3e3b0" {...O} />
        <circle cx={160} cy={350} r={46} fill="#e7653f" {...O} />
        <path d="M 90 470 L 140 400 L 180 450 L 210 410 L 240 470 Z" fill="#3b7a63" {...O} />
      </g>
      {/* спинка кровати */}
      <rect x={110} y={640} width={860} height={540} rx={50} fill="#7c4a37" {...O} strokeWidth={7} />
      <rect x={150} y={690} width={780} height={420} rx={34} fill="#935a43" stroke="rgba(0,0,0,.3)" strokeWidth={4} />
      <ellipse cx={420} cy={1010} rx={150} ry={64} fill="#f2ede0" {...O} />
      <ellipse cx={680} cy={1010} rx={150} ry={64} fill="#f2ede0" {...O} />
      {/* тумбочка с часами */}
      <g>
        <rect x={-30} y={900} width={230} height={290} rx={12} fill="#8a5b3a" {...O} />
        <rect x={0} y={950} width={170} height={100} rx={8} fill="#6b4329" {...O} />
        <circle cx={85} cy={1000} r={8} fill="#e0b13a" stroke="#1b1b24" strokeWidth={3} />
        <rect x={-6} y={790} width={190} height={112} rx={16} fill="#1a1a22" {...O} />
        <rect x={6} y={802} width={166} height={88} rx={8} fill="#2a0c10" />
        <text x={89} y={870} textAnchor="middle" fontFamily="'DejaVu Sans Mono', 'Courier New', monospace" fontWeight={700} fontSize={64} fill="#ff2f3f" style={{ filter: "drop-shadow(0 0 8px #ff2f3f)" }}>
          3<tspan fill={colon ? "#ff2f3f" : "#4a1218"}>:</tspan>07
        </text>
      </g>
      {/* лампа */}
      <path d="M 40 790 L 40 740 M 0 740 L 80 740 L 62 690 L 18 690 Z" fill="#f2c14a" {...O} />
    </g>
  );
};

export const BedroomFront: React.FC<BgProps> = () => (
  <g>
    <path d="M 70 1190 Q 90 1080 260 1074 Q 540 1040 820 1074 Q 1000 1086 1010 1190 L 1030 1420 Q 540 1480 50 1420 Z" fill="#3f9d93" {...O} strokeWidth={7} />
    <path d="M 70 1190 Q 540 1150 1010 1190" fill="none" stroke="#e8f3ea" strokeWidth={34} strokeLinecap="round" opacity={0.9} />
    <path d="M 70 1190 Q 540 1150 1010 1190" fill="none" {...O} />
    {[200, 380, 560, 740, 900].map((x, i) => (
      <circle key={x} cx={x} cy={1290 + (i % 2) * 40} r={22} fill="#8fd6c9" stroke="rgba(0,0,0,.3)" strokeWidth={3} />
    ))}
    <path d="M 300 1220 Q 340 1320 300 1410 M 700 1220 Q 740 1330 710 1420" fill="none" stroke="rgba(0,0,0,.28)" strokeWidth={5} />
  </g>
);
