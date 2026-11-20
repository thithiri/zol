import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { blend, Coin, Logo, Mark, Mono, Scene, Tile, useIn, useRamp, Vault, Words } from "../components/kit";
import { beats, C, F } from "../theme";

type P = { duration: number };

const LEFT = 560;
const RIGHT = 1360;
const MID_Y = 450;
const APPS: [Parameters<typeof Tile>[0]["icon"], string][] = [
  ["coin", "Games"], ["chart", "Markets"], ["gavel", "Auctions"],
  ["swap", "Swaps"], ["cards", "Cards"], ["chat", "Social"],
];

/** The Solana side: six app tiles. `seen` (0→1) tints them coral, as if they all watch. */
const AppGrid: React.FC<{ pop?: (i: number) => number; seen?: number }> = ({ pop = () => 1, seen = 0 }) => (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 150px)", gap: 22 }}>
    {APPS.map(([icon, label], i) => {
      const p = pop(i);
      return (
        <div key={label} style={{ opacity: p, transform: `translateY(${(1 - p) * 30}px) scale(${0.9 + 0.1 * p})` }}>
          <Tile icon={icon} label={label} size={150} tint={seen > 0.02 ? blend(C.edge, C.flare, seen) : C.edge} />
        </div>
      );
    })}
  </div>
);

const Side: React.FC<{ x: number; label: string; labelAt: number; children: React.ReactNode }> = ({ x, label, labelAt, children }) => (
  <div style={{ position: "absolute", left: x, top: MID_Y, transform: "translate(-50%, -50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
    <Mono at={labelAt} caps size={24}>{label}</Mono>
    {children}
  </div>
);

/** 1. Private money on one side, useful apps on the other, drifting apart. */
export const TwoWorlds: React.FC<P> = ({ duration }) => {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, duration], [0, 60], { easing: Easing.out(Easing.quad) });
  const vaultIn = useIn(beats(0.5), 14);
  const glow = 0.5 + 0.5 * Math.sin(frame / 9);
  const gap = useRamp(beats(4), beats(8));
  const pop = (i: number) => {
    const at = beats(3 + i * 0.5);
    return Math.max(0, Math.min(1, (frame - at) / 8));
  };
  return (
    <Scene duration={duration} fadeIn={10}>
      <Side x={LEFT - drift} label="Zcash" labelAt={beats(1)}>
        <div style={{ opacity: vaultIn, transform: `scale(${0.85 + 0.15 * vaultIn})` }}>
          <Vault size={330} pulse={0.3 * glow}><Coin size={120} /></Vault>
        </div>
      </Side>
      <Side x={RIGHT + drift} label="Solana" labelAt={beats(3)}>
        <AppGrid pop={pop} />
      </Side>
      {/* The gap between them */}
      <div style={{ position: "absolute", left: 960 - 1, top: 160, width: 2, height: 620 * gap, background: `linear-gradient(${C.edge}, transparent)`, opacity: 0.8 }} />
      <div style={{ position: "absolute", left: LEFT - drift - 400, width: 800, top: 820 }}>
        <Words text="Private money." at={beats(2)} size={64} />
      </div>
      <div style={{ position: "absolute", left: RIGHT + drift - 400, width: 800, top: 820 }}>
        <Words text="Useful apps." at={beats(6)} size={64} />
      </div>
    </Scene>
  );
};

