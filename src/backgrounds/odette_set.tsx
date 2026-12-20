import React from "react";
import type { BgProps } from "./shared";
import { O, W, H } from "./shared";

// Декорации ролика №4 «Mamie Odette». По правилу уникальности локаций (docs/LOCATIONS.md)
// эти фоны больше нигде не используются.
const has = (fx: string[], n: string) => fx.includes(n);

/** Диагональная плитка/паркет «ёлочкой» в перспективе: полосы сходятся к точке схода. */
const Herringbone: React.FC<{ y0: number; a: string; b: string; line: string }> = ({ y0, a, b, line }) => {
  const rows = 9;
  const els: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    const t0 = Math.pow(r / rows, 1.7), t1 = Math.pow((r + 1) / rows, 1.7);
    const ya = y0 + (H - y0) * t0, yb = y0 + (H - y0) * t1;
    const cols = 7 + r;
    for (let c = -2; c < cols + 2; c++) {
      const xa0 = (c / cols) * W, xa1 = ((c + 1) / cols) * W;
      const sk = (r % 2 ? 0.5 : 0) * (W / cols) * 0.4;
      els.push(<path key={`${r}-${c}`} d={`M ${xa0 + sk} ${ya} L ${xa1 + sk} ${ya} L ${xa1 + sk * 1.1} ${yb} L ${xa0 + sk * 1.1} ${yb} Z`} fill={(r + c) % 2 ? a : b} stroke={line} strokeWidth={2.5} />);
    }
  }
  return <g>{els}</g>;
};

