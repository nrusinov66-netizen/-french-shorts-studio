import type { LineDef, SceneDef, StoryData } from "../types";

export const FPS = 60;
export const DEFAULT_TRANSITION = 0.4;

export type ResolvedLine = LineDef & { start: number; end: number; index: number };

export type ResolvedScene = {
  def: SceneDef;
  index: number;
  startFrame: number;
  frames: number;
  lines: ResolvedLine[];
  /** Сколько кадров занимает входной переход этой сцены (0 = резкая склейка). */
  transitionFrames: number;
  /** Сколько кадров сцену нужно «дотянуть» под входной переход следующей. */
  tailFrames: number;
};

export type ResolvedStory = {
  scenes: ResolvedScene[];
  storyFrames: number;
  endCardFrames: number;
  totalFrames: number;
};

export const estimateLineDuration = (text: string): number => {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1.2, words * 0.36 + 0.4);
};

const GAP = 0.18;
const TAIL = 0.55;

export function resolveLines(def: SceneDef): ResolvedLine[] {
  const out: ResolvedLine[] = [];
  let cursor = 0.15;
  def.lines.forEach((line, index) => {
    const start = line.at ?? cursor;
    const dur = line.dur ?? estimateLineDuration(line.text);
    out.push({ ...line, start, end: start + dur, index });
    cursor = start + dur + GAP;
  });
  return out;
}

export function sceneSeconds(def: SceneDef): number {
  const lines = resolveLines(def);
  const lastEnd = lines.reduce((m, l) => Math.max(m, l.end), 0);
  return def.duration ?? lastEnd + TAIL;
}

export function resolveStory(story: StoryData): ResolvedStory {
  const fps = story.meta.fps ?? FPS;
  const scenes: ResolvedScene[] = [];
  let cursor = 0;
  story.scenes.forEach((def, index) => {
    const frames = Math.max(1, Math.round(sceneSeconds(def) * fps));
    const tr = def.transition;
    const transitionFrames =
      index === 0 || !tr || tr.type === "cut" ? 0 : Math.round((tr.dur ?? DEFAULT_TRANSITION) * fps);
    scenes.push({
      def,
      index,
      startFrame: cursor,
      frames,
      lines: resolveLines(def),
      transitionFrames,
      tailFrames: 0,
    });
    cursor += frames;
  });
  scenes.forEach((s, i) => {
    const next = scenes[i + 1];
    s.tailFrames = next ? next.transitionFrames : 0;
  });
  const endCardFrames = story.meta.endCard
    ? Math.round((story.meta.endCardDuration ?? 3) * fps)
    : 0;
  return { scenes, storyFrames: cursor, endCardFrames, totalFrames: cursor + endCardFrames };
}
