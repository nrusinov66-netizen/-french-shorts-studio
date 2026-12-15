import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, getInputProps, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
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
        cues.push({ frame: at(p.at), name: p.style === "slam" ? "impact" : "pop", volume: p.style === "slam" ? 0.6 : 0.5 });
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

// Под голосом всё остальное приглушается автоматически (озвучка при генерации выравнивается до одной громкости,
// см. scripts/generate-voice.mjs, поэтому глубина приглушения даёт предсказуемый запас голоса над фоном).
// Глубина приглушения по эффектам (множитель громкости под речью). Измерено по реальным wav: при такой глубине каждый эффект
// остаётся ≥ 10 дБ ниже выровненного голоса, вне речи звучит в полную силу.
const DUCK_SFX = 0.07; // обычные эффекты: −23 дБ
const DUCK_BY_NAME: Record<string, number> = {
  impact: 0.12, sting: 0.12, siren: 0.12, // «важные»: слышны (−12 дБ), но не перекрывают речь
  lowhit: 0.06, // низкий удар богат энергией, а речи не мешает по частоте — глушим сильнее
};
const DUCK_AMBIENCE = 0.18; // атмосфера
const DUCK_MUSIC = 0.08; // музыка: −22 дБ под речью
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

/** Красные цифровые часы + подпись главы (как у референсов-«таймеров» в углу экрана). */
type CountdownCfg = { from: number; startScene: string; stopScene?: string; rate?: number; label?: string; stopLabel?: string };

const Hud: React.FC<{ clock: string; chapter?: string; time: number; countdown?: { cfg: CountdownCfg; sinceStart: number | null; stopped: boolean } }> = ({ clock, chapter, time, countdown }) => {
  const [h, m, sec] = clock.split(":").map((x) => parseInt(x, 10) || 0);
  const total = h * 3600 + m * 60 + sec + Math.floor(time);
  const p2 = (n: number) => String(n % 100).padStart(2, "0");
  const text = `${p2(Math.floor(total / 3600))}:${p2(Math.floor(total / 60) % 60)}:${p2(total % 60)}`;
  const blink = Math.floor(time * 2) % 2 === 0;
  const cd = countdown && countdown.sinceStart !== null ? countdown : null;
  const left = cd ? Math.max(0, cd.cfg.from - cd.sinceStart! * (cd.cfg.rate ?? 8)) : 0;
  const cdText = `${p2(Math.floor(left / 60))}:${p2(Math.floor(left) % 60)}`;
  return (
    <div style={{ position: "absolute", left: 36, top: 44, padding: "8px 20px 10px", borderRadius: 14, background: "rgba(0,0,0,.62)", fontFamily: "'DejaVu Sans Mono', 'Courier New', monospace" }}>
      <div style={{ fontSize: 22, letterSpacing: 3, color: "#ff5a5a", fontWeight: 700, opacity: 0.9 }}>
        <span style={{ opacity: blink ? 1 : 0.15 }}>●</span> {cd ? (cd.stopped ? cd.cfg.stopLabel ?? "" : cd.cfg.label ?? "") : chapter ?? ""}
      </div>
      {cd ? (
        <div style={{ fontSize: 62, fontWeight: 900, color: cd.stopped ? "#8a8a99" : "#ff2b2b", textShadow: cd.stopped ? "none" : "0 0 14px rgba(255,40,40,.65)", letterSpacing: 2, lineHeight: 1.05, opacity: cd.stopped && !blink ? 0.4 : 1 }}>
          {cd.stopped ? "--:--" : cdText}
        </div>
      ) : (
        <div style={{ fontSize: 62, fontWeight: 900, color: "#ff2b2b", textShadow: "0 0 14px rgba(255,40,40,.65)", letterSpacing: 2, lineHeight: 1.05 }}>{text}</div>
      )}
    </div>
  );
};

// Служебные аудио-рендеры для точного измерения разборчивости (scripts/measure-sbr.mjs):
//   --props='{"mix":"voice"}' — только голос, '{"mix":"bg"}' — всё остальное (музыка, эффекты, атмосфера). Обычный рендер не затронут.
const MIX_ONLY = (getInputProps() as { mix?: "voice" | "bg" }).mix;

