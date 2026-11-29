/**
 * Imports an animation drawn on a flat magenta background (for example in the Gemini app) as see-through
 * pictures that work on both the light and the dark theme.
 *
 *   node scripts/import-cutout.mjs <sheet.jpg> <exercise-id>
 *
 * The sheet holds four consecutive moments of a repetition in a 2 by 2 grid. The generator moves the scene a
 * little between them, so each frame is first fitted over the first one by its lower part (legs, bench, feet of
 * the rack), which then takes the very same pixels in all four. Writes:
 *
 *   public/exercises/frames/<id>.png   the four frames in a row, for the animation
 *   public/exercises/<id>.png          first and last frame side by side (960 by 480)
 *   public/exercises/thumbs/<id>.png   the first frame, for lists
 *
 * removes the older JPG versions of that exercise and rebuilds the manifest.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Jimp } from 'jimp';
import { POSES } from './illustration-poses.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'public', 'exercises');
const [source, id] = process.argv.slice(2);
if (!source || !(id in POSES)) throw new Error('Usage: node scripts/import-cutout.mjs <sheet.jpg> <exercise-id>');

/** Makes the magenta see-through and takes its cast off the edges. */
function keyOut(image) {
  const d = image.bitmap.data;
  for (let i = 0; i < d.length; i += 4) {
    const spill = Math.max(0, Math.min(d[i], d[i + 2]) - d[i + 1]);
    const alpha = 1 - Math.min(1, Math.max(0, (spill - 24) / 190));
    d[i] -= spill;
    d[i + 2] -= spill;
    if (alpha > 0 && alpha < 1) for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, Math.round(d[i + k] / Math.max(alpha, 0.5)));
    d[i + 3] = Math.round(alpha * 255);
  }
}

const sheet = await Jimp.fromBuffer(readFileSync(source));
keyOut(sheet);
const half = Math.floor(sheet.bitmap.width / 2);
const frames = [[0, 0], [half, 0], [0, half], [half, half]].map(([x, y]) => sheet.clone().crop({ x, y, w: half, h: half }));
// Compression noise along the lower edge is not part of the drawing.
for (const q of frames) for (let y = half - 14; y < half; y++) for (let x = 0; x < half; x++) q.bitmap.data[(y * half + x) * 4 + 3] = 0;

/** Brightness per pixel, -1 where see-through. */
function grey(image) {
  const d = image.bitmap.data;
  const out = new Float32Array(half * half);
  for (let p = 0; p < half * half; p++) out[p] = d[p * 4 + 3] > 128 ? (d[p * 4] + d[p * 4 + 1] + d[p * 4 + 2]) / 765 : -1;
  return out;
}

const reference = grey(frames[0]);
const STILL_FROM = Math.round(half * 0.56);

/** How much the lower part differs from the first frame with the frame scaled by `s` and moved by `dx`, `dy`. */
function difference(g, s, dx, dy, step) {
  let sum = 0;
  let n = 0;
  for (let y = STILL_FROM; y < half; y += step)
    for (let x = 0; x < half; x += step) {
      const sx = Math.round((x - dx) / s);
      const sy = Math.round((y - dy) / s);
      const v = sx >= 0 && sx < half && sy >= 0 && sy < half ? g[sy * half + sx] : -1;
      const r = reference[y * half + x];
      if (v < 0 && r < 0) continue;
      sum += Math.min(0.6, Math.abs(v - r));
      n++;
    }
  return sum / n;
}

const range = (a, b, d) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, k) => a + k * d);

function fit(frame) {
  const g = grey(frame);
  let best = { c: Infinity, s: 1, dx: 0, dy: 0 };
  const search = (scales, xs, ys, step) => {
    for (const s of scales)
      for (const dx of xs)
        for (const dy of ys) {
          const c = difference(g, s, dx, dy, step);
          if (c < best.c) best = { c, s, dx, dy };
        }
  };
  search(range(0.92, 1.08, 0.02), range(-72, 72, 8), range(-72, 72, 8), 6);
  const rough = best;
  best = { ...best, c: Infinity };
  search(range(rough.s - 0.015, rough.s + 0.015, 0.005), range(rough.dx - 16, rough.dx + 16, 2), range(rough.dy - 16, rough.dy + 16, 2), 3);
  const moved = new Jimp({ width: half, height: half, color: 0x00000000 });
  moved.composite(frame.clone().resize({ w: Math.round(half * best.s), h: Math.round(half * best.s) }), Math.round(best.dx), Math.round(best.dy));
  return moved;
}

const aligned = frames.map((frame, i) => (i ? fit(frame) : frame));

// Below the line where nothing moves every frame takes the first one's pixels, blended over a short band.
const SAME_FROM = Math.round(half * 0.66);
const BAND = 30;
for (let i = 1; i < 4; i++) {
  const a = aligned[i].bitmap.data;
  const r = aligned[0].bitmap.data;
  for (let y = SAME_FROM - BAND; y < half; y++) {
    const t = Math.min(1, (y - (SAME_FROM - BAND)) / BAND);
    for (let p = y * half * 4; p < (y + 1) * half * 4; p++) a[p] = Math.round(a[p] * (1 - t) + r[p] * t);
  }
}

// One square crop for all four.
let x0 = half;
let y0 = half;
let x1 = 0;
let y1 = 0;
for (const q of aligned)
  for (let y = 0; y < half; y++)
    for (let x = 0; x < half; x++)
      if (q.bitmap.data[(y * half + x) * 4 + 3] > 128) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
const side = Math.min(half, Math.round(Math.max(x1 - x0, y1 - y0) * 1.04));
const left = Math.max(0, Math.min(half - side, Math.round((x0 + x1 - side) / 2)));
const top = Math.max(0, Math.min(half - side, Math.round((y0 + y1 - side) / 2)));
const done = aligned.map((q) => q.crop({ x: left, y: top, w: side, h: side }).resize({ w: 600, h: 600 }));

const strip = new Jimp({ width: 2400, height: 600, color: 0x00000000 });
done.forEach((f, i) => strip.composite(f, i * 600, 0));
const pose = new Jimp({ width: 960, height: 480, color: 0x00000000 });
[done[0], done[3]].forEach((f, i) => pose.composite(f.clone().resize({ w: 480, h: 480 }), i * 480, 0));
// Lists show one position, large enough to recognise, in the same 320 by 239 tile as the other exercises.
const thumb = new Jimp({ width: 320, height: 239, color: 0x00000000 });
thumb.composite(done[0].clone().resize({ w: 239, h: 239 }), 40, 0);

for (const [folder, image] of [['frames', strip], ['', pose], ['thumbs', thumb]]) {
  mkdirSync(join(DIR, folder), { recursive: true });
  writeFileSync(join(DIR, folder, `${id}.png`), await image.getBuffer('image/png'));
  rmSync(join(DIR, folder, `${id}.jpg`), { force: true });
}
execFileSync(process.execPath, [join(ROOT, 'scripts', 'generate-illustrations.mjs'), '--manifest'], { stdio: 'inherit' });
console.log(`Imported ${id}.`);