/** Салон Одетт: цветочные обои, окно с кружевом, сервант, часы. Флаги: tv, evening; ракурс: viewB (окно и кресло), viewC (дверной проём на кухню и комод). */
export const SalonOdetteBack: React.FC<BgProps> = ({ time, fx }) => {
  const B = has(fx, "viewB"), C = has(fx, "viewC");
  const tv = has(fx, "tv");
  const evening = has(fx, "evening");
  const flick = 0.5 + 0.25 * Math.sin(time * 9) * Math.sin(time * 3.3);
  const pend = Math.sin(time * 2.6) * 11;
  const wall = evening ? "#d9a9a0" : "#f3d9d2";
  return (
    <g>
      <defs>
        <pattern id="so-flor" width={110} height={110} patternUnits="userSpaceOnUse">
          <rect width={110} height={110} fill={wall} />
          <circle cx={28} cy={30} r={11} fill="#e8a2a8" /><circle cx={28} cy={30} r={4} fill="#fff1c4" />
          <circle cx={84} cy={80} r={11} fill="#e8a2a8" /><circle cx={84} cy={80} r={4} fill="#fff1c4" />
          <path d="M 28 41 q -8 14 -18 16 M 84 91 q 8 12 18 14" stroke="#8aa77a" strokeWidth={5} fill="none" strokeLinecap="round" />
        </pattern>
      </defs>
      <rect x={0} y={0} width={W} height={1130} fill="url(#so-flor)" />
      {/* панели и карниз */}
      <rect x={0} y={760} width={W} height={380} fill="#6f9a86" />
      <rect x={0} y={750} width={W} height={20} fill="#f6efe0" {...O} strokeWidth={4} />
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x={40 + i * 175} y={810} width={140} height={270} rx={6} fill="none" stroke="#f6efe0" strokeWidth={6} />
      ))}
      <rect x={0} y={0} width={W} height={46} fill="#f6efe0" />
      <rect x={0} y={46} width={W} height={10} fill="#c9b79a" />
      <Herringbone y0={1130} a="#c58f5a" b="#b07a47" line="#6d4526" />
      {/* ковёр */}
      <ellipse cx={540} cy={1640} rx={470} ry={150} fill="#a8384d" {...O} strokeWidth={5} />
      <ellipse cx={540} cy={1640} rx={380} ry={110} fill="none" stroke="#f6e3b8" strokeWidth={8} />
      <ellipse cx={540} cy={1640} rx={250} ry={70} fill="#c25469" />

      {!B && !C && (
        <g>
          {/* сервант с фарфором */}
          <rect x={50} y={300} width={300} height={780} fill="#8c5a36" {...O} />
          <rect x={72} y={330} width={256} height={470} fill="#e9dfc8" stroke="#3b2a1e" strokeWidth={5} />
          {[0, 1, 2].map((r) => (
            <g key={r}>
              <rect x={72} y={420 + r * 130} width={256} height={12} fill="#6d4526" />
              {[0, 1, 2, 3].map((k) => (
                <path key={k} d={`M ${96 + k * 58} ${420 + r * 130} q 20 -52 40 0 z`} fill={(k + r) % 2 ? "#f4f4ff" : "#9ab8e8"} {...O} strokeWidth={3} />
              ))}
            </g>
          ))}
          <path d="M 72 330 L 328 800 M 328 330 L 72 800" stroke="#fff" strokeOpacity={0.14} strokeWidth={14} />
          {/* телевизор на тумбе */}
          <rect x={470} y={900} width={470} height={190} fill="#7a4a2a" {...O} />
          <rect x={540} y={600} width={330} height={250} rx={12} fill="#1c1c24" {...O} />
          <rect x={556} y={616} width={298} height={218} rx={6} fill={tv ? "#9fd0ff" : "#2a2a36"} opacity={tv ? flick + 0.3 : 1} />
          <rect x={520} y={862} width={390} height={40} rx={10} fill="#e9dfc8" {...O} strokeWidth={4} />
          {/* часы с маятником */}
          <g>
            <rect x={400} y={120} width={110} height={300} rx={50} fill="#7a4a2a" {...O} />
            <circle cx={455} cy={190} r={40} fill="#fffaf0" {...O} strokeWidth={4} />
            <path d="M 455 190 L 455 160 M 455 190 L 478 196" stroke="#10101a" strokeWidth={5} strokeLinecap="round" />
            <path d={`M 455 250 L ${455 + pend} 360`} stroke="#d8b050" strokeWidth={5} />
            <circle cx={455 + pend} cy={366} r={16} fill="#d8b050" {...O} strokeWidth={3} />
          </g>
          {/* картины */}
          <rect x={720} y={190} width={200} height={260} fill="#f3e3b0" {...O} />
          <circle cx={820} cy={300} r={50} fill="#d77a8a" /><path d="M 740 420 Q 820 330 900 420 Z" fill="#6f9a86" />
        </g>
      )}

      {B && (
        <g>
          {/* большое окно с кружевными шторами и геранью */}
          <rect x={250} y={180} width={580} height={600} rx={10} fill={evening ? "#5a4a8a" : "#cfeeff"} {...O} strokeWidth={9} />
          <path d="M 540 180 L 540 780 M 250 480 L 830 480" {...O} strokeWidth={9} />
          {!evening && <path d="M 300 230 L 480 230 L 330 420 Z" fill="#fff" opacity={0.35} />}
          <path d="M 210 150 Q 320 480 240 820 L 400 820 Q 350 480 420 150 Z" fill="#fffaf0" stroke="#10101a" strokeWidth={4} opacity={0.94} />
          <path d="M 660 150 Q 590 480 680 820 L 860 820 Q 780 480 870 150 Z" fill="#fffaf0" stroke="#10101a" strokeWidth={4} opacity={0.94} />
          <rect x={240} y={780} width={600} height={30} fill="#8c5a36" {...O} />
          {[0, 1, 2].map((k) => (
            <g key={k}>
              <path d={`M ${320 + k * 200} 780 l -26 -60 h 80 l -26 60 z`} fill="#c25a3a" {...O} strokeWidth={4} />
              <circle cx={315 + k * 200} cy={700} r={30} fill="#e0486a" /><circle cx={345 + k * 200} cy={690} r={26} fill="#f07a8a" /><circle cx={330 + k * 200} cy={668} r={22} fill="#e0486a" />
            </g>
          ))}
          {/* кресло с вязаным пледом */}
          <path d="M 790 760 Q 760 560 880 540 Q 1020 540 1030 780 L 1050 1100 L 800 1100 Z" fill="#b8506a" {...O} />
          <rect x={780} y={900} width={290} height={190} rx={34} fill="#cc6a82" {...O} />
          <path d="M 800 930 L 1060 930 L 1050 1020 L 810 1000 Z" fill="#f2c24f" stroke="#10101a" strokeWidth={4} />
          {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M ${830 + i * 48} 930 l 14 70`} stroke="#fff6c8" strokeWidth={5} />)}
        </g>
      )}

      {C && (
        <g>
          {/* дверной проём на кухню */}
          <rect x={620} y={210} width={400} height={880} fill="#fff1c8" {...O} strokeWidth={9} />
          <rect x={650} y={240} width={340} height={850} fill="#ffe9a8" />
          <rect x={670} y={640} width={150} height={450} fill="#f5f5f2" {...O} strokeWidth={5} />
          <circle cx={800} cy={860} r={8} fill="#888" />
          <rect x={840} y={420} width={130} height={150} fill="#cfeeff" {...O} strokeWidth={5} />
          {Array.from({ length: 5 }, (_, r) => Array.from({ length: 5 }, (_, c) => (
            <rect key={`${r}${c}`} x={676 + c * 62} y={270 + r * 0} width={0} height={0} />
          )))}
          <path d="M 650 240 L 990 240 L 990 640 L 650 640 Z" fill="none" />
          {/* комод с семейными фото */}
          <rect x={60} y={800} width={480} height={290} fill="#7a4a2a" {...O} />
          {[0, 1, 2].map((k) => <rect key={k} x={86 + k * 150} y={830 + 0} width={130} height={110} rx={8} fill="#a06a40" stroke="#3b2a1e" strokeWidth={4} />)}
          {[0, 1, 2, 3].map((k) => (
            <g key={k}>
              <rect x={80 + k * 110} y={620 + (k % 2) * 20} width={86} height={110} fill="#f3e3b0" {...O} strokeWidth={4} />
              <circle cx={123 + k * 110} cy={660 + (k % 2) * 20} r={20} fill="#d9a77c" /><rect x={103 + k * 110} y={680 + (k % 2) * 20} width={40} height={36} rx={10} fill={k % 2 ? "#5aa0e8" : "#d97aa0"} />
            </g>
          ))}
          <rect x={140} y={320} width={300} height={200} fill="#f3e3b0" {...O} />
          <path d="M 160 500 L 230 400 L 290 470 L 350 400 L 420 500 Z" fill="#6f9a86" {...O} />
        </g>
      )}
      {/* мягкий вечерний свет торшера */}
      {evening && <ellipse cx={200} cy={600} rx={420} ry={560} fill="#ffcf8a" opacity={0.16} style={{ mixBlendMode: "screen" }} />}
    </g>
  );
};

/** Площадка с лифтом и дверями в стиле ар-деко. Флаг: night. */
export const PalierDecoBack: React.FC<BgProps> = ({ time, fx }) => {
  const night = has(fx, "night");
  const glow = 0.8 + 0.1 * Math.sin(time * 5);
  return (
    <g>
      <rect x={0} y={0} width={W} height={1180} fill={night ? "#1b3a36" : "#2f6b5e"} />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={`M ${i * 150} 0 L ${i * 150 + 75} 80 L ${i * 150 + 150} 0 Z`} fill="#d8b050" opacity={0.9} />
      ))}
      <rect x={0} y={540} width={W} height={26} fill="#d8b050" {...O} strokeWidth={4} />
      <rect x={0} y={566} width={W} height={620} fill={night ? "#d9cfb0" : "#f1e6c4"} opacity={night ? 0.55 : 1} />
      {/* пилястры */}
      {[0, 1, 2].map((i) => <rect key={i} x={30 + i * 520} y={90} width={26} height={1090} fill="#d8b050" opacity={0.85} />)}
      {/* двери квартир с латунными номерами */}
      {[{ x: 90, n: "12" }, { x: 330, n: "13" }].map((d) => (
        <g key={d.n}>
          <rect x={d.x} y={300} width={190} height={880} fill="#6b3a2a" {...O} strokeWidth={6} />
          <rect x={d.x + 24} y={340} width={142} height={260} fill="#7e4a36" stroke="#3b2318" strokeWidth={4} />
          <rect x={d.x + 24} y={640} width={142} height={400} fill="#7e4a36" stroke="#3b2318" strokeWidth={4} />
          <circle cx={d.x + 150} cy={760} r={11} fill="#e8c860" {...O} strokeWidth={3} />
          <circle cx={d.x + 95} cy={240} r={44} fill="#e8c860" {...O} strokeWidth={4} /><circle cx={d.x + 95} cy={240} r={9} fill="#3b2318" />
          <text x={d.x + 95} y={440} textAnchor="middle" fontFamily="'DejaVu Sans', sans-serif" fontWeight={900} fontSize={60} fill="#e8c860">{d.n}</text>
        </g>
      ))}
      {/* лифт с гармошкой и индикатором */}
      <g>
        <rect x={620} y={250} width={420} height={930} fill="#c7b58a" {...O} strokeWidth={7} />
        <rect x={660} y={310} width={340} height={870} fill="#3a3326" />
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${670 + i * 38} 320 L ${700 + i * 38} 1170 M ${700 + i * 38} 320 L ${670 + i * 38} 1170`} stroke="#d8b050" strokeWidth={5} opacity={0.9} />)}
        <path d="M 780 210 L 880 210 L 830 270 Z" fill="#e8c860" {...O} strokeWidth={4} />
        <circle cx={1060} cy={720} r={22} fill={night ? "#ff7a5a" : "#e8c860"} {...O} strokeWidth={4} opacity={glow} />
      </g>
      {/* бра */}
      {[210, 830].map((x) => (
        <g key={x}>
          <path d={`M ${x - 30} 140 L ${x + 30} 140 L ${x + 20} 200 L ${x - 20} 200 Z`} fill="#f6e7a8" {...O} strokeWidth={4} />
          <ellipse cx={x} cy={230} rx={150} ry={170} fill="#ffe3a0" opacity={night ? 0.3 : 0.18} style={{ mixBlendMode: "screen" }} />
        </g>
      ))}
      {/* пол: красная дорожка на шахматном мраморе */}
      <Herringbone y0={1180} a="#d9d2bd" b="#8a7f66" line="#4f4636" />
      <path d="M 410 1180 L 700 1180 L 940 1920 L 140 1920 Z" fill="#9a2f3f" {...O} strokeWidth={5} />
      <path d="M 430 1180 L 680 1180 L 900 1920 L 180 1920" fill="none" stroke="#e8c860" strokeWidth={6} strokeDasharray="6 22" />
      {/* пальма в кадке */}
      <g>
        <path d="M 960 1180 L 1000 1180 L 990 1060 L 970 1060 Z" fill="#b8643a" {...O} />
        {[-60, -30, 0, 30, 60].map((a) => (
          <path key={a} d={`M 980 1060 Q ${980 + a * 3} ${900 - Math.abs(a)} ${980 + a * 4} ${980}`} fill="none" stroke="#4f8a68" strokeWidth={14} strokeLinecap="round" />
        ))}
      </g>
    </g>
  );
};