/** 2. A ZEC coin crosses to the apps and turns public: everyone can see it. */
export const PickOne: React.FC<P> = ({ duration }) => {
  const frame = useCurrentFrame();
  const t = useRamp(beats(1), beats(6), Easing.inOut(Easing.cubic));
  const from = { x: LEFT - 60, y: MID_Y + 30 };
  const to = { x: RIGHT + 60, y: MID_Y + 30 };
  const x = from.x + (to.x - from.x) * t;
  const y = from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 170;
  const exposed = interpolate(x, [900, 1020], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const coin = blend(C.shield, C.flare, exposed);
  const seen = useRamp(beats(5), beats(7));
  return (
    <Scene duration={duration}>
      <Side x={LEFT - 60} label="Zcash" labelAt={-30}>
        <Vault size={330} pulse={0.15} />
      </Side>
      <Side x={RIGHT + 60} label="Solana" labelAt={-30}>
        <AppGrid seen={seen} />
      </Side>
      <div style={{ position: "absolute", left: 960 - 1, top: 160, width: 2, height: 620, background: `linear-gradient(${C.edge}, transparent)`, opacity: 0.8 }} />
      {/* A spotlight on the coin once it is public */}
      <div style={{ position: "absolute", left: x - 220, top: y - 220, width: 440, height: 440, borderRadius: "50%", background: `radial-gradient(circle, ${C.flare}44, transparent 65%)`, opacity: exposed }} />
      <div style={{ position: "absolute", left: x - 60, top: y - 60 }}>
        <Coin size={120} color={coin} />
      </div>
      <div style={{ position: "absolute", left: RIGHT + 60 - 250, width: 500, top: MID_Y + 240, textAlign: "center", opacity: exposed }}>
        <Mono at={beats(3.5)} color={C.flare} size={24} caps>visible to everyone</Mono>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 830 }}>
        <Words text={["Today, you", ["pick one.", C.flare]]} at={beats(6)} size={78} />
      </div>
    </Scene>
  );
};

/** 3. The two sides close in and the ZOL mark builds, square by square, into the drop. */
export const Assemble: React.FC<P> = ({ duration }) => {
  const frame = useCurrentFrame();
  const close = useRamp(0, beats(4), Easing.in(Easing.cubic));
  const order = [0, 1, 2, 3, 4, 5, 9, 8, 7, 6];
  const shown = (i: number) => {
    const at = beats(1) + order.indexOf(i) * 5;
    return Math.max(0, Math.min(1, (frame - at) / 6));
  };
  const grow = interpolate(frame, [0, duration], [0.9, 1.08]);
  return (
    <Scene duration={duration} fadeOut={2}>
      <div style={{ position: "absolute", left: LEFT - 60 + close * 400, top: MID_Y, transform: `translate(-50%, -50%) scale(${1 - close * 0.6})`, opacity: 1 - close }}>
        <Vault size={330} />
      </div>
      <div style={{ position: "absolute", left: RIGHT + 60 - close * 400, top: MID_Y, transform: `translate(-50%, -50%) scale(${1 - close * 0.6})`, opacity: 1 - close }}>
        <AppGrid />
      </div>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ transform: `scale(${grow})` }}>
          <Mark size={300} shown={shown} />
        </div>
      </AbsoluteFill>
    </Scene>
  );
};

/** 4. The drop: the full logo, and the promise. */
export const LogoHit: React.FC<P> = ({ duration }) => {
  const frame = useCurrentFrame();
  const p = useIn(0, 11, 0.6);
  const flash = interpolate(frame, [0, 10], [0.55, 0], { extrapolateRight: "clamp" });
  return (
    <Scene duration={duration} fadeIn={1}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 70 }}>
        <div style={{ transform: `scale(${1.25 - 0.25 * p})`, filter: `drop-shadow(0 0 ${40 * (1 - p) + 24}px ${C.shield}66)` }}>
          <Logo width={980} />
        </div>
        <div style={{ height: 90 }}>
          <Words text={[["Zcash privacy.", C.shield], "Solana apps."]} at={beats(1.5)} size={70} />
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: C.mist, opacity: flash, mixBlendMode: "screen" }} />
      <div style={{ position: "absolute", bottom: 60, left: 0, right: 0, textAlign: "center", fontFamily: F.mono, fontSize: 22, color: C.haze, opacity: useRamp(beats(4), beats(5)) }}>
        ZOL · the Zcash Operating Layer
      </div>
    </Scene>
  );
};
