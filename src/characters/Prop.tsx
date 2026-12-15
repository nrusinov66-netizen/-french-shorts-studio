import React from "react";
import type { HeldItem } from "../types";
import { LINE } from "./poses";

const S = { stroke: LINE, strokeWidth: 5, strokeLinejoin: "round", strokeLinecap: "round" } as const;

/** Предмет в руке. Начало координат — кисть. */
export const Prop: React.FC<{ item: HeldItem; time: number }> = ({ item, time }) => {
  switch (item) {
    case "baguette":
      return (
        <g transform="rotate(-28)">
          <rect x={-15} y={-150} width={30} height={200} rx={15} fill="#e3a850" {...S} />
          {[-110, -70, -30, 10].map((y) => (
            <path key={y} d={`M -9 ${y} L 9 ${y - 16}`} stroke="#a8662a" strokeWidth={5} strokeLinecap="round" />
          ))}
        </g>
      );
    case "note":
      return (
        <g transform="rotate(-10) translate(0 -46)">
          <rect x={-40} y={-50} width={80} height={100} rx={4} fill="#fff7dc" {...S} />
          {[-28, -10, 8, 26].map((y, i) => (
            <path key={y} d={`M -26 ${y} L ${i === 3 ? 4 : 26} ${y}`} stroke="#b02a2a" strokeWidth={5} strokeLinecap="round" />
          ))}
        </g>
      );
    case "key":
      return (
        <g transform="rotate(20) translate(0 -34)">
          <circle cx={0} cy={-28} r={22} fill="#e0b13a" {...S} />
          <circle cx={0} cy={-28} r={8} fill="#fff7dc" stroke={LINE} strokeWidth={4} />
          <rect x={-6} y={-8} width={12} height={62} rx={4} fill="#e0b13a" {...S} />
          <path d="M 6 30 L 22 30 L 22 40 L 6 40 M 6 46 L 18 46 L 18 54 L 6 54" fill="#e0b13a" {...S} strokeWidth={4} />
        </g>
      );
    case "phone": {
      const blink = Math.floor(time * 2) % 2 === 0;
      return (
        <g transform="rotate(8) translate(0 -42)">
          <rect x={-28} y={-48} width={56} height={96} rx={10} fill="#1d2433" {...S} />
          <rect x={-22} y={-40} width={44} height={78} rx={5} fill="#2b4a6b" />
          <circle cx={-10} cy={-30} r={5} fill={blink ? "#ff2b2b" : "#7a1a1a"} />
          <rect x={-2} y={-34} width={18} height={7} rx={3} fill="#cfe6ff" />
        </g>
      );
    }
    case "flashlight":
      return (
        <g transform="rotate(-70) translate(0 -20)">
          <path d="M -10 -70 L -110 -330 L 110 -330 L 10 -70 Z" fill="rgba(255,244,170,0.28)" />
          <rect x={-14} y={-72} width={28} height={92} rx={6} fill="#4b5563" {...S} />
          <rect x={-20} y={-90} width={40} height={24} rx={6} fill="#f5d34a" {...S} />
        </g>
      );
    case "rolling_pin":
      return (
        <g transform="rotate(75)">
          <rect x={-70} y={-16} width={140} height={32} rx={14} fill="#c98f52" {...S} />
          <rect x={-100} y={-8} width={34} height={16} rx={7} fill="#a56a35" {...S} />
          <rect x={66} y={-8} width={34} height={16} rx={7} fill="#a56a35" {...S} />
        </g>
      );
    case "hammer":
      return (
        <g transform="rotate(-18) translate(0 -20)">
          <rect x={-8} y={-130} width={16} height={190} rx={6} fill="#8a5b3a" {...S} />
          <rect x={-46} y={-170} width={92} height={46} rx={8} fill="#6b7280" {...S} />
          <rect x={-46} y={-170} width={26} height={46} rx={8} fill="#4b5563" {...S} />
          <circle cx={30} cy={-150} r={5} fill="#8b1a1a" />
          <circle cx={-2} cy={-110} r={4} fill="#8b1a1a" />
        </g>
      );
    case "handcuffs":
      return (
        <g transform="translate(0 -26)">
          <circle cx={-22} cy={0} r={20} fill="none" stroke={LINE} strokeWidth={13} />
          <circle cx={-22} cy={0} r={20} fill="none" stroke="#c9d1d9" strokeWidth={6} />
          <circle cx={26} cy={14} r={20} fill="none" stroke={LINE} strokeWidth={13} />
          <circle cx={26} cy={14} r={20} fill="none" stroke="#c9d1d9" strokeWidth={6} />
          <path d="M -6 6 L 10 10" stroke={LINE} strokeWidth={6} />
        </g>
      );
    default:
      return null;
  }
};
