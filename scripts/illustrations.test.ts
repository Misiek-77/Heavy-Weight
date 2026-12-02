import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { POSES } from './illustration-poses.mjs';
import { SEED_EXERCISES } from '../src/domain/seed';
import { ANIMATED, CUTOUT, ILLUSTRATED, MUSCLE_CHARTS } from '../src/ui/illustrated';

const seedKeys = SEED_EXERCISES.map((e) => e.id.slice('seed-'.length)).sort();

/** Names without extension of the pictures in a folder; cut-out drawings are PNG, the older ones JPG. */
const names = (dir: string, ext: RegExp = /\.(jpg|png)$/) =>
  (existsSync(dir) ? readdirSync(dir) : [])
    .filter((f) => ext.test(f))
    .map((f) => f.replace(ext, ''))
    .sort();

describe('exercise illustrations', () => {
  it('lists exactly the images present in public/exercises, each once', () => {
    // If this fails, run: npm run illustrations -- --manifest
    expect([...ILLUSTRATED].sort()).toEqual(names('public/exercises'));
    expect([...CUTOUT].sort()).toEqual(names('public/exercises', /\.png$/));
  });

  it('lists exactly the animation strips present in public/exercises/frames', () => {
    // If this fails, run: npm run illustrations -- --manifest
    expect([...ANIMATED].sort()).toEqual(names('public/exercises/frames'));
  });

  it('keeps an exercise in one format: its strip and list thumbnail match its picture', () => {
    const missing = [...ILLUSTRATED].flatMap((k) => {
      const ext = CUTOUT.has(k) ? 'png' : 'jpg';
      const wanted = [`public/exercises/thumbs/${k}.${ext}`, ...(ANIMATED.has(k) ? [`public/exercises/frames/${k}.${ext}`] : [])];
      return wanted.filter((f) => !existsSync(f));
    });
    // If this fails, run: node scripts/make-thumbnails.mjs
    expect(missing).toEqual([]);
  });

  it('lists exactly the muscle charts present in public/exercises/muscles, all cut out', () => {
    // If this fails, run: npm run illustrations -- --manifest
    expect([...MUSCLE_CHARTS].sort()).toEqual(names('public/exercises/muscles', /\.png$/));
    expect(names('public/exercises/muscles', /\.jpg$/)).toEqual([]);
  });

  it('has a pose description for every built-in exercise and nothing else', () => {
    expect(Object.keys(POSES).sort()).toEqual(seedKeys);
  });
});