export const Story: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const resolved = useMemo(() => resolveStory(story), []);
  const sfxCues = useMemo(() => collectSfx(resolved.scenes, fps, story.meta.autoSfx !== false), [resolved, fps]);
  const duck = useMemo(() => makeDuck(voiceWindows(resolved.scenes, fps), fps, DUCK_SFX), [resolved, fps]);
  const duckByName = useMemo(() => {
    const w = voiceWindows(resolved.scenes, fps);
    const m = new Map<string, (abs: number) => number>();
    for (const [n, d] of Object.entries(DUCK_BY_NAME)) m.set(n, makeDuck(w, fps, d));
    return m;
  }, [resolved, fps]);
  const duckAmb = useMemo(() => makeDuck(voiceWindows(resolved.scenes, fps), fps, DUCK_AMBIENCE), [resolved, fps]);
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
      {MIX_ONLY !== "bg" && resolved.scenes.flatMap((s) =>
        s.lines
          .filter((l) => l.audio)
          .map((l) => (
            <Sequence key={`${s.def.id}-a${l.index}`} from={s.startFrame + Math.round(l.start * fps)}>
              <Audio src={staticFile(l.audio as string)} />
            </Sequence>
          )),
      )}
      {MIX_ONLY !== "voice" && sfxCues.map((c, i) => (
        <Sequence key={`sfx-${i}`} from={Math.max(0, c.frame)}>
          <Audio src={staticFile(`sfx/${c.name}.wav`)} volume={(f) => c.volume * (duckByName.get(c.name) ?? duck)(c.frame + f)} />
        </Sequence>
      ))}
      {/* атмосфера сцены: плавно входит и выходит, под голосом тише */}
      {MIX_ONLY !== "voice" && resolved.scenes.map((s) => {
        const amb = s.def.ambience;
        if (!amb) return null;
        const len = s.frames + s.tailFrames;
        const fi = Math.max(1, Math.round(0.3 * fps));
        const fo = Math.max(1, Math.round(0.4 * fps));
        return (
          <Sequence key={`amb-${s.def.id}`} from={s.startFrame} durationInFrames={len}>
            <Audio
              src={staticFile(`sfx/${amb.name}.wav`)}
              volume={(f) => (amb.volume ?? 0.08) * clamp(Math.min(f / fi, (len - f) / fo)) * duckAmb(s.startFrame + f)}
            />
          </Sequence>
        );
      })}
      {MIX_ONLY !== "voice" && story.music && <Audio src={staticFile(story.music.file)} volume={(f) => (story.music?.volume ?? 0.5) * duckMusic(f)} />}
      {resolved.endCardFrames > 0 && story.meta.endCard && (
        <Sequence from={resolved.storyFrames} durationInFrames={resolved.endCardFrames}>
          <EndCard text={story.meta.endCard} />
        </Sequence>
      )}
      {/* верхняя полоса прогресса и бейдж серии */}
      <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: 12, background: "rgba(0,0,0,.45)" }}>
        <div style={{ width: `${progress * 100}%`, height: "100%", background: "#ffe14a" }} />
      </div>
      {story.meta.hud && resolved.endCardFrames >= 0 && frame < resolved.storyFrames && (() => {
        const t = frame / fps;
        const cur = [...resolved.scenes].reverse().find((s) => frame >= s.startFrame) ?? resolved.scenes[0];
        const cfg = story.meta.hud.countdown;
        let countdown: { cfg: CountdownCfg; sinceStart: number | null; stopped: boolean } | undefined;
        if (cfg) {
          const st = resolved.scenes.find((x) => x.def.id === cfg.startScene);
          const sp = cfg.stopScene ? resolved.scenes.find((x) => x.def.id === cfg.stopScene) : undefined;
          const started = st && frame >= st.startFrame;
          const stopped = !!(sp && frame >= sp.startFrame);
          countdown = { cfg, sinceStart: started ? (frame - st!.startFrame) / fps : null, stopped };
          if (stopped) countdown.sinceStart = ((sp!.startFrame - st!.startFrame) / fps);
        }
        return <Hud clock={story.meta.hud.clock} chapter={cur.def.chapter} time={t} countdown={countdown} />;
      })()}
      {story.meta.series && !story.meta.hud && (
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
