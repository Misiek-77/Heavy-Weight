import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../domain/types';
import { createNutritionRepository } from './repository';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

describe('nutrition repository', () => {
  it('turns settings saved before goal sets into one set used every day', async () => {
    const repo = createNutritionRepository();
    const { goalSets: _sets, weekPlan: _plan, ...rest } = DEFAULT_SETTINGS;
    const old = { ...rest, goals: { kcal: 2600, protein: 180, fat: 75, carbs: 300 } };
    await repo.putSettings(old as unknown as typeof DEFAULT_SETTINGS);
    const { settings } = await repo.loadAll();
    expect(settings.goalSets).toEqual([{ id: 'podstawowy', name: 'Podstawowy', goals: old.goals }]);
    expect(settings.weekPlan).toEqual(Array(7).fill('podstawowy'));
    expect('goals' in settings).toBe(false);
  });
});
