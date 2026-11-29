/**
 * Turns the muscle charts on paper (JPG, lime highlights) into see-through PNG charts in the app's green, so
 * they sit on a card of either theme.
 *
 *   node scripts/cutout-muscles.mjs
 *
 * Converts every public/exercises/muscles/*.jpg, removes the JPG and rebuilds the manifest. New charts are
 * imported as before (import-illustrations.mjs --muscles, normalize --muscles) and then run through this.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Jimp } from 'jimp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'public', 'exercises', 'muscles');
const MAIN = [47, 158, 110];
const HELPING = [150, 211, 181];

const files = readdirSync(DIR).filter((f) => f.endsWith('.jpg'));
for (const file of files) {
  const image = await Jimp.fromBuffer(readFileSync(join(DIR, file)));
  const d = image.bitmap.data;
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
    } else if (spread < 10) {
      // The paper (and the anti-aliased rim against it) fades out.
      d[i + 3] = Math.round(255 * Math.min(1, Math.max(0, (240 - low) / 12)));
    }
  }
  // 720 wide is still sharp on a phone. Rounding colours to steps removes the JPG grain, which PNG cannot
  // compress; without it the set would be five times larger.
  image.resize({ w: 720 });
  const p = image.bitmap.data;
  for (let i = 0; i < p.length; i += 4) {
    p[i + 3] = Math.round(p[i + 3] / 51) * 51;
    for (let k = 0; k < 3; k++) p[i + k] = p[i + 3] ? Math.min(255, Math.round(p[i + k] / 12) * 12) : 0;
  }
  writeFileSync(join(DIR, file.replace(/\.jpg$/, '.png')), await image.getBuffer('image/png'));
  rmSync(join(DIR, file));
}
execFileSync(process.execPath, [join(ROOT, 'scripts', 'generate-illustrations.mjs'), '--manifest'], { stdio: 'inherit' });
console.log(`Muscle charts: ${files.length} converted.`);
