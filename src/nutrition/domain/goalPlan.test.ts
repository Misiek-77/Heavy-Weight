import { describe, expect, it } from 'vitest';
import {
  addGoalSet,
  assignDay,
  averageGoals,
  goalSetLabel,
  goalSetOn,
  goalsOn,
  normalizeGoalPlan,
  removeGoalSet,
  weekdayIndex,
  type GoalPlan,
} from './goalPlan';

const high = { kcal: 2700, protein: 170, fat: 80, carbs: 330 };
const low = { kcal: 2300, protein: 170, fat: 70, carbs: 260 };
/** Monday, Tuesday, Thursday, Friday high; Wednesday and the weekend low. */
const plan: GoalPlan = {
  goalSets: [
    { id: 'h', name: 'Wysoki', goals: high },
    { id: 'l', name: 'Niski', goals: low },
  ],
  weekPlan: ['h', 'h', 'l', 'h', 'h', 'l', 'l'],
};

describe('goal plan', () => {
  it('numbers weekdays from Monday', () => {
    expect(weekdayIndex('2026-12-14')).toBe(0);
    expect(weekdayIndex('2026-12-20')).toBe(6);
  });

  it('gives each day the goals of its weekday', () => {
    const week = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'];
    expect(week.map((d) => goalsOn(plan, d).kcal)).toEqual([2700, 2700, 2300, 2700, 2700, 2300, 2300]);
  });

  it('turns the old single goal into one set used every day', () => {
    const p = normalizeGoalPlan({ goals: { kcal: 2500, protein: 160, fat: 70, carbs: 300 }, waterGoalMl: 2000 });
    expect(p.goalSets).toEqual([{ id: 'podstawowy', name: 'Podstawowy', goals: { kcal: 2500, protein: 160, fat: 70, carbs: 300 } }]);
    expect(p.weekPlan).toEqual(Array(7).fill('podstawowy'));
  });

  it('keeps a valid plan as it is', () => {
    expect(normalizeGoalPlan(plan)).toEqual(plan);
  });

  it('repairs a week plan that is short or names a set that is gone', () => {
    const p = normalizeGoalPlan({ goalSets: plan.goalSets, weekPlan: ['l', 'gone'] });
    expect(p.weekPlan).toEqual(['l', 'h', 'h', 'h', 'h', 'h', 'h']);
  });

  it('falls back to defaults for nothing usable', () => {
    const p = normalizeGoalPlan('garbage');
    expect(p.goalSets).toHaveLength(1);
    expect(p.goalSets[0].goals.kcal).toBe(2400);
  });

  it('adds a set with the first set values and no days', () => {
    const p = addGoalSet(plan);
    expect(p.goalSets[2]).toMatchObject({ name: 'Zestaw 3', goals: high });
    expect(p.weekPlan).toEqual(plan.weekPlan);
  });

  it('gives the days of a removed set to the first set left', () => {
    const p = removeGoalSet(plan, 'h');
    expect(p.goalSets.map((s) => s.id)).toEqual(['l']);
    expect(p.weekPlan).toEqual(Array(7).fill('l'));
  });

  it('never removes the last set', () => {
    const one = removeGoalSet(plan, 'h');
    expect(removeGoalSet(one, 'l')).toBe(one);
  });

  it("names the day's set only when there is more than one", () => {
    expect(goalSetOn(plan, '2026-12-16').name).toBe('Niski');
    expect(goalSetLabel(plan, '2026-12-14')).toBe('Wysoki');
    expect(goalSetLabel({ goalSets: [plan.goalSets[0]], weekPlan: Array(7).fill(plan.goalSets[0].id) }, '2026-12-14')).toBeUndefined();
  });

  it('moves a day to another set', () => {
    expect(assignDay(plan, 2, 'h').weekPlan[2]).toBe('h');
  });

  it('averages goals', () => {
    expect(averageGoals([high, low])).toEqual({ kcal: 2500, protein: 170, fat: 75, carbs: 295 });
    expect(averageGoals([])).toBeNull();
  });
});
