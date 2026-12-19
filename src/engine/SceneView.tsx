import { DepthBack, DepthFront } from "../backgrounds/premiumDepth";
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { CameraKey, PopupDef, StoryData } from "../types";
import { BACKGROUND_LAYERS } from "../backgrounds";
import { Actor, WORLD_H, WORLD_W, buildKeys } from "../characters/Actor";
import { clamp, easeInOut, easeOutBack, findSegment, forwardFill, hash, lerp } from "./anim";
import { Fx } from "./Fx";
import { Subtitles } from "./Subtitles";
import { PremiumDefs, PremiumGrade, StyleContext } from "./premium";
import { countdownAt, resolveStory, type ResolvedScene } from "./timing";

type CamFull = { t: number; dur?: number; zoom: number; x: number; y: number; rot: number; shake: number };

const cameraAt = (keys: CamFull[], time: number): CamFull => {
  const { a, b, raw } = findSegment(keys, time, 1.2);
  const p = easeInOut(raw);
  return {
    t: time,
    zoom: lerp(a.zoom, b.zoom, p),
    x: lerp(a.x, b.x, p),
    y: lerp(a.y, b.y, p),
    rot: lerp(a.rot, b.rot, p),
    shake: lerp(a.shake, b.shake, p),
  };
};

const Popup: React.FC<{ p: PopupDef; time: number }> = ({ p, time }) => {
  const local = time - p.at;
  if (local < 0 || local > p.dur) return null;
  const inP = clamp(local / 0.22);
  const outP = clamp((p.dur - local) / 0.18);
  const style = p.style ?? "pop";
  const s = style === "slam" ? 2.4 - 1.4 * easeOutBack(inP, 1.6) : 0.3 + 0.7 * easeOutBack(inP, 2.2);
  const shake = style === "shake" ? Math.sin(local * 70) * 6 : 0;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: (p.y ?? 0.2) * WORLD_H,
        textAlign: "center",
        transform: `translateX(${shake}px) rotate(${p.rot ?? -4}deg) scale(${Math.max(0.01, s)})`,
        opacity: Math.min(inP * 1.5, outP),
        fontFamily: "'Arial Black', Impact, 'DejaVu Sans', sans-serif",
        fontWeight: 900,
        fontSize: p.size ?? 150,
        color: p.color ?? "#ffe14a",
        WebkitTextStroke: "18px #0b0b14",
        paintOrder: "stroke fill",
        textShadow: "0 12px 0 rgba(0,0,0,.4)",
        letterSpacing: 2,
        whiteSpace: "nowrap",
      }}
    >
      {p.text}
    </div>
  );
};

