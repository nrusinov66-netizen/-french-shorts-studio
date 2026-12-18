import React from "react";
import type { BgProps } from "./shared";
import { O, W, H, Planks } from "./shared";

const has = (fx: string[], n: string) => fx.includes(n);

/** Гостиная с обеденным столом. Флаги: day (дневной свет), dinner (накрытый стол), tv (мерцание телевизора), gifts (гора подарков), castle (картонный замок), lamp_off. */
export const LivingRoomBack: React.FC<BgProps> = ({ time, fx }) => {
  const day = has(fx, "day");
  const tv = has(fx, "tv");
  const flick = 0.55 + 0.25 * Math.sin(time * 9) * Math.sin(time * 3.1);
  return (
    <g>
      <rect x={0} y={0} width={W} height={1130} fill={day ? "#f2dfb8" : "#4a2f3a"} />
      {Array.from({ length: 11 }, (_, i) => (
        <rect key={i} x={i * 100} y={0} width={50} height={1130} fill="rgba(255,255,255,0.05)" />
      ))}
      <rect x={0} y={1040} width={W} height={90} fill={day ? "#d9c08e" : "#3a2330"} />
      <Planks y0={1130} base={day ? "#b98b5e" : "#5a3a33"} line={day ? "#8f6743" : "#3b231f"} />
      {/* окно */}
      <g>
        <rect x={660} y={190} width={340} height={470} rx={8} fill={day ? "#bfe6ff" : "#141c4a"} {...O} strokeWidth={8} />
        <path d="M 830 190 L 830 660 M 660 425 L 1000 425" {...O} strokeWidth={8} />
        {!day && <circle cx={900} cy={300} r={36} fill="#fff6c8" opacity={0.9} />}
        <path d="M 640 170 Q 690 380 660 700 L 740 700 Q 720 380 760 170 Z" fill={day ? "#f08a5d" : "#8c3a4a"} {...O} />
      </g>
      {/* картина */}
      <g>
        <rect x={90} y={250} width={230} height={170} fill="#f3e3b0" {...O} />
        <path d="M 110 400 L 170 320 L 220 380 L 260 330 L 300 400 Z" fill="#4f8a68" {...O} />
        <circle cx={250} cy={300} r={22} fill="#e7653f" {...O} />
      </g>
      {/* диван слева */}
      <g>
        <rect x={20} y={760} width={430} height={230} rx={40} fill={day ? "#c0623f" : "#7b3b49"} {...O} strokeWidth={7} />
        <rect x={20} y={900} width={430} height={150} rx={30} fill={day ? "#d4744f" : "#8c4757"} {...O} strokeWidth={7} />
        <rect x={50} y={800} width={110} height={110} rx={26} fill={day ? "#f3d27a" : "#c79b5a"} {...O} />
      </g>
      {/* телевизор */}
      {tv && (
        <g>
          <rect x={560} y={540} width={320} height={200} rx={12} fill="#15151d" {...O} />
          <rect x={578} y={556} width={284} height={168} rx={6} fill="#9fc7ff" opacity={flick} />
          <path d="M 0 0 L -60 900 L 1140 900 L 1080 0 Z" transform="translate(0,0)" fill="#9fc7ff" opacity={0.03 * flick} />
        </g>
      )}
      {/* стол */}
      <g>
        <rect x={470} y={1000} width={560} height={40} rx={14} fill="#8a5b3a" {...O} strokeWidth={6} />
        <rect x={500} y={1040} width={30} height={170} fill="#6d4429" {...O} />
        <rect x={970} y={1040} width={30} height={170} fill="#6d4429" {...O} />
        {has(fx, "dinner") && (
          <g>
            {[560, 760, 940].map((x) => (
              <g key={x}>
                <ellipse cx={x} cy={992} rx={58} ry={14} fill="#f2ede0" {...O} strokeWidth={4} />
                <ellipse cx={x} cy={990} rx={32} ry={7} fill="#e9cf8a" />
              </g>
            ))}
            <rect x={740} y={940} width={40} height={54} rx={10} fill="#d6c27a" {...O} strokeWidth={4} />
            <path d="M 748 940 Q 760 900 772 940" fill="none" stroke="#ffd873" strokeWidth={6} />
          </g>
        )}
      </g>
      {/* подарки */}
      {has(fx, "gifts") && (
        <g>
          {[
            [80, 1190, 220, 190, "#e04b5a"],
            [270, 1250, 180, 150, "#4aa3d6"],
            [420, 1130, 200, 220, "#f2b84b"],
            [610, 1260, 170, 140, "#7bd88f"],
            [740, 1170, 210, 200, "#9b6bd6"],
            [150, 1060, 170, 150, "#4aa3d6"],
            [640, 1080, 160, 130, "#e04b5a"],
          ].map(([x, y, w, h, c], i) => (
            <g key={i}>
              <rect x={x as number} y={y as number} width={w as number} height={h as number} rx={10} fill={c as string} {...O} />
              <rect x={(x as number) + (w as number) / 2 - 12} y={y as number} width={24} height={h as number} fill="#fff6c8" opacity={0.9} />
              <path d={`M ${(x as number) + (w as number) / 2} ${y} q -40 -50 -10 -50 q 30 0 10 50 q 40 -50 10 -50 q -30 0 -10 50`} fill="#fff6c8" {...O} strokeWidth={4} />
            </g>
          ))}
        </g>
      )}
      {/* картонный замок */}
      {has(fx, "castle") && (
        <g>
          <rect x={560} y={1090} width={360} height={260} fill="#c99a62" {...O} strokeWidth={7} />
          {[560, 650, 740, 830].map((x) => (
            <rect key={x} x={x} y={1050} width={60} height={50} fill="#c99a62" {...O} strokeWidth={6} />
          ))}
          <rect x={700} y={1220} width={80} height={130} rx={36} fill="#5a3a22" {...O} />
          <rect x={580} y={1130} width={50} height={70} rx={10} fill="#ffd873" {...O} strokeWidth={5} />
          <path d="M 860 1050 L 860 980 L 920 1005 L 860 1020" fill="#e04b5a" {...O} strokeWidth={5} />
        </g>
      )}
      <rect x={0} y={0} width={W} height={H} fill={day ? "rgba(255,230,160,0.10)" : "rgba(10,5,25,0.18)"} />
    </g>
  );
};

