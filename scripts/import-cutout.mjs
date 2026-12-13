/**
 * Imports an animation drawn on a flat magenta background (for example in the Gemini app) as see-through
 * pictures that work on both the light and the dark theme.
 *
 *   node scripts/import-cutout.mjs <sheet.jpg> <exercise-id> [still-from] [--no-copy] [--reach=160]
 *
 * `still-from` (default 0.66) is the share of the frame's height below which nothing moves. Raise it when hands or
 * weights hang low, for example 0.72 for a lateral raise, or parts of the first frame get copied into the others.
 *
 * The sheet holds four consecutive moments of a repetition in a 2 by 2 grid. The generator moves the scene a
 * little between them, so each frame is first fitted over the first one by its lower part (legs, bench, feet of
 * the rack), which then takes the very same pixels in all four. Writes:
 *
 *   public/exercises/frames/<id>.webp   the four frames in a row, for the animation
 *   public/exercises/<id>.webp          first and last frame side by side (960 by 480)
 *   public/exercises/thumbs/<id>.webp   the first frame, for lists
 *
 * removes any older PNG or JPG versions of that exercise and rebuilds the manifest.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Jimp } from 'jimp';
import { POSES } from './illustration-poses.mjs';
import { strengthenCutout } from './cutout-contrast.mjs';
import { writeWebp } from './webp.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'public', 'exercises');
const args = process.argv.slice(2);
// --no-copy: the frames are only fitted by their lower part, which is not made identical. For exercises where the
// whole body moves (pull-up), copying the first frame's lower part would leave its feet in the other frames.
const copyStill = !args.includes('--no-copy');
// --reach=N: how far (in pixels of the sheet) a frame may be moved when fitted. Keep it small when weights pass
// through the lower part, or the fit may follow them instead of the feet.
const reach = Number(args.find((a) => a.startsWith('--reach='))?.slice(8) ?? 160);
const [source, id, stillArg] = args.filter((a) => !a.startsWith('--'));
const still = Number(stillArg ?? 0.66);
if (!(still > 0.3 && still < 0.95)) throw new Error('still-from must be between 0.3 and 0.95');
if (!source || !(id in POSES)) throw new Error('Usage: node scripts/import-cutout.mjs <sheet.jpg> <exercise-id>');

/** How magenta a pixel is: how much red and blue stand above green. */
const magenta = (d, i) => Math.max(0, Math.min(d[i], d[i + 2]) - d[i + 1]);

/**
 * Makes the magenta see-through and takes its cast off the edges. The generator sometimes paints a duller pink
 * instead of #ff00ff, so the strength is measured against the background actually found in the sheet's corners.
 */
function keyOut(image) {
  const { width: w, height: h, data: d } = image.bitmap;
  // Corners, and points a little inside them in case the generator drew a white frame around the sheet.
  const points = [];
  for (const f of [0, 0.03, 0.06])
    for (const [fx, fy] of [
      [f, f],
      [1 - f, f],
      [f, 1 - f],
      [1 - f, 1 - f],
    ])
      points.push(Math.min(h - 1, Math.round(fy * (h - 1))) * w + Math.min(w - 1, Math.round(fx * (w - 1))));
  const samples = points.map((p) => magenta(d, p * 4)).sort((a, b) => a - b);
  const background = samples[Math.floor(samples.length * 0.75)];
  if (background < 40) throw new Error('The sheet background is not magenta');
  const scale = Math.max(1, 230 / background);
  for (let i = 0; i < d.length; i += 4) {
    const cast = magenta(d, i);
    const spill = cast * scale;
    const alpha = 1 - Math.min(1, Math.max(0, (spill - 24) / 190));
    d[i] -= cast;
    d[i + 2] -= cast;
    if (alpha > 0 && alpha < 1) for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, Math.round(d[i + k] / Math.max(alpha, 0.5)));
    d[i + 3] = Math.round(alpha * 255);
  }
}

/**
 * The generator sometimes draws white lines or frames between the four pictures. Near-white pixels joined to the
 * sheet's edge are made see-through; the figures (light grey) and everything inside them stay.
 */
function dropWhiteLines(image) {
  const { width: w, height: h, data: d } = image.bitmap;
  const white = (p) => d[p * 4 + 3] > 0 && Math.min(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]) > 232;
  const seen = new Uint8Array(w * h);
  const stack = [];
  const visit = (p) => {
    if (!seen[p] && white(p)) {
      seen[p] = 1;
      stack.push(p);
    }
  };
  for (let x = 0; x < w; x++) {
    visit(x);
    visit((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    visit(y * w);
    visit(y * w + w - 1);
  }
  let n = 0;
  while (stack.length) {
    const p = stack.pop();
    n++;
    const x = p % w;
    if (x > 0) visit(p - 1);
    if (x < w - 1) visit(p + 1);
    if (p >= w) visit(p - w);
    if (p < w * (h - 1)) visit(p + w);
  }
  if (n === 0) return 0;
  // The lines' soft edges against the magenta are grey rather than white: clear a few pixels around them too.
  const R = 4;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!seen[y * w + x]) continue;
      for (let dy = -R; dy <= R; dy++)
        for (let dx = -R; dx <= R; dx++) {
          const yy = y + dy;
          const xx = x + dx;
          if (yy >= 0 && yy < h && xx >= 0 && xx < w) d[(yy * w + xx) * 4 + 3] = 0;
        }
    }
  return n;
}

