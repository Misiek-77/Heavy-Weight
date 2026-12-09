import { describe, expect, it } from 'vitest';
import { SEED_EXERCISES, SEED_PLANS } from './seed';
import type { Plan, Workout } from './types';
import {
  addEntry,
  addSet,
  createWorkout,
  currentSet,
  entryKeys,
  finishWorkout,
  removeEntry,
  removeSet,
  setEntryNote,
  updateSet,
} from './workout';

const NOW = '2026-02-01T10:00:00.000Z';
const LATER = '2026-02-01T11:00:00.000Z';

const plan: Plan = {
  id: 'p1',
  name: 'Push',
  items: [
    { exerciseId: 'bench', targetSets: 3 },
    { exerciseId: 'ohp', targetSets: 2 },
  ],
  createdAt: NOW,
  updatedAt: NOW,
};

const history: Workout[] = [
  {
    id: 'old',
    name: 'Push',
    startedAt: '2026-01-20T10:00:00.000Z',
    finishedAt: '2026-01-20T11:00:00.000Z',
    updatedAt: '2026-01-20T11:00:00.000Z',
    entries: [
      {
        exerciseId: 'bench',
        sets: [
          { weight: 80, reps: 8, done: true },
          { weight: 75, reps: 6, done: true },
        ],
      },
    ],
  },
];

