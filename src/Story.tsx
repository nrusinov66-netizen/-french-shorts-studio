import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { story } from "./storyData";
import { resolveStory, type ResolvedScene } from "./engine/timing";
import { SceneView } from "./engine/SceneView";
import { clamp, easeInOut, easeOutBack } from "./engine/anim";
import type { SfxName } from "./types";

const Transitioned: React.FC<{ scene: ResolvedScene; children: React.ReactNode }> = ({ scene, children }) => {
  const frame = useCurrentFrame();
  const type = scene.def.transition?.type ?? "cut";
  const n = scene.transitionFrames;
  if (n === 0 || frame >= n) return <AbsoluteFill>{children}</AbsoluteFill>;
  const p = easeInOut(frame / n);
  const style: React.CSSProperties = {};
  switch (type) {
    case "fade":
      style.opacity = p;
      break;
    case "wipe":
      style.clipPath = `inset(0 ${((1 - p) * 100).toFixed(2)}% 0 0)`;
      break;
    case "iris":
      style.clipPath = `circle(${(p * 90).toFixed(2)}% at 50% 55%)`;
      break;
    case "zoom":
      style.opacity = clamp(p * 1.6);
      style.transform = `scale(${1.35 - 0.35 * p})`;
      break;
    case "slide":
      style.transform = `translateX(${((1 - p) * 100).toFixed(2)}%)`;
      break;
    default:
      break;
  }
  return (
    <AbsoluteFill style={style}>
      {children}
      {type === "flash" && <AbsoluteFill style={{ background: "#fff", opacity: 1 - p }} />}
    </AbsoluteFill>
  );
};

const EndCard: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const pop = easeOutBack(clamp(t / 0.5), 1.8);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg,#14143a,#3a1f4f)", alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          fontFamily: "'Arial Black', Impact, 'DejaVu Sans', sans-serif",
          fontWeight: 900,
          fontSize: 130,
          textAlign: "center",
          color: "#ffe14a",
          WebkitTextStroke: "16px #0b0b14",
          paintOrder: "stroke fill",
          transform: `scale(${0.4 + 0.6 * pop}) rotate(${Math.sin(t * 3) * 2}deg)`,
          padding: 60,
          whiteSpace: "pre-line",
        }}
      >
        {text}
      </div>
      <div style={{ position: "absolute", bottom: 360, fontSize: 90, color: "#fff", opacity: 0.5 + 0.5 * Math.abs(Math.sin(t * 4)), transform: `translateY(${Math.sin(t * 6) * 14}px)` }}>
        ▼
      </div>
    </AbsoluteFill>
  );
};

type SfxCue = { frame: number; name: SfxName; volume: number };

/** Собирает все звуковые эффекты: переходы, титры и явные `sfx` из story.json. */
function collectSfx(scenes: ResolvedScene[], fps: number, auto: boolean): SfxCue[] {
  const cues: SfxCue[] = [];
  for (const s of scenes) {
    const at = (sec: number) => s.startFrame + Math.round(sec * fps);
    if (auto) {
      const t = s.def.transition?.type;
      if (s.index > 0 && t && t !== "cut") {
        if (t === "flash") cues.push({ frame: s.startFrame, name: "impact", volume: 0.55 });
        else if (t !== "fade") cues.push({ frame: s.startFrame, name: "whoosh", volume: 0.5 });
      }
      for (const p of s.def.popups ?? []) {
        cues.push({ frame: at(p.at), name: p.style === "slam" ? "impact" : "pop", volume: p.style === "slam" ? 0.7 : 0.5 });
      }
    }
    for (const e of s.def.sfx ?? []) cues.push({ frame: at(e.at), name: e.name, volume: e.volume ?? 0.6 });
  }
  return cues;
}

/** Интервалы (в кадрах), когда звучит озвучка, — на них приглушаются эффекты и музыка. */
function voiceWindows(scenes: ResolvedScene[], fps: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const s of scenes) {
    for (const l of s.lines) {
      if (l.audio) out.push([s.startFrame + Math.round(l.start * fps), s.startFrame + Math.round(l.end * fps)]);
    }
  }
  return out;
}

