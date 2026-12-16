import React from "react";
import { O, W, H, type BgProps } from "./shared";
import { clamp } from "../engine/anim";

const has = (fx: string[], n: string) => fx.includes(n);
const MONO = "'DejaVu Sans Mono', monospace";

/** Кабина лифта изнутри, лицом к дверям. Флаги: floor_13 (красный «13», аварийный свет), lights_off, doors_open. */
export const ElevatorCabBack: React.FC<BgProps> = ({ time, fx }) => {
  const f13 = has(fx, "floor_13");
  const dark = has(fx, "lights_off");
  const open = has(fx, "doors_open") ? clamp(time / 0.9) : 0;
  const gap = 200 * (1 - Math.pow(1 - open, 3));
  const pulse = 0.55 + 0.45 * Math.sin(time * 5);
  const lamp = dark ? 0.12 : 0.85 + 0.1 * Math.sin(time * 31) * (time > 0 ? 1 : 0);
  return (
    <g>
      <defs>
        <linearGradient id="ec-steel" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7d8a94" />
          <stop offset="0.5" stopColor="#c9d3da" />
          <stop offset="1" stopColor="#7d8a94" />
        </linearGradient>
      </defs>
      {/* стены */}
      <rect x={0} y={0} width={W} height={H} fill="#34261f" />
      {[0, 880].map((x) => (
        <g key={x}>
          <rect x={x} y={140} width={200} height={1380} fill="#4a362b" {...O} strokeWidth={5} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={x + 24 + i * 44} y={190} width={4} height={1280} fill="rgba(0,0,0,.25)" />
          ))}
          <path d={`M ${x} 1000 L ${x + 200} 1000`} stroke="#c9a23a" strokeWidth={16} {...{ strokeLinecap: "round" }} />
          <path d={`M ${x} 1016 L ${x + 200} 1016`} stroke="rgba(0,0,0,.4)" strokeWidth={5} />
        </g>
      ))}
      {/* потолок и плафон */}
      <rect x={0} y={0} width={W} height={150} fill="#1d1511" />
      <rect x={260} y={40} width={560} height={46} rx={20} fill={dark ? "#2a1a14" : "#fff1c2"} {...O} strokeWidth={5} opacity={Math.max(0.35, lamp)} />
      <path d="M 280 90 L 140 1500 L 940 1500 L 800 90 Z" fill="#ffeeb0" opacity={dark ? 0 : 0.05 * lamp} />
      {/* дверной проём */}
      <rect x={230} y={280} width={620} height={1240} fill={f13 ? "#12060a" : "#2a1e18"} {...O} strokeWidth={8} />
      {open > 0 && (
        <g>
          <rect x={540 - gap} y={300} width={gap * 2} height={1210} fill={f13 ? "#3a0a12" : "#e8d9a8"} />
          <path d={`M ${540 - gap} 300 L 540 760 L ${540 + gap} 300 M ${540 - gap} 1510 L 540 1080 L ${540 + gap} 1510`} stroke="rgba(0,0,0,.28)" strokeWidth={5} fill="none" />
          <rect x={540 - gap * 0.3} y={760} width={gap * 0.6} height={320} fill={f13 ? "#7a1822" : "#fff6dc"} opacity={0.8} />
        </g>
      )}
      {/* створки */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <rect x={s < 0 ? 236 - gap : 540 + gap} y={296} width={298} height={1214} fill="url(#ec-steel)" {...O} strokeWidth={6} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={(s < 0 ? 250 - gap : 554 + gap) + i * 46} y={310} width={4} height={1186} fill="rgba(255,255,255,.18)" />
          ))}
        </g>
      ))}
      {/* табло над дверью */}
      <rect x={400} y={160} width={280} height={96} rx={14} fill="#050506" {...O} strokeWidth={6} />
      <text x={540} y={232} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={80} fill={f13 ? "#ff2b2b" : "#ffb347"} opacity={f13 ? 0.7 + 0.3 * pulse : 1}>
        {f13 ? "13" : "6"}
      </text>
      {/* пол */}
      <rect x={0} y={1520} width={W} height={400} fill="#171214" />
      {Array.from({ length: 7 }, (_, i) => (
        <path key={i} d={`M ${i * 180 - 90} 1520 L ${i * 180 - 340 + 90} 1920`} stroke="rgba(255,255,255,.05)" strokeWidth={4} />
      ))}
      <path d="M 0 1520 L 1080 1520" stroke="#000" strokeWidth={6} />
      {/* тьма и аварийный красный свет */}
      {dark && (
        <g>
          <rect x={0} y={0} width={W} height={H} fill="rgba(10,0,4,.62)" />
          <rect x={0} y={0} width={W} height={H} fill="#ff0a1e" opacity={0.08 + 0.1 * pulse} />
        </g>
      )}
      {f13 && !dark && <rect x={0} y={0} width={W} height={H} fill="#ff0a1e" opacity={0.07 + 0.05 * pulse} />}
    </g>
  );
};

