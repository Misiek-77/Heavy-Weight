import { describe, expect, it } from 'vitest';
import { SEED_EXERCISES } from '../domain/seed';
import { DEFAULT_SETTINGS, type AppData, type Photo } from '../domain/types';
import { DEFAULT_SETTINGS as DIET_SETTINGS } from '../nutrition/domain/types';
import { parseBackup as parseDiet } from '../nutrition/data/backup';
import { parseBackup } from './backup';
import { buildFullBackup, parsePhotos } from './fullBackup';

const NOW = '2026-11-29T12:00:00.000Z';
const training: AppData = {
  exercises: SEED_EXERCISES.slice(0, 2),
  plans: [],
  workouts: [],
  measurements: [],
  goals: [],
  settings: { ...DEFAULT_SETTINGS },
};
const diet = { products: [], entries: [], weights: [], water: [], settings: DIET_SETTINGS };
const bytes = Uint8Array.from({ length: 100_000 }, (_, i) => i % 251);
const photo: Photo = { id: 'p1', date: '2026-11-01', image: new Blob([bytes], { type: 'image/jpeg' }) };

describe('full backup', () => {
  it('carries photos and gives back the same bytes', async () => {
    const result = parsePhotos(await buildFullBackup({ training, diet, photos: [photo], now: NOW }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const [back] = result.photos!;
    expect([back.id, back.date, back.image.type]).toEqual(['p1', '2026-11-01', 'image/jpeg']);
    expect(new Uint8Array(await back.image.arrayBuffer())).toEqual(bytes);
  });

  it('stays readable by the training and diet parsers', async () => {
    const text = await buildFullBackup({ training, diet, photos: [photo], now: NOW });
    expect(parseBackup(text).ok).toBe(true);
    expect(parseDiet(text).ok).toBe(true);
  });

  it('tells a file without photos from one with none, so importing never wipes photos it knows nothing about', async () => {
    const without = parsePhotos(await buildFullBackup({ training, diet, photos: null, now: NOW }));
    const empty = parsePhotos(await buildFullBackup({ training, diet, photos: [], now: NOW }));
    expect(without).toEqual({ ok: true, photos: undefined });
    expect(empty).toEqual({ ok: true, photos: [] });
  });

  it.each([
    ['no date', { id: 'a', data: 'AAAA' }],
    ['a date that is not a date', { id: 'a', date: '2026-99-99', data: 'AAAA' }],
    ['broken data', { id: 'a', date: '2026-11-01', data: '%%%' }],
  ])('refuses photos with %s', (_name, bad) => {
    expect(parsePhotos(JSON.stringify({ app: 'komplet', photos: [bad] })).ok).toBe(false);
  });
});
