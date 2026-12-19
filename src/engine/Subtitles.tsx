import React from "react";
import type { ResolvedLine } from "./timing";
import { clamp, easeOutBack } from "./anim";
import { frTypo } from "./premium";

type Props = {
  lines: ResolvedLine[];
  time: number;
  speakerName: (speaker: string) => string;
  speakerColor: (speaker: string) => string;
  /** "punch": 1–3 слова на экране, акцентные слова цветом. */
  style?: "classic" | "punch";
  /** Премиальный стиль: французская типографика, мягкая подложка, золотые акценты. */
  premium?: boolean;
};

const MAX_WORDS = 5;
const ACCENT = "#ff3b3b";

/** Делит текст реплики на «страницы» по несколько слов, как в TikTok-субтитрах. */
export function chunkWords(text: string, maxWords = MAX_WORDS, typo = false): string[][] {
  const words = (typo ? frTypo(text) : text.replace(/[«»]/g, "")).trim().split(typo ? / +/ : /\s+/).filter(Boolean);
  const pages: string[][] = [];
  const n = Math.max(1, Math.ceil(words.length / maxWords));
  const per = Math.ceil(words.length / n);
  for (let i = 0; i < words.length; i += per) pages.push(words.slice(i, i + per));
  return pages;
}

export const Subtitles: React.FC<Props> = ({ lines, time, speakerName, speakerColor, style = "classic", premium = false }) => {
  const punch = style === "punch";
  const line = lines.find((l) => time >= l.start && time < l.end + 0.08);
  if (!line) return null;
  const pages = chunkWords(line.text, punch ? 3 : MAX_WORDS, premium);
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
  const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const accents = new Set((line.accent ?? []).map(norm));

  return (
    <>
    {premium && <div style={{ position: "absolute", left: 0, right: 0, top: 1240, height: 560, background: "linear-gradient(180deg, rgba(5,3,15,0) 0%, rgba(5,3,15,0.55) 45%, rgba(5,3,15,0) 100%)", opacity: clamp(sinceStart / 0.1) }} />}
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 60,
        top: premium ? 1330 : punch ? 1260 : 1300,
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
      {!isNarrator && !punch && (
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
          columnGap: premium ? 40 : 36,
          textAlign: "center",
          fontFamily: "'Arial Black', Impact, 'DejaVu Sans', sans-serif",
          fontWeight: 900,
          fontSize: punch ? 92 : 74,
          lineHeight: 1.14,
          textTransform: "uppercase",
          color: "#fff",
          WebkitTextStroke: premium ? "9px #0b0814" : "14px #0b0b14",
          paintOrder: "stroke fill",
          letterSpacing: premium ? 1.5 : undefined,
          textShadow: premium ? "0 6px 22px rgba(0,0,0,0.75)" : "0 8px 0 rgba(0,0,0,0.45)",
        }}
      >
        {wordProgress.map(({ w, from, to }, i) => {
          const active = pLocal >= from && pLocal < to;
          const upcoming = pLocal < from;
          return (
            <span
              key={i}
              style={{
                color: accents.has(norm(w)) ? (premium ? "#ffc94a" : ACCENT) : active && !punch ? (premium ? "#fff1b8" : "#ffe14a") : "#ffffff",
                opacity: upcoming && !punch ? 0.55 : 1,
                display: "inline-block",
                transform: active ? (premium ? "translateY(-6px)" : "scale(1.12) rotate(-1.5deg)") : "none",
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </div>
    </>
  );
};