/** Панель лифта крупно. Флаги: floor_13 (появляется кнопка «13» и красное табло), passenger (сообщение на табло). */
export const ElevatorPanelBack: React.FC<BgProps> = ({ time, fx }) => {
  const f13 = has(fx, "floor_13");
  const pass = has(fx, "passenger");
  const blink = Math.floor(time * 3) % 2 === 0;
  const pulse = 0.6 + 0.4 * Math.sin(time * 6);
  const rows = [
    [12, 11], [10, 9], [8, 7], [6, 5], [4, 3], [2, 1],
  ];
  return (
    <g>
      <rect x={0} y={0} width={W} height={H} fill="#120d0b" />
      <rect x={0} y={0} width={W} height={H} fill="rgba(255,255,255,.02)" />
      <rect x={170} y={90} width={740} height={1620} rx={34} fill="#9aa6af" {...O} strokeWidth={10} />
      <rect x={198} y={118} width={684} height={1564} rx={22} fill="#b9c4cc" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect key={i} x={198} y={118 + i * 200} width={684} height={3} fill="rgba(255,255,255,.35)" />
      ))}
      {/* табло */}
      <rect x={250} y={170} width={580} height={300} rx={18} fill="#050506" {...O} strokeWidth={8} />
      {!pass ? (
        <text x={540} y={402} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={230} fill={f13 ? "#ff2b2b" : "#ffb347"} opacity={f13 ? 0.7 + 0.3 * pulse : 1}>
          {f13 ? "13" : "6"}
        </text>
      ) : (
        <g opacity={blink ? 1 : 0.55}>
          <text x={540} y={262} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={46} fill="#ff2b2b">PASSAGER</text>
          <text x={540} y={322} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={46} fill="#ff2b2b">SUPPLÉMENTAIRE</text>
          <text x={540} y={382} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={46} fill="#ff2b2b">DÉTECTÉ</text>
          <text x={540} y={440} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill="#ff2b2b">▲ 1 / 1</text>
        </g>
      )}
      {/* кнопки */}
      {rows.map((r, ri) =>
        r.map((n, ci) => {
          const cx = 400 + ci * 280;
          const cy = 590 + ri * 150;
          const lit = !f13 && n === 6;
          return (
            <g key={n}>
              <circle cx={cx} cy={cy} r={56} fill={lit ? "#ffb347" : "#3a3f44"} {...O} strokeWidth={6} />
              <circle cx={cx} cy={cy} r={42} fill={lit ? "#ffd98a" : "#525960"} />
              <text x={cx} y={cy + 17} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={48} fill={lit ? "#3a1c00" : "#e6edf2"}>{n}</text>
            </g>
          );
        }),
      )}
      {/* лишняя кнопка 13 */}
      {f13 && (
        <g>
          <circle cx={400} cy={1490} r={84} fill="#ff1c2c" opacity={0.18 + 0.2 * pulse} />
          <circle cx={400} cy={1490} r={56} fill="#e01826" {...O} strokeWidth={6} />
          <circle cx={400} cy={1490} r={42} fill="#ff4a58" />
          <text x={400} y={1507} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={48} fill="#fff">13</text>
        </g>
      )}
      <circle cx={680} cy={1490} r={50} fill="#7a2323" {...O} strokeWidth={6} />
      <path d="M 660 1500 Q 660 1460 680 1460 Q 700 1460 700 1500 Z M 672 1510 L 688 1510" fill="#ffd75a" stroke="#2b1c05" strokeWidth={4} />
    </g>
  );
};