const DUCK_SFX = 0.55; // под голосом эффекты и атмосферы тише ~вдвое, но остаются слышными
const DUCK_MUSIC = 0.35; // музыка тише почти втрое: голос всегда главный
const makeDuck = (windows: Array<[number, number]>, fps: number, depth: number) => {
  const ramp = Math.max(1, Math.round(fps * 0.12));
  return (abs: number): number => {
    let factor = 1;
    for (const [a, b] of windows) {
      const r = abs < a ? clamp((a - abs) / ramp) : abs > b ? clamp((abs - b) / ramp) : 0;
      factor = Math.min(factor, depth + (1 - depth) * r);
    }
    return factor;
  };
};

export const Story: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const resolved = useMemo(() => resolveStory(story), []);
  const sfxCues = useMemo(() => collectSfx(resolved.scenes, fps, story.meta.autoSfx !== false), [resolved, fps]);
  const duck = useMemo(() => makeDuck(voiceWindows(resolved.scenes, fps), fps, DUCK_SFX), [resolved, fps]);
  const duckMusic = useMemo(() => makeDuck(voiceWindows(resolved.scenes, fps), fps, DUCK_MUSIC), [resolved, fps]);
  const progress = clamp(frame / Math.max(1, durationInFrames - 1));

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {resolved.scenes.map((s) => (
        <Sequence key={s.def.id} from={s.startFrame} durationInFrames={s.frames + s.tailFrames}>
          <Transitioned scene={s}>
            <SceneView scene={s} story={story} />
          </Transitioned>
        </Sequence>
      ))}
      {resolved.scenes.flatMap((s) =>
        s.lines
          .filter((l) => l.audio)
          .map((l) => (
            <Sequence key={`${s.def.id}-a${l.index}`} from={s.startFrame + Math.round(l.start * fps)}>
              <Audio src={staticFile(l.audio as string)} />
            </Sequence>
          )),
      )}
      {sfxCues.map((c, i) => (
        <Sequence key={`sfx-${i}`} from={Math.max(0, c.frame)}>
          <Audio src={staticFile(`sfx/${c.name}.wav`)} volume={(f) => c.volume * duck(c.frame + f)} />
        </Sequence>
      ))}
      {/* атмосфера сцены: плавно входит и выходит, под голосом тише */}
      {resolved.scenes.map((s) => {
        const amb = s.def.ambience;
        if (!amb) return null;
        const len = s.frames + s.tailFrames;
        const fi = Math.max(1, Math.round(0.3 * fps));
        const fo = Math.max(1, Math.round(0.4 * fps));
        return (
          <Sequence key={`amb-${s.def.id}`} from={s.startFrame} durationInFrames={len}>
            <Audio
              src={staticFile(`sfx/${amb.name}.wav`)}
              volume={(f) => (amb.volume ?? 0.08) * clamp(Math.min(f / fi, (len - f) / fo)) * duck(s.startFrame + f)}
            />
          </Sequence>
        );
      })}
      {story.music && <Audio src={staticFile(story.music.file)} volume={(f) => (story.music?.volume ?? 0.5) * duckMusic(f)} />}
      {resolved.endCardFrames > 0 && story.meta.endCard && (
        <Sequence from={resolved.storyFrames} durationInFrames={resolved.endCardFrames}>
          <EndCard text={story.meta.endCard} />
        </Sequence>
      )}
      {/* верхняя полоса прогресса и бейдж серии */}
      <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: 12, background: "rgba(0,0,0,.45)" }}>
        <div style={{ width: `${progress * 100}%`, height: "100%", background: "#ffe14a" }} />
      </div>
      {story.meta.series && (
        <div
          style={{
            position: "absolute",
            left: 40,
            top: 60,
            padding: "6px 24px",
            borderRadius: 30,
            background: "#ffe14a",
            border: "5px solid #0b0b14",
            color: "#0b0b14",
            fontFamily: "'Arial Black', Impact, 'DejaVu Sans', sans-serif",
            fontWeight: 900,
            fontSize: 36,
            opacity: 1 - clamp((frame / fps - 3) / 0.5),
          }}
        >
          {story.meta.series}
        </div>
      )}
    </AbsoluteFill>
  );
};
