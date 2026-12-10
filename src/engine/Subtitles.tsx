import React from "react";
import type { ResolvedLine } from "./timing";
import { clamp, easeOutBack } from "./anim";

type Props = {
  lines: ResolvedLine[];
  time: number;
  speakerName: (speaker: string) => string;
  speakerColor: (speaker: string) => string;
};

const MAX_WORDS = 5;

/** Делит текст реплики на «страницы» по несколько слов, как в TikTok-субтитрах. */
export function chunkWords(text: string): string[][] {
  const words = text.trim().split(/\s+/);
  const pages: string[][] = [];
  const n = Math.max(1, Math.ceil(words.length / MAX_WORDS));
  const per = Math.ceil(words.length / n);
  for (let i = 0; i < words.length; i += per) pages.push(words.slice(i, i + per));
  return pages;
}

export const Subtitles: React.FC<Props> = ({ lines, time, speakerName, speakerColor }) => {
  const line = lines.find((l) => time >= l.start && time < l.end + 0.08);
  if (!line) return null;
  const pages = chunkWords(line.text);
  const total = pages.reduce((s, p) => s + p.join(" ").length, 0);
  const span = line.end - line.start;
  const local = clamp((time - line.start) / span);
  // длительность страницы пропорциональна числу символов
  let acc = 0;
  let pageIdx = 0;
  let pageStart = 0;
  let pageEnd = 1;
  for (let i = 0; i < pages.length; i++) {
    const share = pages[i].join(" ").length / total;
    if (local >= acc && (local < acc + share || i === pages.length - 1)) {
      pageIdx = i;
      pageStart = acc;
      pageEnd = acc + share;
      break;
    }
    acc += share;
  }
  const page = pages[pageIdx];
  const pLocal = clamp((local - pageStart) / (pageEnd - pageStart));
  const chars = page.reduce((s, w) => s + w.length + 1, 0);
  let cum = 0;
  const wordProgress = page.map((w) => {
    const from = cum / chars;
    cum += w.length + 1;
    return { w, from, to: cum / chars };
  });
  const sinceStart = (local - pageStart) * span;
  const pop = easeOutBack(clamp(sinceStart / 0.18), 2.2);
  const isNarrator = line.speaker === "narrator";
  const color = isNarrator ? "#ffffff" : speakerColor(line.speaker);

  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 60,
        top: 1300,
        height: 300,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-start",
        transform: `scale(${0.82 + 0.18 * pop})`,
        transformOrigin: "50% 60%",
        opacity: clamp(sinceStart / 0.06),
      }}
    >
      {!isNarrator && (
        <div
          style={{
            background: color,
            color: "#10101a",
            border: "5px solid #10101a",
            borderRadius: 40,
            padding: "4px 28px",
            fontFamily: "'Arial Black', Impact, 'DejaVu Sans', sans-serif",
            fontWeight: 900,
            fontSize: 38,
            letterSpacing: 2,
            marginBottom: 12,
            textTransform: "uppercase",
          }}
        >
          {line.label ?? speakerName(line.speaker)}
        </div>
      )}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          columnGap: 36,
          textAlign: "center",
          fontFamily: "'Arial Black', Impact, 'DejaVu Sans', sans-serif",
          fontWeight: 900,
          fontSize: 74,
          lineHeight: 1.14,
          textTransform: "uppercase",
          color: "#fff",
          WebkitTextStroke: "14px #0b0b14",
          paintOrder: "stroke fill",
          textShadow: "0 8px 0 rgba(0,0,0,0.45)",
        }}
      >
        {wordProgress.map(({ w, from, to }, i) => {
          const active = pLocal >= from && pLocal < to;
          const upcoming = pLocal < from;
          return (
            <span
              key={i}
              style={{
                color: active ? "#ffe14a" : "#ffffff",
                opacity: upcoming ? 0.55 : 1,
                display: "inline-block",
                transform: active ? "scale(1.12) rotate(-1.5deg)" : "none",
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );
};
