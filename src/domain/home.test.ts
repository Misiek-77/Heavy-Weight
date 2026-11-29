import { describe, expect, it } from 'vitest';
import { finishedToday, mealAt, tabFor, weeklyGoal } from './home';
import type { Workout } from './types';

const at = (hour: number) => new Date(2026, 10, 29, hour);

const workout = (startedAt: Date, finished = true): Workout => ({
  id: startedAt.toISOString(),
  name: 'T',
  startedAt: startedAt.toISOString(),
  ...(finished ? { finishedAt: startedAt.toISOString() } : {}),
  updatedAt: startedAt.toISOString(),
  entries: [],
});

describe('mealAt', () => {
  it('suggests the meal that fits the hour', () => {
    expect([at(0), at(10), at(11), at(15), at(16), at(20), at(21), at(23)].map(mealAt)).toEqual([
      'breakfast',
      'breakfast',
      'lunch',
      'lunch',
      'dinner',
      'dinner',
      'snack',
      'snack',
    ]);
  });
});

describe('weeklyGoal', () => {
  it('is the training frequency goal, or nothing when none is set', () => {
    expect(weeklyGoal([{ id: 'a', kind: 'lift', exerciseId: 'x', targetWeight: 100 }])).toBeUndefined();
    expect(weeklyGoal([{ id: 'b', kind: 'frequency', perWeek: 3 }])).toBe(3);
  });
});

describe('finishedToday', () => {
  it('counts only finished workouts started today', () => {
    expect(finishedToday([workout(at(8))], at(20))).toBe(true);
    expect(finishedToday([workout(at(8), false)], at(20))).toBe(false);
    expect(finishedToday([workout(new Date(2026, 10, 28, 23))], at(1))).toBe(false);
  });
});

describe('tabFor', () => {
  it('keeps the screens reached from a tab under that tab', () => {
    const tabs = (paths: string[]) => paths.map(tabFor);
    expect(tabs(['/', '/ustawienia'])).toEqual(['/', '/']);
    expect(tabs(['/trening', '/plany', '/plany/1', '/cwiczenia/bench', '/minutnik'])).toEqual(Array(5).fill('/trening'));
    expect(tabs(['/dieta', '/dieta/dodaj'])).toEqual(['/dieta', '/dieta']);
    expect(tabs(['/postepy', '/postepy/rekordy', '/historia', '/historia/1'])).toEqual(Array(4).fill('/postepy'));
  });
});
