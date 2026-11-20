// Renders chosen frames of one cut to out/stills/, for checking the look without a full render.
//   node scripts/stills.mjs 75 150 340 470
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { mkdirSync } from "node:fs";

const [cut, ...frames] = process.argv.slice(2);
const root = new URL("..", import.meta.url).pathname;
const serveUrl = await bundle({ entryPoint: `${root}src/index.ts` });
const composition = await selectComposition({ serveUrl, id: `ZolMotion${cut}`, inputProps: { cut, music: false } });
mkdirSync(`${root}out/stills`, { recursive: true });
for (const f of frames.map(Number)) {
  const output = `${root}out/stills/${cut}-${String(f).padStart(4, "0")}.png`;
  await renderStill({ serveUrl, composition, frame: f, output, inputProps: { cut, music: false }, scale: 0.5 });
  console.log(output);
}