const sheet = await Jimp.fromBuffer(readFileSync(source));
keyOut(sheet);
if (dropWhiteLines(sheet) > 0) console.log('Removed white lines between the pictures.');
const quarter = Math.floor(sheet.bitmap.width / 2);
// A drawing may reach over the middle of the sheet (a plate raised overhead), so the sheet is not cut along its
// middle lines. Each separate shape goes to the frame its centre lies in, and frames get a margin on every side.
const MARGIN = Math.round(quarter * 0.12);
const half = quarter + 2 * MARGIN;

/** Which frame (0 to 3) each pixel belongs to, -1 for background and for specks of compression noise. */
function shapesByFrame(image) {
  const { width: w, height: h, data: d } = image.bitmap;
  const label = new Int32Array(w * h).fill(-1);
  const owner = [];
  const stack = new Int32Array(w * h);
  for (let start = 0; start < w * h; start++) {
    if (label[start] !== -1 || d[start * 4 + 3] <= 40) continue;
    const id = owner.length;
    let top = 0;
    let n = 0;
    let sx = 0;
    let sy = 0;
    stack[top++] = start;
    label[start] = id;
    while (top) {
      const p = stack[--top];
      const x = p % w;
      const y = (p - x) / w;
      n++;
      sx += x;
      sy += y;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1])
        if (q >= 0 && label[q] === -1 && d[q * 4 + 3] > 40) {
          label[q] = id;
          stack[top++] = q;
        }
    }
    owner.push(n < 300 ? -1 : (sx / n >= quarter ? 1 : 0) + (sy / n >= quarter ? 2 : 0));
  }
  return { label, owner };
}

const { label, owner } = shapesByFrame(sheet);
const frames = [0, 1, 2, 3].map((i) => {
  const frame = new Jimp({ width: half, height: half, color: 0x00000000 });
  const qx = (i % 2) * quarter - MARGIN;
  const qy = Math.floor(i / 2) * quarter - MARGIN;
  const s = sheet.bitmap;
  for (let y = 0; y < half; y++)
    for (let x = 0; x < half; x++) {
      const sx = x + qx;
      const sy = y + qy;
      if (sx < 0 || sy < 0 || sx >= s.width || sy >= s.height) continue;
      const p = sy * s.width + sx;
      if (label[p] === -1 || owner[label[p]] !== i) continue;
      s.data.copy(frame.bitmap.data, (y * half + x) * 4, p * 4, p * 4 + 4);
    }
  return frame;
});

/** Brightness per pixel, -1 where see-through. */
function grey(image) {
  const d = image.bitmap.data;
  const out = new Float32Array(half * half);
  for (let p = 0; p < half * half; p++) out[p] = d[p * 4 + 3] > 128 ? (d[p * 4] + d[p * 4 + 1] + d[p * 4 + 2]) / 765 : -1;
  return out;
}

// --ref=N: the frame (0 to 3) the others are fitted to; pick a later one when the first is drawn out of place.
const ref = Number(args.find((a) => a.startsWith('--ref='))?.slice(6) ?? 0);
const reference = grey(frames[ref]);
// The frames are fitted by a slightly taller band than the one later made identical when the still part is low.
// `still` is a share of the sheet's quarter; frames have a margin around it.
const STILL_FROM = Math.round(MARGIN + quarter * (still - (still > 0.7 ? 0.04 : 0.1)));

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
  search(range(0.92, 1.08, 0.02), range(-reach, reach, 8), range(-reach, reach, 8), 6);
  const rough = best;
  best = { ...best, c: Infinity };
  search(range(rough.s - 0.015, rough.s + 0.015, 0.005), range(rough.dx - 16, rough.dx + 16, 2), range(rough.dy - 16, rough.dy + 16, 2), 3);
  const moved = new Jimp({ width: half, height: half, color: 0x00000000 });
  moved.composite(
    frame.clone().resize({ w: Math.round(half * best.s), h: Math.round(half * best.s) }),
    Math.round(best.dx),
    Math.round(best.dy),
  );
  return moved;
}

const aligned = frames.map((frame, i) => (i === ref ? frame : fit(frame)));

// Below the line where nothing moves every frame takes the first one's pixels, blended over a short band.
const SAME_FROM = Math.round(MARGIN + quarter * still);
const BAND = 30;
for (let i = 0; i < 4; i++) {
  if (!copyStill || i === ref) continue;
  const a = aligned[i].bitmap.data;
  const r = aligned[ref].bitmap.data;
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
// Darker outlines and the muscle charts' green, so the frames read at a glance on a phone.
for (const f of done) strengthenCutout(f.bitmap.data);

const strip = new Jimp({ width: 2400, height: 600, color: 0x00000000 });
done.forEach((f, i) => strip.composite(f, i * 600, 0));
const pose = new Jimp({ width: 960, height: 480, color: 0x00000000 });
[done[0], done[3]].forEach((f, i) => pose.composite(f.clone().resize({ w: 480, h: 480 }), i * 480, 0));
// Lists show one position, large enough to recognise, in the same 320 by 239 tile as the other exercises.
const thumb = new Jimp({ width: 320, height: 239, color: 0x00000000 });
thumb.composite(done[0].clone().resize({ w: 239, h: 239 }), 40, 0);

for (const [folder, image] of [
  ['frames', strip],
  ['', pose],
  ['thumbs', thumb],
]) {
  mkdirSync(join(DIR, folder), { recursive: true });
  await writeWebp(await image.getBuffer('image/png'), join(DIR, folder, `${id}.webp`));
  for (const ext of ['png', 'jpg']) rmSync(join(DIR, folder, `${id}.${ext}`), { force: true });
}
execFileSync(process.execPath, [join(ROOT, 'scripts', 'generate-illustrations.mjs'), '--manifest'], { stdio: 'inherit' });
console.log(`Imported ${id}.`);