/** Зеркало и латунная табличка с тремя правилами. rule1..rule3 открывают правила накопительно. */
export const PlaqueBack: React.FC<BgProps> = ({ time, fx }) => {
  const r = has(fx, "rule3") ? 3 : has(fx, "rule2") ? 2 : has(fx, "rule1") ? 1 : 0;
  const glint = 0.5 + 0.5 * Math.sin(time * 1.4);
  const rule = (n: number, y: number, text: string) => {
    const on = r >= n;
    const fresh = r === n ? 0.75 + 0.25 * Math.sin(time * 9) : 1;
    return (
      <text x={540} y={y} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={700} fontSize={58} fill={on ? "#f4e3a8" : "rgba(244,227,168,0)"} opacity={on ? fresh : 0}>
        {text}
      </text>
    );
  };
  return (
    <g>
      <defs>
        <linearGradient id="pq-mirror" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8f9aa2" />
          <stop offset="0.5" stopColor="#4b555c" />
          <stop offset="1" stopColor="#1e2428" />
        </linearGradient>
        <linearGradient id="pq-brass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a5a1e" />
          <stop offset="1" stopColor="#3f2c0c" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="#1a110d" />
      <rect x={60} y={50} width={960} height={600} rx={14} fill="url(#pq-mirror)" {...O} strokeWidth={10} />
      <path d="M 220 50 L 420 650 L 520 650 L 320 50 Z" fill="#fff" opacity={0.08 + 0.05 * glint} />
      <path d="M 620 50 L 760 650 L 800 650 L 670 50 Z" fill="#fff" opacity={0.05} />
      {/* силуэт в зеркале: едва заметный */}
      <ellipse cx={760} cy={420} rx={70} ry={92} fill="#000" opacity={0.18} />
      <rect x={90} y={640} width={900} height={22} fill="#c9a23a" {...O} strokeWidth={4} />
      {/* табличка */}
      <rect x={110} y={700} width={860} height={560} rx={16} fill="url(#pq-brass)" {...O} strokeWidth={8} />
      <rect x={134} y={724} width={812} height={512} rx={8} fill="none" stroke="#d9b45a" strokeWidth={4} />
      {[[150, 748], [930, 748], [150, 1212], [930, 1212]].map(([cx, cy]) => (
        <circle key={`${cx}${cy}`} cx={cx} cy={cy} r={11} fill="#e8c874" stroke="#2b1c05" strokeWidth={3} />
      ))}
      <text x={540} y={820} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={900} fontSize={64} fill="#e8c874">AU TREIZIÈME</text>
      <path d="M 300 850 L 780 850" stroke="#d9b45a" strokeWidth={4} />
      {rule(1, 960, "Ne sortez pas.")}
      {rule(2, 1070, "Ne répondez pas.")}
      {rule(3, 1180, "Ne vous retournez pas.")}
    </g>
  );
};

/** Экран телефона с сообщением от «Moi». По умолчанию «Ne te retourne pas.», с флагом msg_thanks — ещё и «Merci d'avoir pris ma place.». */
export const PhoneMsgBack: React.FC<BgProps> = ({ time, fx }) => {
  const thanks = has(fx, "msg_thanks");
  const buzz = time < 0.6 ? Math.sin(time * 120) * 8 * (1 - time / 0.6) : 0;
  const bubble = (y: number, text: string, hot: boolean) => (
    <g>
      <rect x={270} y={y} width={540} height={170} rx={34} fill={hot ? "#5a1018" : "#273245"} stroke={hot ? "#ff4a58" : "#3b4a62"} strokeWidth={4} />
      <text x={300} y={y + 70} fontFamily="Arial, sans-serif" fontWeight={900} fontSize={44} fill="#fff">
        {text.split("|")[0]}
      </text>
      <text x={300} y={y + 128} fontFamily="Arial, sans-serif" fontWeight={900} fontSize={44} fill="#fff">
        {text.split("|")[1] ?? ""}
      </text>
    </g>
  );
  return (
    <g>
      <rect x={0} y={0} width={W} height={H} fill="#0b0b12" />
      <rect x={0} y={0} width={W} height={H} fill="rgba(120,30,40,.08)" />
      <g transform={`translate(${buzz} -120)`}>
        <rect x={200} y={260} width={680} height={1240} rx={70} fill="#161a28" {...O} strokeWidth={10} />
        <rect x={236} y={310} width={608} height={1140} rx={44} fill="#10141f" />
        <circle cx={540} cy={330} r={9} fill="#05060c" />
        <rect x={236} y={310} width={608} height={150} rx={44} fill="#1a2132" />
        <circle cx={310} cy={400} r={34} fill="#3b4a62" />
        <text x={310} y={412} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={34} fill="#fff">M</text>
        <text x={366} y={398} fontFamily="Arial, sans-serif" fontWeight={900} fontSize={40} fill="#fff">Moi</text>
        <text x={366} y={436} fontFamily={MONO} fontSize={26} fill="#9fb0c8">mon propre numéro</text>
        {thanks ? (
          <g>
            {bubble(560, "Ne te|retourne pas.", false)}
            {bubble(800, "Merci d'avoir|pris ma place.", true)}
          </g>
        ) : (
          bubble(640, "Ne te|retourne pas.", true)
        )}
        <text x={540} y={1380} textAnchor="middle" fontFamily="Arial, sans-serif" fontSize={32} fill="#6c7a92">23 h 59</text>
      </g>
    </g>
  );
};
