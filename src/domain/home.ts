import { dayKey } from './date';
import type { Goal, Workout } from './types';
import type { Meal } from '../nutrition/domain/types';

/** The meal a "+ Posiłek" tap most likely means at this hour. */
export function mealAt(now: Date): Meal {
  const hour = now.getHours();
  if (hour < 11) return 'breakfast';
  if (hour < 16) return 'lunch';
  if (hour < 21) return 'dinner';
  return 'snack';
}

/** Workouts per week the user aims for, when they set such a goal. */
export function weeklyGoal(goals: Goal[]): number | undefined {
  for (const goal of goals) if (goal.kind === 'frequency') return goal.perWeek;
  return undefined;
}

export function finishedToday(workouts: Workout[], now: Date): boolean {
  const today = dayKey(now);
  return workouts.some((w) => w.finishedAt && dayKey(new Date(w.startedAt)) === today);
}

export type Tab = '/' | '/trening' | '/dieta' | '/postepy';

const UNDER: [prefix: string, tab: Tab][] = [
  ['/trening', '/trening'],
  ['/plany', '/trening'],
  ['/cwiczenia', '/trening'],
  ['/minutnik', '/trening'],
  ['/dieta', '/dieta'],
  ['/postepy', '/postepy'],
  ['/historia', '/postepy'],
];

/** Which of the four tabs a screen belongs to. */
export function tabFor(path: string): Tab {
  return UNDER.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))?.[1] ?? '/';
}