/** Вестибюль дома: почтовые ящики, большое зеркало, мраморный пол, стеклянная дверь на улицу. */
export const HallBoitesBack: React.FC<BgProps> = ({ time }) => {
  const sway = Math.sin(time * 0.6) * 3;
  return (
    <g>
      <rect x={0} y={0} width={W} height={1150} fill="#d8cdb6" />
      <rect x={0} y={700} width={W} height={450} fill="#8c9aa0" />
      <rect x={0} y={690} width={W} height={18} fill="#f2ece0" {...O} strokeWidth={4} />
      {/* стеклянная входная дверь со светом улицы */}
      <rect x={600} y={170} width={400} height={980} fill="#6d4e3a" {...O} strokeWidth={8} />
      <rect x={630} y={200} width={340} height={920} fill="#bfe6ff" />
      <path d="M 800 200 L 800 1120 M 630 660 L 970 660" {...O} strokeWidth={7} />
      <path d="M 660 230 L 760 230 L 690 480 Z" fill="#fff" opacity={0.45} />
      <ellipse cx={800} cy={1150} rx={420} ry={120} fill="#fff6c8" opacity={0.3} />
      {/* ряды почтовых ящиков */}
      <rect x={50} y={300} width={500} height={420} fill="#8a6a2a" {...O} strokeWidth={6} />
      {Array.from({ length: 3 }, (_, r) => Array.from({ length: 4 }, (_, c) => (
        <g key={`${r}${c}`}>
          <rect x={66 + c * 120} y={318 + r * 132} width={108} height={116} rx={5} fill="#d8b050" stroke="#3b2a10" strokeWidth={4} />
          <rect x={80 + c * 120} y={348 + r * 132} width={80} height={12} fill="#3b2a10" />
          <rect x={92 + c * 120} y={382 + r * 132} width={56} height={22} fill="#fffaf0" stroke="#3b2a10" strokeWidth={2} />
          <circle cx={150 + c * 120} cy={338 + r * 132} r={5} fill="#3b2a10" />
        </g>
      )))}
      {/* письма торчат */}
      <path d="M 200 314 l 30 -34 l 30 34 z" fill="#fffaf0" stroke="#10101a" strokeWidth={3} />
      {/* зеркало в раме */}
      <rect x={90} y={760} width={0} height={0} />
      <g transform={`translate(${sway} 0)`}>
        <rect x={560} y={20} width={0} height={0} />
      </g>
      {/* пол: ромбовидный мрамор */}
      <Herringbone y0={1150} a="#f2ece0" b="#6d7a80" line="#3b4448" />
      {/* велосипед у стены */}
      <g transform="translate(120 1260)">
        <circle cx={0} cy={140} r={100} fill="none" stroke="#10101a" strokeWidth={10} />
        <circle cx={300} cy={140} r={100} fill="none" stroke="#10101a" strokeWidth={10} />
        <path d="M 0 140 L 120 20 L 260 20 L 300 140 M 120 20 L 150 140 L 0 140 M 150 140 L 260 20" fill="none" stroke="#e0486a" strokeWidth={10} strokeLinecap="round" />
        <path d="M 250 10 L 290 0 M 110 6 L 140 6" stroke="#10101a" strokeWidth={10} strokeLinecap="round" />
      </g>
      {/* лестница уходит вверх слева */}
      <path d="M 0 1150 L 240 1150 L 240 1110 L 0 1110 Z" fill="#6d7a80" {...O} strokeWidth={4} />
      {/* лампа */}
      <path d="M 540 0 L 540 90" stroke="#10101a" strokeWidth={6} />
      <path d="M 480 90 L 600 90 L 570 150 L 510 150 Z" fill="#f6e7a8" {...O} strokeWidth={4} />
      <ellipse cx={540} cy={200} rx={260} ry={220} fill="#ffe3a0" opacity={0.16} style={{ mixBlendMode: "screen" }} />
    </g>
  );
};

