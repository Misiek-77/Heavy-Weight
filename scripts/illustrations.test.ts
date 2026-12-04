import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { POSES } from './illustration-poses.mjs';
import { EXERCISE_FOLDERS, webpHasAlpha } from './webp.mjs';
import { SEED_EXERCISES } from '../src/domain/seed';
import { ANIMATED, CUTOUT, ILLUSTRATED, MUSCLE_CHARTS } from '../src/ui/illustrated';

const seedKeys = SEED_EXERCISES.map((e) => e.id.slice('seed-'.length)).sort();

/** Names without extension of the pictures with this extension in a folder. */
const names = (dir: string, ext: RegExp = /\.webp$/) =>
  (existsSync(dir) ? readdirSync(dir) : [])
    .filter((f) => ext.test(f))
    .map((f) => f.replace(ext, ''))
    .sort();

describe('exercise illustrations', () => {
  it('stores every exercise picture as WebP', () => {
    // If this fails, run: node scripts/webp.mjs
    const left = EXERCISE_FOLDERS.flatMap((folder) => names(`public/exercises/${folder}`, /\.(png|jpg)$/).map((n) => `${folder}/${n}`));
    expect(left).toEqual([]);
  });

  it('lists exactly the images present in public/exercises, each once', () => {
    // If this fails, run: npm run illustrations -- --manifest
    expect([...ILLUSTRATED].sort()).toEqual(names('public/exercises'));
    expect([...CUTOUT].sort()).toEqual(names('public/exercises').filter((k) => webpHasAlpha(`public/exercises/${k}.webp`)));
  });

  it('lists exactly the animation strips present in public/exercises/frames', () => {
    // If this fails, run: npm run illustrations -- --manifest
    expect([...ANIMATED].sort()).toEqual(names('public/exercises/frames'));
  });

  it('has a list thumbnail for every picture, see-through when the picture is', () => {
    const wrong = [...ILLUSTRATED].filter((k) => {
      const thumb = `public/exercises/thumbs/${k}.webp`;
      return !existsSync(thumb) || webpHasAlpha(thumb) !== CUTOUT.has(k);
    });
    expect(wrong).toEqual([]);
  });

  it('lists exactly the muscle charts present in public/exercises/muscles', () => {
    // If this fails, run: npm run illustrations -- --manifest
    expect([...MUSCLE_CHARTS].sort()).toEqual(names('public/exercises/muscles'));
  });

  it('has a pose description for every built-in exercise and nothing else', () => {
    expect(Object.keys(POSES).sort()).toEqual(seedKeys);
  });
});
