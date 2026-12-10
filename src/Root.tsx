import React from "react";
import { Composition, useCurrentFrame, useVideoConfig, interpolate, Easing } from "remotion";

const DemoVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleOpacity = interpolate(frame, [0, 18, 70, 90], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const titleY = interpolate(frame, [0, 25], [70, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const pulse = 1 + Math.sin((frame / fps) * Math.PI * 2) * 0.025;

  return (
    <div style={{
      width: "100%", height: "100%", background: "#111827", color: "white",
      display: "flex", flexDirection: "column", justifyContent: "center",
      alignItems: "center", fontFamily: "Arial, sans-serif", overflow: "hidden",
      position: "relative"
    }}>
      <div style={{
        position: "absolute", width: 900, height: 900, borderRadius: "50%",
        background: "radial-gradient(circle, #2563eb55 0%, #11182700 70%)",
        transform: `scale(${pulse})`
      }} />
      <div style={{
        position: "absolute", top: 210, fontSize: 28, letterSpacing: 8,
        color: "#93c5fd", fontWeight: 700
      }}>UNE HISTOIRE INCROYABLE</div>
      <div style={{
        opacity: titleOpacity, transform: `translateY(${titleY}px)`,
        fontSize: 94, lineHeight: 1.08, fontWeight: 900, textAlign: "center",
        maxWidth: 900, padding: 40, zIndex: 1
      }}>
        IL PENSAIT QUE<br />C'ÉTAIT IMPOSSIBLE…
      </div>
      <div style={{
        position: "absolute", bottom: 230, fontSize: 30, color: "#d1d5db",
        letterSpacing: 2
      }}>FRENCH SHORTS STUDIO • TEST</div>
    </div>
  );
};

export const Root: React.FC = () => (
  <Composition
    id="Main"
    component={DemoVideo}
    durationInFrames={1800}
    fps={30}
    width={1080}
    height={1920}
  />
);