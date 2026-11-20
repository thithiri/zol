import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BAR, C } from "../theme";

/** The one background under every scene: ink, a slow violet glow, a drifting grid, and a
 * faint pulse on each bar once the music has dropped (`pulseFrom`). */
export const Background: React.FC<{ pulseFrom: number; quietFrom?: number; quietTo?: number }> = ({ pulseFrom, quietFrom = -1, quietTo = -1 }) => {
  const frame = useCurrentFrame();
  const inBar = (frame % BAR) / BAR;
  const quiet = frame >= quietFrom && frame < quietTo;
  const pulse = frame >= pulseFrom && !quiet ? Math.exp(-inBar * 7) : 0;
  const gx = (frame * 0.35) % 80;
  const gy = (frame * 0.2) % 80;
  const glowX = 50 + 18 * Math.sin(frame / 160);
  const glowY = 42 + 10 * Math.cos(frame / 210);
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <AbsoluteFill style={{ background: `radial-gradient(1100px 700px at ${glowX}% ${glowY}%, ${C.night} 0%, ${C.ink} 70%)` }} />
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${C.line} 1px, transparent 1px), linear-gradient(90deg, ${C.line} 1px, transparent 1px)`,
          backgroundSize: "80px 80px",
          backgroundPosition: `${gx}px ${gy}px`,
          opacity: 0.22 + 0.12 * pulse,
          maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
        }}
      />
      <AbsoluteFill style={{ background: `radial-gradient(900px 500px at 50% 50%, ${C.shield}${Math.round(10 + 22 * pulse).toString(16).padStart(2, "0")}, transparent 70%)` }} />
      <AbsoluteFill style={{ boxShadow: "inset 0 0 240px rgba(0,0,0,0.65)", opacity: interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" }) }} />
    </AbsoluteFill>
  );
};