export const SceneView: React.FC<{ scene: ResolvedScene; story: StoryData }> = ({ scene, story }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = frame / fps;
  const def = scene.def;
  const layers = BACKGROUND_LAYERS[def.background];
  const fx = def.fx ?? [];
  const allScenes = useMemo(() => resolveStory(story), [story]);
  const cd = countdownAt(story, allScenes, scene.startFrame + frame);
  const clock = cd && cd.since !== null ? cd.since : time;
  const eta = cd && cd.since !== null ? cd.left : null;

  const camKeys = forwardFill<CameraKey, Omit<CamFull, "t" | "dur">>(
    def.camera && def.camera.length > 0 ? def.camera : [{ t: 0 }],
    { zoom: 1.06, x: 0.5, y: 0.5, rot: 0, shake: 0 },
  ) as unknown as CamFull[];
  const cam = cameraAt(camKeys, time);
  // Камера никогда не стоит: медленный наезд на всю сцену + «ручная» дрожь, сильнее в напряжённых сценах.
  const sceneSec = Math.max(1, scene.frames / fps);
  const tens = def.tension ?? 0.3;
  const push = 1 + 0.055 * easeInOut(clamp(time / sceneSec));
  const hx = Math.sin(time * 0.9) * 0.0045 + Math.sin(time * 2.3 + 1) * 0.0024;
  const hy = Math.cos(time * 0.8) * 0.0035 + Math.sin(time * 2.9 + 2) * 0.002;
  const roll = Math.sin(time * 0.7) * (0.12 + tens * 0.35);
  const zoom = Math.max(1, cam.zoom * push + Math.sin(time * 0.6) * 0.012) * (1 + Math.abs(cam.rot + roll) * 0.018);
  const halfW = 0.5 / zoom;
  const halfH = 0.5 / zoom;
  const fxPos = clamp(cam.x + hx, halfW, 1 - halfW);
  const fyPos = clamp(cam.y + hy, halfH, 1 - halfH);
  const shakeAmt = cam.shake * 18;
  const sh = Math.floor(time * 30);
  const shx = (hash(sh) - 0.5) * 2 * shakeAmt;
  const shy = (hash(sh + 99) - 0.5) * 2 * shakeAmt;

  const actors = def.characters.map((sc, i) => {
    const cdef = story.characters[sc.character];
    const keys = buildKeys(sc.timeline, cdef.kind === "cat");
    const line = scene.lines.find((l) => (l.mouth ?? l.speaker) === sc.character && time >= l.start - 0.03 && time <= l.end);
    const others = scene.lines.some((l) => (l.mouth ?? l.speaker) !== sc.character && (l.mouth ?? l.speaker) !== "narrator" && time >= l.start && time <= l.end);
    const speaking = line ? clamp(Math.min((time - line.start + 0.03) / 0.1, (line.end - time) / 0.1 + 0.2)) : 0;
    const seg = findSegment(keys, time, 0.4);
    const yNow = lerp(seg.a.y, seg.b.y, easeInOut(seg.raw));
    return { sc, cdef, keys, speaking, listening: others && !line ? 1 : 0, yNow, seed: i * 7 + sc.character.length * 3, id: sc.id ?? sc.character };
  });
  actors.sort((a, b) => a.yNow - b.yNow);

  const tint = def.tint;
  const premium = story.meta.style === "premium";
  // Параллакс: задний план смещается медленнее камеры, передний — быстрее, персонажи — с камерой.
  const pdx = (fxPos - 0.5) * WORLD_W * 0.085 + Math.sin(time * 0.4) * 5;
  const pdy = (fyPos - 0.5) * WORLD_H * 0.05;
  const backT = premium ? `translate(540 960) scale(1.12) translate(-540 -960) translate(${pdx.toFixed(1)} ${pdy.toFixed(1)})` : undefined;
  const frontT = premium ? `translate(${(-pdx * 0.5).toFixed(1)} ${(-pdy * 0.5).toFixed(1)})` : undefined;
  const warm = fx.includes("day") || fx.includes("glow_warm") || tens < 0.5;

  return (
    <StyleContext.Provider value={{ premium }}>
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          filter: premium ? "contrast(1.08) saturate(1.14)" : undefined,
        }}
      >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: WORLD_W,
          height: WORLD_H,
          transformOrigin: "0 0",
          transform: `translate(${WORLD_W / 2 + shx}px, ${WORLD_H / 2 + shy}px) rotate(${cam.rot + roll}deg) scale(${zoom}) translate(${-fxPos * WORLD_W}px, ${-fyPos * WORLD_H}px)`,
        }}
      >
        <svg width={WORLD_W} height={WORLD_H} viewBox={`0 0 ${WORLD_W} ${WORLD_H}`} style={{ position: "absolute", left: 0, top: 0 }}>
          {premium && <PremiumDefs />}
          <g transform={backT}>
            <layers.Back time={time} fx={fx} clock={clock} eta={eta} />
            {premium && <DepthBack bg={def.background} time={time} fx={fx} />}
          </g>
          <g filter={premium ? "url(#pm-light)" : undefined}>
          {actors.map((a) => (
            <Actor
              key={a.id}
              def={a.cdef}
              keys={a.keys}
              uid={`${def.id}-${a.id}`}
              time={time}
              speaking={a.speaking}
              listening={a.listening}
              seed={a.seed}
            />
          ))}
          </g>
          {premium && (
            <g transform={frontT}>
              <DepthFront bg={def.background} time={time} fx={fx} />
            </g>
          )}
          {layers.Front && (
            <g transform={frontT}>
              <layers.Front time={time} fx={fx} clock={clock} eta={eta} />
            </g>
          )}
        </svg>
        {tint && <div style={{ position: "absolute", inset: 0, background: tint.color, opacity: tint.opacity, mixBlendMode: "multiply" }} />}
      </div>
      </div>
      {premium && <PremiumGrade time={time} tension={tens} warm={warm} />}
      <Fx fx={fx} time={time} />
      {(def.popups ?? []).map((p, i) => (
        <Popup key={i} p={p} time={time} />
      ))}
      <Subtitles
        lines={scene.lines}
        time={time}
        speakerName={(s) => story.characters[s]?.name ?? s}
        speakerColor={(s) => story.characters[s]?.color ?? "#fff"}
        style={story.meta.subtitleStyle}
        premium={premium}
      />
    </AbsoluteFill>
    </StyleContext.Provider>
  );
};
