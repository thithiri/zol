import { loadFont as loadDisplay } from "@remotion/google-fonts/ChakraPetch";
import { loadFont as loadText } from "@remotion/google-fonts/IBMPlexSans";
import { loadFont as loadMono } from "@remotion/google-fonts/IBMPlexMono";
import timeline from "./timeline.json";

// The site's brand (web/src/brand.css): violet = shielded, coral = public, mint = done.
export const C = {
  ink: "#0c0720",
  night: "#140c2e",
  raised: "#1a1139",
  line: "#2a2150",
  edge: "#3a3068",
  mist: "#edecfa",
  haze: "#a39cc8",
  shield: "#a374ff",
  mint: "#45f0c3",
  flare: "#ff8466",
} as const;

export const F = {
  display: loadDisplay("normal", { weights: ["500", "600", "700"], subsets: ["latin"] }).fontFamily,
  text: loadText("normal", { weights: ["400", "500", "600"], subsets: ["latin"] }).fontFamily,
  mono: loadMono("normal", { weights: ["400", "500"], subsets: ["latin"] }).fontFamily,
};

export const FPS = timeline.fps;
/** Frames per beat and per bar at the timeline's tempo (120 BPM, 30 fps: 15 and 60). */
export const BEAT = (60 / timeline.bpm) * FPS;
export const BAR = BEAT * timeline.beatsPerBar;
export const beats = (n: number) => Math.round(n * BEAT);
export const bars = (n: number) => Math.round(n * BAR);
export const W = 1920;
export const H = 1080;
