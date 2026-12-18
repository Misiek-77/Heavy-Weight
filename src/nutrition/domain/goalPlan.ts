import { isAmount, isObject, isText } from '../../data/guards';
import { dateOfKey } from '../../domain/date';
import { newId } from '../../domain/id';
import { BASIC_SET_ID, DEFAULT_GOALS, type GoalSet, type Goals, type NutritionSettings } from './types';

/** Goal sets and which weekday uses which. */
export type GoalPlan = Pick<NutritionSettings, 'goalSets' | 'weekPlan'>;

/** Short weekday names, Monday first, as the week plan is ordered. */
export const WEEKDAYS = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'] as const;
export const WEEKDAY_NAMES = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'] as const;

/** 0 for Monday … 6 for Sunday, of a day key ("2026-12-14" → 0). */
export function weekdayIndex(date: string): number {
  return (dateOfKey(date).getDay() + 6) % 7;
}

/** The goal set the day's weekday uses. */
export function goalSetOn(plan: GoalPlan, date: string): GoalSet {
  const id = plan.weekPlan[weekdayIndex(date)];
  return plan.goalSets.find((s) => s.id === id) ?? plan.goalSets[0];
}

/** The goals of the day's weekday, before any training-day extra. */
export function goalsOn(plan: GoalPlan, date: string): Goals {
  return goalSetOn(plan, date).goals;
}

/** The name of the day's goal set, or undefined while there is only one set (then it says nothing). */
export function goalSetLabel(plan: GoalPlan, date: string): string | undefined {
  return plan.goalSets.length > 1 ? goalSetOn(plan, date).name : undefined;
}

function readGoals(raw: unknown): Goals {
  const g = isObject(raw) ? raw : {};
  return {
    kcal: isAmount(g.kcal) && g.kcal > 0 ? g.kcal : DEFAULT_GOALS.kcal,
    protein: isAmount(g.protein) ? g.protein : DEFAULT_GOALS.protein,
    fat: isAmount(g.fat) ? g.fat : DEFAULT_GOALS.fat,
    carbs: isAmount(g.carbs) ? g.carbs : DEFAULT_GOALS.carbs,
  };
}

/**
 * A valid plan from stored or imported settings. Settings from before goal sets (one `goals`) become one set used
 * every day; anything broken falls back so that there is always a set and every day has one.
 */
export function normalizeGoalPlan(raw: unknown): GoalPlan {
  const st = isObject(raw) ? raw : {};
  const sets: GoalSet[] = [];
  if (Array.isArray(st.goalSets)) {
    for (const s of st.goalSets) {
      if (!isObject(s) || !isText(s.id) || sets.some((x) => x.id === s.id)) continue;
      sets.push({ id: s.id, name: isText(s.name) && s.name.trim() ? s.name : `Zestaw ${sets.length + 1}`, goals: readGoals(s.goals) });
    }
  }
  if (sets.length === 0) sets.push({ id: BASIC_SET_ID, name: 'Podstawowy', goals: readGoals(st.goals) });
  const given = Array.isArray(st.weekPlan) ? st.weekPlan : [];
  const weekPlan = WEEKDAYS.map((_, i) => {
    const id = given[i];
    return sets.some((s) => s.id === id) ? (id as string) : sets[0].id;
  });
  return { goalSets: sets, weekPlan };
}

/** A new set with the first set's values and no days yet. */
export function addGoalSet(plan: GoalPlan): GoalPlan {
  let n = plan.goalSets.length + 1;
  while (plan.goalSets.some((s) => s.name === `Zestaw ${n}`)) n++;
  const set: GoalSet = { id: newId(), name: `Zestaw ${n}`, goals: { ...plan.goalSets[0].goals } };
  return { ...plan, goalSets: [...plan.goalSets, set] };
}

/** Removes a set; its days go to the first set left. The last set stays. */
export function removeGoalSet(plan: GoalPlan, id: string): GoalPlan {
  const goalSets = plan.goalSets.filter((s) => s.id !== id);
  if (goalSets.length === 0 || goalSets.length === plan.goalSets.length) return plan;
  return { goalSets, weekPlan: plan.weekPlan.map((d) => (d === id ? goalSets[0].id : d)) };
}

/** Gives the weekday (0 = Monday) to the set. */
export function assignDay(plan: GoalPlan, day: number, id: string): GoalPlan {
  return { ...plan, weekPlan: plan.weekPlan.map((d, i) => (i === day ? id : d)) };
}

/** Changes one set's name or goals. */
export function updateGoalSet(plan: GoalPlan, id: string, change: Partial<Omit<GoalSet, 'id'>>): GoalPlan {
  return { ...plan, goalSets: plan.goalSets.map((s) => (s.id === id ? { ...s, ...change } : s)) };
}

/** Averages of goals, e.g. over the days of a week. */
export function averageGoals(list: Goals[]): Goals | null {
  if (list.length === 0) return null;
  const avg = (k: keyof Goals) => Math.round(list.reduce((sum, g) => sum + g[k], 0) / list.length);
  return { kcal: avg('kcal'), protein: avg('protein'), fat: avg('fat'), carbs: avg('carbs') };
}
