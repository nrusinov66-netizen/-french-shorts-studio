import React from "react";
import { O, W, H, Stars, Moon, Planks, type BgProps } from "./shared";
import { hash } from "../engine/anim";

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const has = (fx: string[], n: string) => fx.includes(n);

/** Фасад дома напротив: ночь, окна, в центральном окне силуэт с молотком (если нет флага lights_off). */
export const BuildingNightBack: React.FC<BgProps> = ({ time, fx }) => {
  const off = has(fx, "lights_off");
  const swing = Math.sin(time * 3.4);
  const arm = -70 + swing * 28; // угол руки с молотком
  return (
    <g>
      <defs>
        <linearGradient id="bn-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a0f33" />
          <stop offset="1" stopColor="#24306a" />
        </linearGradient>
        <linearGradient id="bn-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b2f4a" />
          <stop offset="1" stopColor="#2a2238" />
        </linearGradient>
        <radialGradient id="bn-glow" cx="50%" cy="50%" r="60%">
          <stop offset="0" stopColor="#ffd27a" stopOpacity={0.55} />
          <stop offset="1" stopColor="#ffd27a" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="url(#bn-sky)" />
      <Stars time={time} x={0} y={0} w={W} h={260} count={22} seed={9} />
      <Moon x={900} y={150} r={46} time={time} />
      {/* стена дома */}
      <rect x={0} y={250} width={W} height={1670} fill="url(#bn-wall)" {...O} strokeWidth={6} />
      {Array.from({ length: 16 }, (_, r) =>
        Array.from({ length: 6 }, (_, c) => (
          <rect key={`${r}-${c}`} x={(r % 2) * 90 + c * 180 - 40} y={290 + r * 100} width={170} height={44} fill="rgba(255,255,255,0.025)" />
        )),
      )}
      {/* ряды окон */}
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2].map((c) => {
          const cx = 90 + c * 330;
          const cy = 330 + r * 380;
          const hero = r === 1 && c === 1;
          const on = !hero && hash(r * 9 + c + 3) > 0.6;
          const wx = cx;
          const wy = cy;
          if (hero) return null;
          return (
            <g key={`${r}-${c}`}>
              <rect x={wx} y={wy} width={220} height={260} fill={on ? "#e9c570" : "#141a3d"} {...O} strokeWidth={5} />
              <path d={`M ${wx + 110} ${wy} L ${wx + 110} ${wy + 260} M ${wx} ${wy + 130} L ${wx + 220} ${wy + 130}`} stroke="#1b1b24" strokeWidth={4} />
              <rect x={wx - 14} y={wy + 260} width={248} height={16} fill="#4a4568" {...O} strokeWidth={4} />
            </g>
          );
        }),
      )}
      {/* окно убийцы */}
      <g>
        <circle cx={540} cy={820} r={420} fill="url(#bn-glow)" opacity={off ? 0 : 1} />
        <rect x={400} y={710} width={280} height={340} fill={off ? "#0d1230" : "#ffd27a"} {...O} strokeWidth={7} />
        {!off && (
          <g>
            {/* силуэт: тело, голова, рука с молотком */}
            <path d="M 470 1050 L 480 880 Q 540 840 600 880 L 610 1050 Z" fill="#0c0a14" />
            <circle cx={540} cy={836} r={36} fill="#0c0a14" />
            <g transform={`translate(590 880) rotate(${arm})`}>
              <rect x={-9} y={-130} width={18} height={130} rx={6} fill="#0c0a14" />
              <rect x={-44} y={-176} width={88} height={52} rx={8} fill="#0c0a14" />
            </g>
            {/* брызги на стекле */}
            {[[430, 740, 90], [470, 760, 150], [620, 730, 70], [650, 770, 120]].map(([x, y, l], i) => (
              <path key={i} d={`M ${x} ${y} L ${x + 4} ${y + l}`} stroke="#9b1c1c" strokeWidth={9} strokeLinecap="round" opacity={0.88} />
            ))}
            <circle cx={452} cy={790} r={14} fill="#9b1c1c" opacity={0.85} />
            <circle cx={640} cy={820} r={10} fill="#9b1c1c" opacity={0.85} />
          </g>
        )}
        <path d="M 540 710 L 540 1050 M 400 880 L 680 880" stroke="#1b1b24" strokeWidth={5} opacity={off ? 1 : 0.6} />
        <rect x={386} y={1050} width={308} height={18} fill="#4a4568" {...O} strokeWidth={4} />
      </g>
      {/* водосточная труба и карниз */}
      <rect x={1010} y={250} width={26} height={1670} fill="#4a4568" {...O} strokeWidth={4} />
      <rect x={0} y={230} width={W} height={36} fill="#52486e" {...O} strokeWidth={5} />
    </g>
  );
};

