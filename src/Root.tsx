import React from "react";
import { Composition } from "remotion";
import { Story } from "./Story";
import { story } from "./storyData";
import { FPS, resolveStory } from "./engine/timing";

const fps = story.meta.fps ?? FPS;
const total = resolveStory(story).totalFrames;

export const Root: React.FC = () => (
  <Composition
    id="Main"
    component={Story}
    durationInFrames={total}
    fps={fps}
    width={1080}
    height={1920}
  />
);
