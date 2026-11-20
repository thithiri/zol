import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, OffthreadVideo, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { CLIPS, type ClipId } from "../clips";
import { beats, C, F } from "../theme";

// ------------------------------------------------------------------ timing helpers

/** 0→1 spring that starts at `at` (frames into the scene). */
export function useIn(at: number, damping = 16, mass = 0.8) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - at, fps, config: { damping, mass, stiffness: 140 } });
}

/** Linear 0→1 between two frames, clamped, with an easing. */
export function useRamp(from: number, to: number, easing = Easing.inOut(Easing.cubic)) {
  const frame = useCurrentFrame();
  return interpolate(frame, [from, to], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing });
}

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Hex colour blend, for violet → coral and similar. */
export function blend(a: string, b: string, t: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  // Hex out, so callers can still append an alpha byte (`${color}aa`).
  return `#${x.map((v, i) => Math.round(mix(v, y[i], t)).toString(16).padStart(2, "0")).join("")}`;
}

// ------------------------------------------------------------------ scene shell

/** Every scene: a short fade in and out so hard cuts on the beat don't flash. */
export const Scene: React.FC<{ duration: number; children: React.ReactNode; fadeIn?: number; fadeOut?: number }> = ({
  duration, children, fadeIn = 4, fadeOut = 5,
}) => {
  const frame = useCurrentFrame();
  const opacity = Math.min(
    interpolate(frame, [0, fadeIn], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
    interpolate(frame, [duration - fadeOut, duration], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
  );
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
};

// ------------------------------------------------------------------ kinetic text

export type Seg = string | [string, string]; // plain text, or [text, colour]

/** Words rise in one after another at `at`, and leave upward at `out`. */
export const Words: React.FC<{
  text: Seg[] | string; at: number; out?: number; size?: number; color?: string; font?: string; weight?: number;
  align?: "left" | "center" | "right"; style?: React.CSSProperties; stagger?: number;
}> = ({ text, at, out, size = 72, color = C.mist, font = F.display, weight = 600, align = "center", style, stagger = 3 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const segs: [string, string][] = (typeof text === "string" ? [text] : text).map((s) => (typeof s === "string" ? [s, color] : s));
  const words = segs.flatMap(([t, c]) => t.split(" ").filter(Boolean).map((w) => [w, c] as const));
  const leave = out === undefined ? 0 : interpolate(frame, [out, out + 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start", gap: `0 ${size * 0.26}px`, fontFamily: font, fontWeight: weight, fontSize: size, lineHeight: 1.12, letterSpacing: font === F.display ? "-0.01em" : 0, ...style }}>
      {words.map(([w, c], i) => {
        const p = spring({ frame: frame - at - i * stagger, fps, config: { damping: 18, mass: 0.7, stiffness: 160 } });
        return (
          <span key={i} style={{ display: "inline-block", color: c, opacity: p * (1 - leave), transform: `translateY(${(1 - p) * size * 0.55 - leave * size * 0.4}px)`, filter: `blur(${(1 - p) * 6}px)` }}>
            {w}
          </span>
        );
      })}
    </div>
  );
};

/** Small mono label, e.g. "ZCASH" or "≈ 90 s". */
export const Mono: React.FC<{ children: React.ReactNode; at: number; size?: number; color?: string; style?: React.CSSProperties; caps?: boolean }> = ({
  children, at, size = 26, color = C.haze, style, caps,
}) => {
  const p = useIn(at, 20);
  return (
    <div style={{ fontFamily: F.mono, fontSize: size, color, letterSpacing: caps ? "0.18em" : 0, textTransform: caps ? "uppercase" : "none", opacity: p, transform: `translateY(${(1 - p) * 12}px)`, ...style }}>
      {children}
    </div>
  );
};

// ------------------------------------------------------------------ surfaces

export const Card: React.FC<{ children: React.ReactNode; style?: React.CSSProperties; glow?: string }> = ({ children, style, glow }) => (
  <div style={{
    background: `linear-gradient(180deg, ${C.raised}, ${C.night})`, border: `1.5px solid ${glow ?? C.line}`, borderRadius: 22,
    boxShadow: `0 30px 80px rgba(0,0,0,0.45)${glow ? `, 0 0 60px ${glow}33` : ""}`, ...style,
  }}>{children}</div>
);

/** A floating browser window: the drawn page, or the screen recording named in clips.ts. */
export const Browser: React.FC<{ url: string; width: number; height: number; clip?: ClipId; children: React.ReactNode; style?: React.CSSProperties }> = ({
  url, width, height, clip, children, style,
}) => {
  const src = clip ? CLIPS[clip] : undefined;
  return (
    <Card style={{ width, height, overflow: "hidden", ...style }}>
      <div style={{ height: 52, display: "flex", alignItems: "center", gap: 10, padding: "0 20px", borderBottom: `1px solid ${C.line}` }}>
        {[0, 1, 2].map((i) => <div key={i} style={{ width: 13, height: 13, borderRadius: 7, background: C.edge }} />)}
        <div style={{ marginLeft: 18, flex: 1, height: 30, borderRadius: 15, background: C.ink, display: "flex", alignItems: "center", padding: "0 16px", fontFamily: F.mono, fontSize: 17, color: C.haze }}>
          <span style={{ color: C.mint, marginRight: 8 }}>●</span>{url}
        </div>
      </div>
      <div style={{ position: "relative", height: height - 52 }}>
        {src ? <OffthreadVideo src={staticFile(src)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : children}
      </div>
    </Card>
  );
};

export const Button: React.FC<{ children: React.ReactNode; primary?: boolean; pressed?: number; style?: React.CSSProperties }> = ({ children, primary, pressed = 0, style }) => (
  <div style={{
    display: "inline-flex", alignItems: "center", justifyContent: "center", height: 64, padding: "0 30px", borderRadius: 14,
    fontFamily: F.text, fontWeight: 600, fontSize: 24,
    background: primary ? C.shield : "transparent", color: primary ? C.ink : C.mist, border: primary ? "none" : `1.5px solid ${C.edge}`,
    transform: `scale(${1 - 0.05 * Math.sin(Math.min(1, pressed) * Math.PI)})`, ...style,
  }}>{children}</div>
);

/** A tap: a ring that grows and fades from (x, y). */
export const Tap: React.FC<{ x: number; y: number; at: number }> = ({ x, y, at }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (frame < at) return null;
  return <div style={{ position: "absolute", left: x - 60 * t, top: y - 60 * t, width: 120 * t, height: 120 * t, borderRadius: "50%", border: `3px solid ${C.mist}`, opacity: 1 - t }} />;
};

// ------------------------------------------------------------------ brand pieces

/** The ZOL mark as its 10 squares; `shown(i)` gives each square's 0→1 appearance. */
export const Mark: React.FC<{ size: number; shown?: (i: number) => number }> = ({ size, shown = () => 1 }) => {
  const u = size / 23;
  const sq: [number, number, string][] = [
    [0, 0, C.mist], [6, 0, C.mist], [12, 0, C.mist], [18, 0, C.mist],
    [12, 6, C.shield], [6, 12, C.shield],
    [0, 18, C.mist], [6, 18, C.mist], [12, 18, C.mist], [18, 18, C.mist],
  ];
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      {sq.map(([x, y, c], i) => {
        const p = shown(i);
        return <div key={i} style={{ position: "absolute", left: x * u, top: y * u, width: 5 * u, height: 5 * u, background: c, opacity: Math.min(1, p * 1.4), transform: `scale(${p})` }} />;
      })}
    </div>
  );
};

export const Logo: React.FC<{ width: number; stacked?: boolean; style?: React.CSSProperties }> = ({ width, stacked, style }) => (
  <Img src={staticFile(stacked ? "zol-logo-stacked-on-dark.svg" : "zol-logo-on-dark.svg")} style={{ width, ...style }} />
);

/** A coin; violet when shielded, coral when public. */
export const Coin: React.FC<{ size: number; color?: string; label?: string; style?: React.CSSProperties }> = ({ size, color = C.shield, label = "ZEC", style }) => (
  <div style={{
    width: size, height: size, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
    // Opaque: a lit face over a solid ink base, so nothing behind the coin shows through.
    background: `radial-gradient(circle at 35% 30%, ${color}, ${color}cc 55%, ${color}88), ${C.ink}`,
    boxShadow: `0 0 ${size * 0.45}px ${color}88, 0 0 0 ${Math.max(4, size * 0.06)}px ${C.ink}`,
    fontFamily: F.display, fontWeight: 700, fontSize: size * 0.28, color: C.ink, ...style,
  }}>{label}</div>
);

/** The shielded vault: a violet shield with a soft glow. */
export const Vault: React.FC<{ size: number; pulse?: number; children?: React.ReactNode; color?: string }> = ({ size, pulse = 0, children, color = C.shield }) => (
  <div style={{ position: "relative", width: size, height: size, transform: `scale(${1 + 0.07 * pulse})` }}>
    <svg viewBox="0 0 100 100" width={size} height={size} style={{ position: "absolute", inset: 0, filter: `drop-shadow(0 0 ${18 + 30 * pulse}px ${color}aa)` }}>
      <path d="M50 4 L90 18 V48 C90 74 72 91 50 97 C28 91 10 74 10 48 V18 Z" fill={`${color}22`} stroke={color} strokeWidth={2.4} />
      <path d="M50 14 L81 25 V48 C81 68 67 82 50 87 C33 82 19 68 19 48 V25 Z" fill="none" stroke={`${color}66`} strokeWidth={1} />
    </svg>
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>{children}</div>
  </div>
);

// ------------------------------------------------------------------ icons (line style)

const paths: Record<string, React.ReactNode> = {
  coin: <><circle cx="12" cy="12" r="8" /><path d="M9 9h6l-6 6h6" /></>,
  chart: <><path d="M3 20h18" /><path d="M5 16l4-5 4 3 6-8" /></>,
  gavel: <><path d="M14 4l6 6" /><path d="M11 7l6 6" /><path d="M12.5 5.5l-4 4 6 6 4-4" /><path d="M9 12l-6 6" /><path d="M3 21h9" /></>,
  cards: <><rect x="4" y="6" width="11" height="14" rx="2" /><path d="M9 4h9a2 2 0 0 1 2 2v12" /></>,
  swap: <><path d="M4 8h14l-3-3" /><path d="M20 16H6l3 3" /></>,
  chat: <><path d="M4 5h16v11H9l-5 4z" /></>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  check: <><path d="M5 12l5 5 9-10" /></>,
  wallet: <><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M16 12h5" /><path d="M3 9h18" /></>,
  envelope: <><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 7l9 7 9-7" /></>,
  finger: <><path d="M12 4a7 7 0 0 0-7 7v3" /><path d="M19 11a7 7 0 0 0-4-6.3" /><path d="M9 20c1-2 1.5-4 1.5-7a1.5 1.5 0 0 1 3 0c0 3-.5 5.5-1.5 8" /><path d="M16 19c.6-1.8 1-3.8 1-6" /><path d="M7 17c.5-1.3.8-2.7.8-4.5" /></>,
};
export const Icon: React.FC<{ name: keyof typeof paths; size: number; color?: string; width?: number }> = ({ name, size, color = C.mist, width = 1.8 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
);

/** An app tile for the "Solana apps" grid and the games list. */
export const Tile: React.FC<{ icon: keyof typeof paths; label: string; size: number; tint?: string; style?: React.CSSProperties }> = ({ icon, label, size, tint = C.edge, style }) => (
  <Card glow={tint === C.edge ? undefined : tint} style={{ width: size, height: size, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: size * 0.08, ...style }}>
    <Icon name={icon} size={size * 0.36} color={tint === C.edge ? C.mist : tint} />
    <div style={{ fontFamily: F.text, fontWeight: 500, fontSize: size * 0.12, color: C.haze }}>{label}</div>
  </Card>
);

export { beats };
