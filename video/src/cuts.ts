import timeline from "./timeline.json";
import { bars, FPS } from "./theme";

export type CutId = keyof typeof timeline.cuts;
export type SceneId = string;
export interface Placed { id: SceneId; from: number; duration: number }

/** Scenes of a cut placed on the bar grid, and its total length in frames. */
export function placed(cut: CutId): { scenes: Placed[]; total: number; tail: number } {
  const c = timeline.cuts[cut];
  let from = 0;
  const scenes = c.scenes.map(([id, n]) => {
    const p = { id: id as string, from, duration: bars(n as number) };
    from += p.duration;
    return p;
  });
  const tail = Math.round(c.tailSecs * FPS);
  return { scenes, total: from + tail, tail };
}

/** The music for each cut: a placeholder generated on the same grid (npm run music). Point this
 * at a licensed track (in public/music/) once one is chosen. */
export const MUSIC: Record<CutId, string> = {
  "75": "music/placeholder-75.wav",
  "60": "music/placeholder-60.wav",
  "90": "music/placeholder-90.wav",
};