/** Лестничная клетка: лампы-минутерия загораются по этажам, индикатор этажа, тень поднимающегося человека. */
/** Моменты (сек. сцены), когда загорается лампа очередного этажа: «Premier étage», «Deuxième», «Il monte». */
const STAIR_T = [3.3, 4.2, 5.6];

export const StairwellBack: React.FC<BgProps> = ({ time }) => {
  const lampOn = (k: number) => time >= STAIR_T[k];
  const floorNum = [0, 1, 2].filter((k) => lampOn(k)).length;
  const floor = floorNum === 0 ? "RC" : String(floorNum);
  const prog = clamp((time - 0.6) / 10);
  return (
    <g>
      <defs>
        <linearGradient id="sw-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4d5a54" />
          <stop offset="1" stopColor="#2f3a36" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="url(#sw-wall)" />
      <rect x={0} y={0} width={W} height={H} fill="#07070f" opacity={0.28 + (lampOn(2) ? 0 : 0.12)} />
      {/* пролёты */}
      <path d="M 0 1300 L 760 1300 L 1080 960 L 1080 1040 L 760 1380 L 0 1380 Z" fill="#6b6f76" {...O} />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M ${190 + i * 100} ${1300 - i * 38} L ${190 + i * 100} ${1380 - i * 38}`} stroke="#1b1b24" strokeWidth={4} />
      ))}
      {/* перила */}
      <path d="M 0 1180 L 760 1180 L 1080 840" fill="none" stroke="#2a2f39" strokeWidth={14} strokeLinecap="round" />
      {Array.from({ length: 14 }, (_, i) => {
        const x = i * 54;
        const y = x < 760 ? 1180 : 1180 - (x - 760) * 1.06;
        return <path key={i} d={`M ${x} ${y} L ${x} ${y + 110}`} stroke="#2a2f39" strokeWidth={7} />;
      })}
      {/* пол и плинтус */}
      <rect x={0} y={1380} width={W} height={540} fill="#383d44" {...O} strokeWidth={6} />
      {/* лампы */}
      {[0, 1, 2, 3].map((k) => {
        const on = k === 0 ? time >= 0.2 : lampOn(k - 1);
        const x = 180 + k * 230;
        return (
          <g key={k}>
            {on && <ellipse cx={x} cy={300} rx={190} ry={520} fill="#fff1b0" opacity={0.16} />}
            <rect x={x - 70} y={110} width={140} height={34} rx={10} fill={on ? "#fff3b8" : "#3b3f4a"} {...O} strokeWidth={4} />
          </g>
        );
      })}
      {/* табличка этажа */}
      <g>
        <rect x={420} y={420} width={240} height={190} rx={18} fill="#1b222b" {...O} strokeWidth={6} />
        <text x={540} y={560} textAnchor="middle" fontFamily="'DejaVu Sans Mono', monospace" fontWeight={900} fontSize={floor === "RC" ? 110 : 130} fill="#ff3b3b" style={{ filter: "drop-shadow(0 0 10px rgba(255,60,60,.8))" }}>
          {floor}
        </text>
        <text x={540} y={470} textAnchor="middle" fontFamily="Arial Black, sans-serif" fontSize={34} fill="#cfd6ff">ÉTAGE</text>
      </g>
      {/* дверь квартиры на этаже 4 (в конце) */}
      <rect x={760} y={520} width={220} height={430} fill="#7a5a3c" {...O} strokeWidth={6} />
      <circle cx={940} cy={760} r={10} fill="#e0b13a" {...O} strokeWidth={3} />
      {/* тень идущего человека */}
      <g opacity={0.9} transform={`translate(${60 + prog * 620} ${1300 - prog * 340})`}>
        <ellipse cx={0} cy={110} rx={50} ry={12} fill="rgba(0,0,0,.35)" />
        <path d="M -26 100 L -20 -20 Q 0 -40 20 -20 L 26 100 Z" fill="#0b0a12" />
        <circle cx={0} cy={-52} r={30} fill="#0b0a12" />
        <rect x={20} y={-4} width={10} height={72} rx={4} fill="#0b0a12" transform="rotate(-18 24 -4)" />
        <rect x={34} y={42} width={8} height={36} rx={3} fill="#0b0a12" transform="rotate(-18 38 42)" />
      </g>
    </g>
  );
};

/** Входная дверь квартиры крупно: замок, глазок, ручка (cracked — трещины, handle_off — ручка выпала). */
export const DoorCloseBack: React.FC<BgProps> = ({ time, fx }) => {
  const cracked = has(fx, "cracked");
  const off = has(fx, "handle_off");
  const turn = has(fx, "handle_turn");
  // Два нажатия ручки на 1,3 с и 2,3 с сцены («Une fois. Deux fois.»), плавно вниз и обратно.
  const pressAt = (t0: number) => Math.max(0, Math.sin(clamp((time - t0) / 0.4) * Math.PI));
  const tilt = turn ? 30 * Math.max(pressAt(1.3), pressAt(2.3)) : 0;
  // handle_off: удар в 0,15 с, ручка выпадает около 0,9 с и падает на пол.
  const fall = clamp((time - 0.9) / 0.4);
  return (
    <g>
      <rect x={0} y={0} width={W} height={H} fill="#242638" />
      <rect x={0} y={0} width={W} height={H} fill="rgba(0,0,0,.18)" />
      {/* дверная коробка и полотно */}
      <rect x={150} y={120} width={780} height={1500} fill="#3d2f2b" {...O} strokeWidth={8} />
      <rect x={190} y={160} width={700} height={1460} fill="#8a5b3a" {...O} strokeWidth={6} />
      {[[250, 230, 280, 520], [550, 230, 280, 520], [250, 800, 280, 640], [550, 800, 280, 640]].map(([x, y, w, h], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} rx={10} fill="#7a4d30" stroke="#4a2c1a" strokeWidth={5} />
      ))}
      {/* глазок */}
      <g>
        <circle cx={540} cy={420} r={34} fill="#d8c27a" {...O} strokeWidth={6} />
        <circle cx={540} cy={420} r={17} fill="#0d1230" stroke="#1b1b24" strokeWidth={4} />
        <circle cx={534} cy={414} r={5} fill="#cfe6ff" opacity={0.8} />
      </g>
      {/* замок и засов */}
      <g>
        <rect x={730} y={780} width={110} height={150} rx={14} fill="#c9a23a" {...O} strokeWidth={6} />
        <circle cx={785} cy={835} r={22} fill="#1b1b24" />
        <rect x={776} y={835} width={18} height={44} rx={6} fill="#1b1b24" />
        <rect x={700} y={990} width={150} height={44} rx={10} fill="#c9a23a" {...O} strokeWidth={6} />
        <circle cx={850} cy={1012} r={10} fill="#8a6c1c" />
      </g>
      {/* ручка */}
      {(!off || fall < 1) && (
        <g transform={off ? `translate(${780 - 80 * fall} ${1180 + 380 * fall * fall}) rotate(${-12 * fall})` : `translate(780 1180) rotate(${tilt})`}>
          <circle cx={0} cy={0} r={34} fill="#c9a23a" {...O} strokeWidth={6} />
          <rect x={-120} y={-14} width={150} height={28} rx={14} fill="#d9b84a" {...O} strokeWidth={6} />
        </g>
      )}
      {off && fall > 0 && (
        <g>
          <circle cx={780} cy={1180} r={30} fill="#1b1b24" />
          <path d="M 780 1180 L 790 1210" stroke="#5a3a20" strokeWidth={10} />
        </g>
      )}
      {off && fall >= 1 && (
        <g transform="translate(700 1560) rotate(-12)">
          <circle cx={0} cy={0} r={34} fill="#c9a23a" {...O} strokeWidth={6} />
          <rect x={-120} y={-14} width={150} height={28} rx={14} fill="#d9b84a" {...O} strokeWidth={6} />
        </g>
      )}
      {/* трещины */}
      {cracked && (
        <g stroke="#1b1b24" strokeWidth={6} fill="none" strokeLinecap="round">
          <path d="M 780 1180 L 700 1090 L 720 1010 L 640 930 L 660 840" />
          <path d="M 700 1090 L 600 1110 L 560 1200" />
          <path d="M 640 930 L 560 920 L 500 860" />
          <path d="M 780 1180 L 840 1270 L 810 1350" />
        </g>
      )}
      {/* щель под дверью и свет коридора */}
      <rect x={190} y={1600} width={700} height={26} fill="#ffe9a8" opacity={0.7} />
      <rect x={0} y={1620} width={W} height={300} fill="#2d2630" {...O} strokeWidth={6} />
      {Math.floor(time * 1.3) % 5 === 0 && <rect x={190} y={1600} width={700} height={26} fill="#0b0a12" opacity={0.7} />}
    </g>
  );
};

/** Экран телефона (вставка): звонок в 17 или «Appel terminé» (флаг call_ended). */
export const PhoneScreenBack: React.FC<BgProps> = ({ time, fx, clock, eta }) => {
  const ended = has(fx, "call_ended");
  const sec = Math.floor(clock ?? time);
  const etaText = eta === null || eta === undefined ? "≈ 12 min" : `${String(Math.floor(eta / 60)).padStart(2, "0")}:${String(Math.floor(eta) % 60).padStart(2, "0")}`;
  const mm = String(Math.floor(sec / 60)).padStart(2, "0");
  const ss = String(sec % 60).padStart(2, "0");
  const blink = Math.floor(time * 2) % 2 === 0;
  return (
    <g>
      <rect x={0} y={0} width={W} height={H} fill="#0b0b18" />
      <rect x={0} y={0} width={W} height={H} fill="rgba(60,60,120,.12)" />
      <g transform="translate(0 -120)">
      <rect x={200} y={260} width={680} height={1240} rx={70} fill="#161a28" {...O} strokeWidth={10} />
      <rect x={236} y={310} width={608} height={1140} rx={44} fill={ended ? "#2a0d12" : "#0f2438"} />
      <circle cx={540} cy={330} r={9} fill="#05060c" />
      <text x={540} y={600} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={170} fill="#fff">17</text>
      <text x={540} y={690} textAnchor="middle" fontFamily="Arial, sans-serif" fontSize={44} fill="#9fc3e8">Police secours</text>
      <text x={540} y={800} textAnchor="middle" fontFamily="'DejaVu Sans Mono', monospace" fontSize={78} fill={ended ? "#ff5a5a" : "#7dffa8"}>
        {ended ? "Appel terminé" : `${mm}:${ss}`}
      </text>
      {!ended && (
        <g>
          <text x={540} y={900} textAnchor="middle" fontFamily="Arial, sans-serif" fontSize={40} fill="#cfe6ff" opacity={blink ? 1 : 0.5}>Appel en cours</text>
          <rect x={290} y={980} width={500} height={150} rx={26} fill="#102f4a" stroke="#2c7fb8" strokeWidth={4} />
          <text x={540} y={1040} textAnchor="middle" fontFamily="Arial, sans-serif" fontSize={36} fill="#cfe6ff">Patrouille en route</text>
          <text x={540} y={1100} textAnchor="middle" fontFamily="'DejaVu Sans Mono', monospace" fontWeight={900} fontSize={50} fill="#ffd75a">{etaText}</text>
        </g>
      )}
      <circle cx={540} cy={1330} r={58} fill={ended ? "#3a1a1f" : "#c62828"} {...O} strokeWidth={5} />
      <path d="M 510 1335 Q 540 1305 570 1335" stroke="#fff" strokeWidth={9} fill="none" strokeLinecap="round" transform="rotate(135 540 1330)" />
      </g>
    </g>
  );
};

/** Комната Jade (общий план): кровать слева, окно, шкаф справа; персонажи стоят на полу перед всем этим. */
export const BedroomWideBack: React.FC<BgProps> = ({ time }) => (
  <g>
    <defs>
      <linearGradient id="bw-wall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#323f73" />
        <stop offset="1" stopColor="#242c58" />
      </linearGradient>
      <linearGradient id="bw-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0d1440" />
        <stop offset="1" stopColor="#35407f" />
      </linearGradient>
    </defs>
    <rect x={0} y={0} width={W} height={1130} fill="url(#bw-wall)" />
    {Array.from({ length: 11 }, (_, i) => (
      <rect key={i} x={i * 100} y={0} width={50} height={1130} fill="rgba(255,255,255,0.03)" />
    ))}
    <rect x={0} y={940} width={W} height={190} fill="#29335f" />
    <path d="M 0 940 L 1080 940" stroke="rgba(0,0,0,.35)" strokeWidth={4} />
    <Planks y0={1130} base="#6a4636" line="#4a2e22" />
    {/* окно */}
    <g>
      <rect x={250} y={190} width={400} height={500} rx={8} fill="url(#bw-sky)" {...O} strokeWidth={8} />
      <Stars time={time} x={260} y={200} w={380} h={360} count={22} seed={6} />
      <Moon x={520} y={330} r={58} time={time} />
      <path d="M 450 690 L 450 190 M 250 440 L 650 440" {...O} strokeWidth={8} />
      <rect x={236} y={680} width={428} height={24} rx={6} fill="#8a5b3a" {...O} />
      <path d="M 210 160 Q 270 380 230 720 L 330 720 Q 300 380 340 160 Z" fill="#c9505f" {...O} />
      <path d="M 690 160 Q 630 380 670 720 L 570 720 Q 600 380 560 160 Z" fill="#c9505f" {...O} />
      <rect x={196} y={138} width={508} height={22} rx={10} fill="#8a5b3a" {...O} />
      {/* лунный свет на полу */}
      <path d="M 300 1130 L 600 1130 L 700 1500 L 160 1500 Z" fill="#cfe0ff" opacity={0.06} />
    </g>
    {/* постер */}
    <g transform="rotate(-4 120 380)">
      <rect x={40} y={260} width={150} height={200} fill="#f3e3b0" {...O} />
      <circle cx={115} cy={335} r={38} fill="#e7653f" {...O} />
      <path d="M 56 436 L 98 380 L 130 420 L 154 388 L 176 436 Z" fill="#3b7a63" {...O} />
    </g>
    {/* кровать (вид с изножья, у задней стены) */}
    <g>
      <rect x={10} y={760} width={500} height={110} rx={30} fill="#7c4a37" {...O} strokeWidth={7} />
      <rect x={30} y={840} width={460} height={340} rx={26} fill="#3f9d93" {...O} strokeWidth={7} />
      <path d="M 30 900 Q 260 870 490 900" fill="none" stroke="#e8f3ea" strokeWidth={30} strokeLinecap="round" opacity={0.9} />
      <ellipse cx={140} cy={830} rx={85} ry={36} fill="#f2ede0" {...O} />
      <ellipse cx={370} cy={830} rx={85} ry={36} fill="#f2ede0" {...O} />
      {[110, 230, 350, 440].map((x, i) => (
        <circle key={x} cx={x} cy={1010 + (i % 2) * 50} r={20} fill="#8fd6c9" stroke="rgba(0,0,0,.3)" strokeWidth={3} />
      ))}
      <rect x={20} y={1170} width={20} height={50} fill="#5a3526" {...O} strokeWidth={4} />
      <rect x={470} y={1170} width={20} height={50} fill="#5a3526" {...O} strokeWidth={4} />
    </g>
    {/* шкаф (placard) */}
    <g>
      <rect x={690} y={300} width={370} height={920} rx={14} fill="#7a5238" {...O} strokeWidth={8} />
      <rect x={712} y={324} width={158} height={872} rx={8} fill="#8f6243" stroke="#4a2e22" strokeWidth={5} />
      <rect x={880} y={324} width={158} height={872} rx={8} fill="#8f6243" stroke="#4a2e22" strokeWidth={5} />
      <rect x={734} y={360} width={114} height={330} rx={6} fill="rgba(0,0,0,.14)" stroke="rgba(0,0,0,.35)" strokeWidth={4} />
      <rect x={902} y={360} width={114} height={330} rx={6} fill="rgba(0,0,0,.14)" stroke="rgba(0,0,0,.35)" strokeWidth={4} />
      <rect x={734} y={730} width={114} height={420} rx={6} fill="rgba(0,0,0,.14)" stroke="rgba(0,0,0,.35)" strokeWidth={4} />
      <rect x={902} y={730} width={114} height={420} rx={6} fill="rgba(0,0,0,.14)" stroke="rgba(0,0,0,.35)" strokeWidth={4} />
      <circle cx={858} cy={760} r={9} fill="#e0b13a" {...O} strokeWidth={3} />
      <circle cx={892} cy={760} r={9} fill="#e0b13a" {...O} strokeWidth={3} />
      <rect x={690} y={1200} width={370} height={24} fill="#4a2e22" {...O} strokeWidth={4} />
    </g>
    {/* ковёр */}
    <ellipse cx={440} cy={1560} rx={330} ry={86} fill="#b1495a" opacity={0.55} stroke="rgba(0,0,0,.3)" strokeWidth={4} />
  </g>
);