/** Булочная днём: витрина, меловая доска меню, корзины багетов, лучи солнца, тент снаружи. */
export const BoulangerieJourBack: React.FC<BgProps> = ({ time }) => {
  const ray = 0.2 + 0.05 * Math.sin(time * 1.2);
  return (
    <g>
      <rect x={0} y={0} width={W} height={1100} fill="#f6e4b8" />
      {/* обои: вертикальные полосы кремовые */}
      {Array.from({ length: 12 }, (_, i) => <rect key={i} x={i * 90} y={0} width={45} height={1100} fill="#fff3d2" opacity={0.7} />)}
      {/* окно на улицу с полосатым тентом */}
      <rect x={560} y={150} width={460} height={540} rx={8} fill="#cfeeff" {...O} strokeWidth={8} />
      <path d="M 790 150 L 790 690 M 560 420 L 1020 420" {...O} strokeWidth={8} />
      <path d="M 540 100 L 1040 100 L 1040 210 L 540 210 Z" fill="#e0486a" {...O} />
      {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M ${540 + i * 83} 100 L ${582 + i * 83} 100 L ${582 + i * 83} 210 L ${540 + i * 83} 210 Z`} fill="#fffaf0" />)}
      <path d="M 560 210 q 20 30 40 0 q 20 30 40 0 q 20 30 40 0 q 20 30 40 0 q 20 30 40 0 q 20 30 40 0 q 20 30 40 0 q 20 30 40 0 q 20 30 40 0 q 20 30 40 0 q 20 30 40 0" fill="none" stroke="#10101a" strokeWidth={4} />
      {/* меловая доска */}
      <rect x={60} y={170} width={420} height={380} fill="#2a3a3a" {...O} strokeWidth={9} />
      <text x={270} y={250} textAnchor="middle" fontFamily="'DejaVu Sans', sans-serif" fontWeight={900} fontSize={54} fill="#f6efe0">AUJOURD’HUI</text>
      {["BAGUETTE 1,10", "CROISSANT 1,20", "TARTE 2,80"].map((t, i) => (
        <text key={t} x={90} y={330 + i * 70} fontFamily="'DejaVu Sans', sans-serif" fontWeight={700} fontSize={38} fill={i % 2 ? "#f2c24f" : "#f6efe0"}>{t}</text>
      ))}
      {/* стеллаж с корзинами багетов */}
      <rect x={60} y={620} width={420} height={18} fill="#6d4526" {...O} strokeWidth={4} />
      {[0, 1, 2].map((k) => (
        <g key={k}>
          <path d={`M ${80 + k * 135} 620 L ${200 + k * 135} 620 L ${185 + k * 135} 740 L ${95 + k * 135} 740 Z`} fill="#b07a47" {...O} strokeWidth={4} />
          {[0, 1, 2].map((b) => <rect key={b} x={102 + k * 135 + b * 26} y={560 - b * 6} width={22} height={90} rx={10} fill="#e3a850" stroke="#8a5a1a" strokeWidth={3} transform={`rotate(${-8 + b * 8} ${113 + k * 135 + b * 26} 620)`} />)}
        </g>
      ))}
      {/* прилавок со стеклянной витриной */}
      <rect x={0} y={820} width={W} height={300} fill="#8c5a36" {...O} strokeWidth={6} />
      <rect x={30} y={700} width={700} height={160} fill="#cfeeff" opacity={0.55} stroke="#10101a" strokeWidth={6} />
      {Array.from({ length: 6 }, (_, i) => (
        <g key={i}>
          <ellipse cx={90 + i * 108} cy={830} rx={46} ry={16} fill={["#e3a850", "#c98f52", "#f2c24f"][i % 3]} stroke="#8a5a1a" strokeWidth={4} />
          <path d={`M ${60 + i * 108} 810 q 30 -44 60 0`} fill="#e3a850" stroke="#8a5a1a" strokeWidth={4} />
        </g>
      ))}
      {/* терминал и касса */}
      <rect x={780} y={740} width={150} height={90} rx={10} fill="#d8d8e0" {...O} strokeWidth={5} />
      <rect x={800} y={758} width={110} height={34} fill="#2a3a5a" />
      <rect x={950} y={760} width={70} height={72} rx={8} fill="#222" {...O} strokeWidth={4} />
      <rect x={0} y={1100} width={W} height={20} fill="#6d4526" />
      {/* терракотовый пол в перспективе */}
      <Herringbone y0={1120} a="#c46a44" b="#b05a38" line="#7a3a22" />
      {/* лучи солнца из окна */}
      <path d="M 600 220 L 1060 700 L 760 1200 L 420 1000 Z" fill="#fff3c0" opacity={ray} style={{ mixBlendMode: "screen" }} />
    </g>
  );
};
