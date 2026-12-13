/**
 * Turns the muscle charts on paper (JPG, lime highlights) into see-through WebP charts in the app's green, so
 * they sit on a card of either theme.
 *
 *   node scripts/cutout-muscles.mjs
 *
 * Converts every public/exercises/muscles/*.jpg, removes the JPG and rebuilds the manifest.
 * Rounding the colours to steps (below) still pays off in WebP: it takes out the JPG grain. New charts are
 * imported as before (import-illustrations.mjs --muscles, normalize --muscles) and then run through this.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Jimp } from 'jimp';
import { MUSCLE_GREEN } from './cutout-contrast.mjs';
import { writeWebp } from './webp.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'public', 'exercises', 'muscles');
const MAIN = [47, 158, 110];
const HELPING = [150, 211, 181];

/**
 * Which pixels are the paper around the figures: light ones reachable from the edge, and the rim next to them.
 * Light places inside a body (tendons, highlights) are the same colour, so colour alone would punch holes there.
 */
function outerPaper(image) {
  const { width: w, height: h, data: d } = image.bitmap;
  const light = (p) => Math.min(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]) >= 236;
  const out = new Uint8Array(w * h);
  const queue = [];
  const visit = (p) => {
    if (!out[p] && light(p)) {
      out[p] = 1;
      queue.push(p);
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
  while (queue.length) {
    const p = queue.pop();
    const x = p % w;
    if (x > 0) visit(p - 1);
    if (x < w - 1) visit(p + 1);
    if (p >= w) visit(p - w);
    if (p < w * (h - 1)) visit(p + w);
  }
  const rim = out.slice();
  for (let p = 0; p < w * h; p++) if (!out[p] && (out[p - 1] || out[p + 1] || out[p - w] || out[p + w])) rim[p] = 1;
  return rim;
}

/** Final colours of the main and the helping muscles: deep enough to stand out on a phone in either theme. */
const STRONG_MAIN = MUSCLE_GREEN;
const STRONG_HELPING = [88, 176, 134];

/**
 * Makes the chart read at a glance: the muscle outlines much darker, the grey body a little darker against the
 * light tendons, and both greens stronger (the pale helping green was barely visible).
 */
function strengthen(d) {
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i],
      g = d[i + 1],
      b = d[i + 2];
    const L = 0.299 * r + 0.587 * g + 0.114 * b;
    const greenness = g - Math.max(r, b);
    if (greenness > 14) {
      const strength = Math.min(1, Math.max(0, (greenness - 25) / 45));
      // Lines inside a muscle stay darker than its fill.
      const shade = Math.min(1.08, L / 175) * (L < 120 ? 0.6 : 1);
      for (let k = 0; k < 3; k++) {
        d[i + k] = Math.min(255, Math.round((STRONG_HELPING[k] * (1 - strength) + STRONG_MAIN[k] * strength) * shade));
      }
    } else {
      // Tone curve on the grey: paper and tendons stay light, the body fill a little darker, the lines much darker.
      const T = L >= 236 ? L : L >= 200 ? 186 + (L - 200) * (50 / 36) : L >= 150 ? 120 + (L - 150) * (66 / 50) : L * 0.55;
      const f = T / Math.max(1, L);
      for (let k = 0; k < 3; k++) d[i + k] = Math.max(0, Math.min(255, Math.round(d[i + k] * f)));
    }
  }
}

const files = readdirSync(DIR).filter((f) => f.endsWith('.jpg'));
for (const file of files) {
  const image = await Jimp.fromBuffer(readFileSync(join(DIR, file)));
  const d = image.bitmap.data;
  const paper = outerPaper(image);
  for (let i = 0; i < d.length; i += 4) {
    const low = Math.min(d[i], d[i + 1], d[i + 2]);
    const spread = Math.max(d[i], d[i + 1], d[i + 2]) - low;
    // How lime: little blue compared with red and green. Strong lime marks the main muscles, pale the helping ones.
    const chroma = Math.max(0, Math.min(d[i], d[i + 1]) - d[i + 2]);
    const light = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    if (chroma > 12) {
      const strength = Math.min(1, Math.max(0, (chroma - 60) / 110));
      const share = Math.min(1, (chroma - 12) / 18);
      for (let k = 0; k < 3; k++) {
        // Darker pixels of the highlight are the lines inside it, and stay darker.
        const green = (HELPING[k] * (1 - strength) + MAIN[k] * strength) * Math.min(1, light / 205);
        d[i + k] = Math.round(d[i + k] * (1 - share) + green * share);
      }
    } else if (spread < 10 && paper[i / 4]) {
      // The paper (and the anti-aliased rim against it) fades out.
      d[i + 3] = Math.round(255 * Math.min(1, Math.max(0, (240 - low) / 12)));
    }
  }
  strengthen(d);
  // The charts stay at the 1024 px they are imported at (see import-illustrations.mjs). Rounding colours to steps
  // removes the JPG grain, which would otherwise cost space even in WebP.
  const p = image.bitmap.data;
  for (let i = 0; i < p.length; i += 4) {
    p[i + 3] = Math.round(p[i + 3] / 51) * 51;
    for (let k = 0; k < 3; k++) p[i + k] = p[i + 3] ? Math.min(255, Math.round(p[i + k] / 12) * 12) : 0;
  }
  await writeWebp(await image.getBuffer('image/png'), join(DIR, file.replace(/\.jpg$/, '.webp')));
  rmSync(join(DIR, file));
}
execFileSync(process.execPath, [join(ROOT, 'scripts', 'generate-illustrations.mjs'), '--manifest'], { stdio: 'inherit' });
console.log(`Muscle charts: ${files.length} converted.`);
