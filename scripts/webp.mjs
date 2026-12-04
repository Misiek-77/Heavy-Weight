/**
 * The exercise pictures are stored as WebP: drawn on a see-through background they are five times smaller than
 * PNG, with no difference visible on a phone. All writers of public/exercises go through `writeWebp`.
 *
 *   node scripts/webp.mjs
 *
 * converts every PNG or JPG left in public/exercises (and its frames, thumbs and muscles folders), for example
 * after one of the older import scripts, removes it and rebuilds the manifest.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const EXERCISES_DIR = join(ROOT, 'public', 'exercises');
export const EXERCISE_FOLDERS = ['', 'frames', 'thumbs', 'muscles'];

/** Flat-coloured drawings: below 82 the outlines start to blur, above it the files grow quickly for nothing. */
const OPTIONS = { quality: 82, alphaQuality: 90, effort: 6, smartSubsample: true };

/** Writes an image (a file path or an encoded buffer: PNG, JPG, WebP) to `path` as WebP. */
export async function writeWebp(input, path) {
  const { default: sharp } = await import('sharp');
  await sharp(input).webp(OPTIONS).toFile(path);
}

/**
 * Whether a WebP file keeps a see-through background (the cut-out drawings) or is painted on paper (the older
 * ones). Read from the header: the extended format's flags carry an alpha bit.
 */
export function webpHasAlpha(path) {
  const head = readFileSync(path).subarray(0, 25);
  if (head.toString('ascii', 0, 4) !== 'RIFF' || head.toString('ascii', 8, 12) !== 'WEBP') throw new Error(`${path} is not a WebP file`);
  const chunk = head.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return (head[20] & 0x10) !== 0;
  // Lossless: after the 0x2f signature, the alpha bit is the 29th bit of the size field.
  if (chunk === 'VP8L') return (head[24] & 0x10) !== 0;
  return false;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  let count = 0;
  for (const folder of EXERCISE_FOLDERS) {
    const dir = join(EXERCISES_DIR, folder);
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir).filter((f) => /\.(png|jpg)$/.test(f))) {
      await writeWebp(join(dir, file), join(dir, file.replace(/\.(png|jpg)$/, '.webp')));
      rmSync(join(dir, file));
      count++;
    }
  }
  execFileSync(process.execPath, [join(ROOT, 'scripts', 'generate-illustrations.mjs'), '--manifest'], { stdio: 'inherit' });
  console.log(`WebP: ${count} converted.`);
}
