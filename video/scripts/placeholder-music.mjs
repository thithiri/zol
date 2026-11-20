// Placeholder music, one WAV per cut, built on the same bar grid as the video
// (src/timeline.json): a quiet intro with a riser, the drop on the logo, a driving middle,
// the breakdown under the privacy scene, the beat back in, and a final hit on the end card.
// It exists to check timing; replace it with a licensed track (see README.md).
//   node scripts/placeholder-music.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const root = new URL("..", import.meta.url).pathname;
const tl = JSON.parse(readFileSync(`${root}src/timeline.json`, "utf8"));
const SR = 44100;
const beatSec = 60 / tl.bpm;
const barSec = beatSec * tl.beatsPerBar;

// A deterministic noise source, so every render of the placeholder is identical.
let seed = 12345;
const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296) * 2 - 1;

// Am – F – C – G, one chord a bar.
const CHORDS = [[220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [130.81, 164.81, 196.0], [196.0, 246.94, 293.66]];

function render(cutId) {
  const cut = tl.cuts[cutId];
  let bar = 0;
  const marks = {};
  for (const [id, n] of cut.scenes) { marks[id] = { from: bar, to: bar + n }; bar += n; }
  const endBar = bar;
  const dropBar = marks.logo.from;
  const quiet = marks.privacy;
  const total = endBar * barSec + cut.tailSecs;
  const n = Math.ceil(total * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const add = (i, v, pan = 0) => { if (i >= 0 && i < n) { L[i] += v * (1 - pan); R[i] += v * (1 + pan); } };

  const section = (b) => (b < dropBar ? "intro" : b >= quiet.from && b < quiet.to ? "quiet" : b < endBar ? "drive" : "tail");

  // Pad: soft detuned triangles per chord, gliding between bars.
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const b = Math.floor(t / barSec);
    const chord = CHORDS[Math.min(b, endBar) % 4];
    const sec = section(b);
    const lvl = sec === "intro" ? 0.05 + 0.03 * Math.min(1, t / (dropBar * barSec)) : sec === "quiet" ? 0.08 : sec === "tail" ? 0.07 * Math.exp(-(t - endBar * barSec) * 2.2) : 0.065;
    let v = 0;
    for (const f of chord) for (const d of [-0.6, 0.6]) {
      const ph = ((t * (f + d)) % 1);
      v += (4 * Math.abs(ph - 0.5) - 1) * 0.33;
    }
    const swell = 0.75 + 0.25 * Math.sin((t / barSec) * Math.PI * 2 - Math.PI / 2);
    add(i, v * lvl * swell, Math.sin(t * 0.7) * 0.25);
  }

  const kick = (t0, gain = 1) => {
    const i0 = Math.round(t0 * SR);
    let ph = 0;
    for (let k = 0; k < SR * 0.45; k++) {
      const t = k / SR;
      const f = 45 + 95 * Math.exp(-t * 28);
      ph += f / SR;
      add(i0 + k, Math.sin(2 * Math.PI * ph) * Math.exp(-t * 7) * 0.8 * gain);
    }
  };
  const noiseHit = (t0, dur, decay, gain, bright = 0.6, pan = 0) => {
    const i0 = Math.round(t0 * SR);
    let lp = 0;
    for (let k = 0; k < SR * dur; k++) {
      const x = rnd();
      lp += (x - lp) * (1 - bright);
      add(i0 + k, (x - lp) * Math.exp(-(k / SR) * decay) * gain, pan);
    }
  };
  const snare = (t0) => {
    noiseHit(t0, 0.25, 18, 0.35, 0.35);
    const i0 = Math.round(t0 * SR);
    for (let k = 0; k < SR * 0.12; k++) add(i0 + k, Math.sin(2 * Math.PI * 185 * (k / SR)) * Math.exp(-(k / SR) * 30) * 0.25);
  };
  const bass = (t0, f, dur, gain = 0.32) => {
    const i0 = Math.round(t0 * SR);
    for (let k = 0; k < SR * dur; k++) {
      const t = k / SR;
      const env = Math.min(1, t * 200) * Math.exp(-t * 5);
      add(i0 + k, (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)) * env * gain);
    }
  };
  const riser = (t0, t1, gain = 0.25) => {
    const i0 = Math.round(t0 * SR);
    const len = Math.round((t1 - t0) * SR);
    let ph = 0;
    for (let k = 0; k < len; k++) {
      const p = k / len;
      ph += (200 + 1800 * p * p) / SR;
      add(i0 + k, (rnd() * 0.6 + Math.sin(2 * Math.PI * ph) * 0.25) * p * p * gain);
    }
  };

  for (let b = 0; b < endBar; b++) {
    const sec = section(b);
    const root = CHORDS[b % 4][0] / 4;
    for (let q = 0; q < 8; q++) {
      const t = b * barSec + q * (beatSec / 2);
      const onBeat = q % 2 === 0;
      if (sec === "intro") {
        if (b >= 1) noiseHit(t, 0.05, 60, onBeat ? 0.05 : 0.09, 0.85, 0.3);
        if (b >= 3 && onBeat && q === 0) kick(t, 0.35);
      } else if (sec === "drive") {
        if (onBeat) kick(t);
        if (q === 2 || q === 6) snare(t);
        noiseHit(t, 0.05, 55, onBeat ? 0.06 : 0.11, 0.85, 0.35);
        if (!onBeat) bass(t, root * 2, beatSec / 2);
      } else if (sec === "quiet") {
        if (q === 0) noiseHit(t, 0.4, 6, 0.04, 0.7);
      }
    }
  }
  riser((dropBar - 2) * barSec, dropBar * barSec);
  riser(quiet.to * barSec - barSec, quiet.to * barSec, 0.18);
  riser(endBar * barSec - barSec, endBar * barSec, 0.14);
  // The drop, the return from the breakdown, and the final hit.
  for (const [b, g] of [[dropBar, 1], [quiet.to, 0.8]]) { kick(b * barSec, 1.2 * g); noiseHit(b * barSec, 2.2, 2.4, 0.3 * g, 0.5); }
  kick(endBar * barSec, 1.4);
  noiseHit(endBar * barSec, cut.tailSecs + 0.5, 1.8, 0.4, 0.45);
  bass(endBar * barSec, 55, cut.tailSecs + 0.5, 0.5);

  // Fade in, normalise to -1 dBFS, 16-bit stereo WAV.
  const fadeIn = Math.round(0.5 * SR);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const g = i < fadeIn ? i / fadeIn : 1;
    L[i] *= g; R[i] *= g;
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  }
  const norm = 0.89 / peak;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * norm)) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * norm)) * 32767), 46 + i * 4);
  }
  mkdirSync(`${root}public/music`, { recursive: true });
  const out = `${root}public/music/placeholder-${cutId}.wav`;
  writeFileSync(out, buf);
  console.log(`${out}  ${total.toFixed(1)} s  drop at ${(dropBar * barSec).toFixed(0)} s, breakdown ${(quiet.from * barSec).toFixed(0)}–${(quiet.to * barSec).toFixed(0)} s, hit at ${(endBar * barSec).toFixed(0)} s`);
}

for (const id of Object.keys(tl.cuts)) render(id);