/** Лист с рисунком ребёнка. Флаги: star (золотая звезда + «Bravo»), cross (серый крест — критика). */
export const DrawingBack: React.FC<BgProps> = ({ time, fx }) => {
  const star = has(fx, "star");
  const cross = has(fx, "cross");
  return (
    <g>
      <rect x={0} y={0} width={W} height={H} fill={cross ? "#3a3a44" : "#c98a54"} />
      <g transform="rotate(-3 540 900)">
        <rect x={110} y={300} width={860} height={1240} fill="#fbf6e6" {...O} strokeWidth={8} />
        {/* дом, солнце, три человечка */}
        <rect x={290} y={900} width={320} height={260} fill="#e9a35a" {...O} />
        <path d="M 270 900 L 450 740 L 630 900 Z" fill="#d8503f" {...O} />
        <rect x={420} y={1020} width={70} height={140} fill="#7a4b2a" {...O} />
        <circle cx={800} cy={480} r={90} fill="#ffd34a" {...O} />
        {[700, 760, 830].map((x, i) => (
          <g key={x}>
            <circle cx={x} cy={1010 + i * 6} r={22} fill="#fff" {...O} strokeWidth={4} />
            <path d={`M ${x} ${1032 + i * 6} L ${x} ${1110 + i * 6} M ${x - 30} ${1060 + i * 6} L ${x + 30} ${1060 + i * 6} M ${x} ${1110 + i * 6} L ${x - 24} ${1160 + i * 6} M ${x} ${1110 + i * 6} L ${x + 24} ${1160 + i * 6}`} stroke="#222" strokeWidth={6} strokeLinecap="round" />
          </g>
        ))}
        <path d="M 120 1240 Q 540 1200 960 1250" stroke="#4aa36b" strokeWidth={12} fill="none" />
      </g>
      {star && (
        <g transform={`translate(760 520) scale(${1 + 0.05 * Math.sin(time * 5)})`}>
          <path d="M 0 -130 L 38 -40 L 135 -34 L 60 28 L 84 124 L 0 72 L -84 124 L -60 28 L -135 -34 L -38 -40 Z" fill="#ffd34a" {...O} strokeWidth={7} />
        </g>
      )}
      {cross && (
        <g>
          <path d="M 220 400 L 900 1400 M 900 400 L 220 1400" stroke="#8d8d99" strokeWidth={48} strokeLinecap="round" opacity={0.85} />
        </g>
      )}
    </g>
  );
};

/** Настенный календарь и часы. Флаги: hours (часы крупно, стрелки бегут), cal (календарь с обведённой средой). */
export const CalendarBack: React.FC<BgProps> = ({ time, fx }) => {
  const hours = has(fx, "hours");
  const ang = time * 120;
  return (
    <g>
      <rect x={0} y={0} width={W} height={H} fill="#f2dfb8" />
      <rect x={0} y={0} width={W} height={H} fill="rgba(255,200,120,0.12)" />
      {hours ? (
        <g transform="translate(540 820)">
          <circle r={380} fill="#fff8e6" {...O} strokeWidth={14} />
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x={-6} y={-350} width={12} height={i % 3 === 0 ? 56 : 30} fill="#2a2018" transform={`rotate(${i * 30})`} />
          ))}
          <path d="M 0 0 L 0 -240" stroke="#2a2018" strokeWidth={22} strokeLinecap="round" transform={`rotate(${ang / 12})`} />
          <path d="M 0 0 L 0 -320" stroke="#c43c3c" strokeWidth={12} strokeLinecap="round" transform={`rotate(${ang})`} />
          <circle r={20} fill="#2a2018" />
        </g>
      ) : (
        <g>
          <rect x={160} y={260} width={760} height={1100} rx={14} fill="#fffdf4" {...O} strokeWidth={8} />
          <rect x={160} y={260} width={760} height={170} rx={14} fill="#d8503f" {...O} strokeWidth={8} />
          {Array.from({ length: 28 }, (_, i) => {
            const cx = 230 + (i % 7) * 100;
            const cy = 520 + Math.floor(i / 7) * 150;
            const wed = i % 7 === 2;
            return (
              <g key={i}>
                {wed && <circle cx={cx} cy={cy} r={Math.min(60, 20 + time * 90)} fill="none" stroke="#e03a3a" strokeWidth={10} />}
                <text x={cx} y={cy + 14} textAnchor="middle" fontSize={44} fontFamily="Arial" fill="#2a2018" fontWeight={700}>{i + 1}</text>
              </g>
            );
          })}
          <text x={540} y={375} textAnchor="middle" fontSize={96} fontFamily="Arial" fill="#fff" fontWeight={900}>MERCREDI</text>
        </g>
      )}
    </g>
  );
};