describe('createWorkout', () => {
  it('creates an empty workout without a plan', () => {
    const w = createWorkout({ name: 'Trening', now: NOW, history: [] });
    expect(w).toMatchObject({ name: 'Trening', startedAt: NOW, updatedAt: NOW, entries: [] });
    expect(w.finishedAt).toBeUndefined();
    expect(w.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('prefills target sets from the last performance', () => {
    const w = createWorkout({ plan, name: plan.name, now: NOW, history });
    expect(w.planId).toBe('p1');
    expect(w.entries.map((e) => e.exerciseId)).toEqual(['bench', 'ohp']);
    expect(w.entries[0].sets).toEqual([
      { weight: 80, reps: 8, done: false },
      { weight: 75, reps: 6, done: false },
      { weight: 75, reps: 6, done: false },
    ]);
    expect(w.entries[1].sets).toEqual([
      { weight: 0, reps: 0, done: false },
      { weight: 0, reps: 0, done: false },
    ]);
  });

  it('still starts when the plan references an unknown exercise', () => {
    const odd: Plan = { ...plan, items: [{ exerciseId: 'gone', targetSets: 1 }] };
    expect(createWorkout({ plan: odd, name: 'x', now: NOW, history }).entries).toHaveLength(1);
  });
});

describe('editing', () => {
  const base = createWorkout({ name: 'Trening', now: NOW, history });

  it('addEntry adds one set prefilled from history, without mutating', () => {
    const w = addEntry(base, 'bench', history);
    expect(base.entries).toHaveLength(0);
    expect(w.entries[0]).toEqual({ exerciseId: 'bench', sets: [{ weight: 80, reps: 8, done: false }] });
  });

  it('addSet prefills from the same set last time, then from the set above', () => {
    let w = addEntry(base, 'bench', history);
    w = addSet(w, 0, history);
    expect(w.entries[0].sets[1]).toEqual({ weight: 75, reps: 6, done: false });
    w = updateSet(w, 0, 1, { weight: 77.5, kind: 'drop' });
    w = addSet(w, 0, history);
    expect(w.entries[0].sets[2]).toEqual({ weight: 77.5, reps: 6, done: false });
  });

  it('addSet copies the previous set and is not done', () => {
    let w = addEntry(base, 'bench', history);
    w = updateSet(w, 0, 0, { weight: 82.5, reps: 5, done: true });
    w = addSet(w, 0);
    expect(w.entries[0].sets[1]).toEqual({ weight: 82.5, reps: 5, done: false });
  });

  it('updateSet, removeSet and removeEntry change only their target', () => {
    let w = addEntry(addEntry(base, 'bench', history), 'ohp', history);
    w = addSet(w, 0);
    w = updateSet(w, 0, 1, { reps: 3 });
    expect(w.entries[0].sets.map((s) => s.reps)).toEqual([8, 3]);
    w = removeSet(w, 0, 0);
    expect(w.entries[0].sets).toHaveLength(1);
    w = removeEntry(w, 0);
    expect(w.entries.map((e) => e.exerciseId)).toEqual(['ohp']);
  });
});

describe('finishWorkout', () => {
  it('drops sets that are not done and entries left empty', () => {
    let w = createWorkout({ plan, name: plan.name, now: NOW, history });
    w = updateSet(w, 0, 0, { done: true });
    const done = finishWorkout(w, LATER);
    expect(done?.finishedAt).toBe(LATER);
    expect(done?.updatedAt).toBe(LATER);
    expect(done?.entries).toEqual([{ exerciseId: 'bench', sets: [{ weight: 80, reps: 8, done: true }] }]);
  });

  it('keeps trimmed notes and drops blank ones', () => {
    let w = createWorkout({ plan, name: plan.name, now: NOW, history });
    w = updateSet(w, 0, 0, { done: true });
    w = updateSet(w, 1, 0, { reps: 5, done: true });
    w = setEntryNote(w, 0, '  bolał bark ');
    w = setEntryNote(w, 1, '   ');
    const done = finishWorkout({ ...w, note: ' ' }, LATER)!;
    expect(done.entries[0].note).toBe('bolał bark');
    expect('note' in done.entries[1]).toBe(false);
    expect('note' in done).toBe(false);
  });

  it('returns null when nothing was done', () => {
    expect(finishWorkout(createWorkout({ plan, name: plan.name, now: NOW, history }), LATER)).toBeNull();
  });
});

describe('seed data', () => {
  it('has unique exercise ids and plans that reference existing exercises', () => {
    const ids = SEED_EXERCISES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThanOrEqual(55);
    expect(SEED_PLANS.map((p) => p.name)).toEqual(['Push', 'Pull', 'Legs']);
    for (const p of SEED_PLANS) for (const i of p.items) expect(ids).toContain(i.exerciseId);
  });
});

describe('currentSet', () => {
  /** Exercises as "done/total" counts, with "+" after one that is linked to the next. */
  const build = (...shape: string[]): Workout => ({
    id: 'w',
    name: 'T',
    startedAt: NOW,
    updatedAt: NOW,
    entries: shape.map((s, i) => {
      const [done, total] = s.replace('+', '').split('/').map(Number);
      return {
        exerciseId: `e${i}`,
        sets: Array.from({ length: total }, (_, n) => ({ weight: 10, reps: 5, done: n < done })),
        ...(s.endsWith('+') ? { linkNext: true } : {}),
      };
    }),
  });

  it('is the first set of a fresh workout', () => {
    expect(currentSet(build('0/3', '0/3'))).toEqual({ entry: 0, set: 0 });
  });

  it('stays with the exercise that was started, also when earlier ones were skipped', () => {
    expect(currentSet(build('0/3', '1/3', '0/3'))).toEqual({ entry: 1, set: 1 });
  });

  it('moves on to the next exercise, then comes back to skipped ones', () => {
    expect(currentSet(build('3/3', '0/3'))).toEqual({ entry: 1, set: 0 });
    expect(currentSet(build('0/3', '3/3', '0/3'))).toEqual({ entry: 2, set: 0 });
    expect(currentSet(build('0/3', '3/3'))).toEqual({ entry: 0, set: 0 });
  });

  it('takes turns inside a superset', () => {
    expect(currentSet(build('1/3+', '0/3'))).toEqual({ entry: 1, set: 0 });
    expect(currentSet(build('1/3+', '1/3'))).toEqual({ entry: 0, set: 1 });
    expect(currentSet(build('3/3+', '2/3'))).toEqual({ entry: 1, set: 2 });
  });

  it('is nothing when every set is done or there are no exercises', () => {
    expect(currentSet(build('2/2'))).toBeNull();
    expect(currentSet(build())).toBeNull();
  });
});

describe('entryKeys', () => {
  const entry = (exerciseId: string) => ({ exerciseId, sets: [] });

  it('keeps the keys of the other exercises when one is removed', () => {
    const before = entryKeys({ entries: [entry('a'), entry('b'), entry('c')] });
    const after = entryKeys({ entries: [entry('a'), entry('c')] });
    expect(after).toEqual([before[0], before[2]]);
  });

  it('tells apart the same exercise done twice', () => {
    expect(entryKeys({ entries: [entry('a'), entry('b'), entry('a')] })).toEqual(['a#1', 'b#1', 'a#2']);
  });
});
