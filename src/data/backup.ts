import {
  EQUIPMENT,
  MEASURES,
  MUSCLE_GROUPS,
  SET_KINDS,
  WEIGHT_UNITS,
  type AppData,
  type Exercise,
  type Goal,
  type Measurement,
  type Plan,
  type Workout,
  type WorkoutSet,
} from '../domain/types';

import { finishWorkout } from '../domain/workout';
import { COMBINED_APP } from './backupFormat';
import { isAmount, isObject, isText } from './guards';

const APP = 'trening';
const VERSION = 1;

const backupObject = (data: AppData, now: string) => ({ app: APP, version: VERSION, exportedAt: now, data });

export function serializeBackup(data: AppData, now: string): string {
  return JSON.stringify(backupObject(data, now), null, 2);
}

export type BackupResult = { ok: true; data: AppData; combined?: { withNutrition: boolean } } | { ok: false; error: string };

class Invalid extends Error {}

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Invalid(message);
}

/** A moment that can be shown on screen; formatting anything else throws and takes the whole screen down. */
const isMoment = (v: unknown): v is string => isText(v) && !Number.isNaN(Date.parse(v));

/** Optional rep range and superset link of a plan item or workout entry; anything malformed is dropped. */
function targets(v: Record<string, unknown>) {
  const whole = (x: unknown): x is number => Number.isInteger(x) && (x as number) > 0;
  return {
    ...(whole(v.repMin) ? { repMin: v.repMin } : {}),
    ...(whole(v.repMax) ? { repMax: v.repMax } : {}),
    ...(v.linkNext === true ? { linkNext: true } : {}),
  };
}

function exercise(v: unknown): Exercise {
  check(isObject(v) && isText(v.id) && isText(v.name), 'Plik zawiera ćwiczenie bez nazwy lub identyfikatora.');
  check((MUSCLE_GROUPS as readonly unknown[]).includes(v.muscleGroup), `Nieznana partia mięśniowa: ${v.name}.`);
  check((EQUIPMENT as readonly unknown[]).includes(v.equipment), `Nieznany sprzęt: ${v.name}.`);
  return {
    id: v.id,
    name: v.name,
    muscleGroup: v.muscleGroup as Exercise['muscleGroup'],
    equipment: v.equipment as Exercise['equipment'],
    custom: v.custom === true,
    archived: v.archived === true,
    ...(isAmount(v.restSeconds) && v.restSeconds > 0 ? { restSeconds: v.restSeconds } : {}),
    ...(v.timed === true ? { timed: true } : {}),
    updatedAt: isText(v.updatedAt) ? v.updatedAt : new Date(0).toISOString(),
  };
}

/** A plan; items for exercises missing from the file are left out, as they could not be shown or started. */
function plan(v: unknown, exerciseIds: Set<string>): Plan {
  check(isObject(v) && isText(v.id) && isText(v.name) && Array.isArray(v.items), 'Plik zawiera niepoprawny plan.');
  const createdAt = isText(v.createdAt) ? v.createdAt : new Date(0).toISOString();
  return {
    id: v.id,
    name: v.name,
    items: v.items.flatMap((item) => {
      check(
        isObject(item) && isText(item.exerciseId) && Number.isInteger(item.targetSets) && (item.targetSets as number) > 0,
        `Plan „${v.name}” ma niepoprawną pozycję.`,
      );
      if (!exerciseIds.has(item.exerciseId)) return [];
      return [{ exerciseId: item.exerciseId, targetSets: item.targetSets as number, ...targets(item) }];
    }),
    ...(isText(v.note) ? { note: v.note.slice(0, 500) } : {}),
    createdAt,
    updatedAt: isText(v.updatedAt) ? v.updatedAt : createdAt,
  };
}

/** A note is optional free text; anything else in its place is dropped. */
const note = (v: unknown) => (isText(v) ? { note: v.slice(0, 500) } : {});

function workoutSet(v: unknown): WorkoutSet {
  check(
    isObject(v) && isAmount(v.weight) && isAmount(v.reps) && typeof v.done === 'boolean',
    'Plik zawiera serię z niepoprawnym ciężarem lub liczbą powtórzeń.',
  );
  check(v.kind === undefined || (SET_KINDS as readonly unknown[]).includes(v.kind), 'Plik zawiera serię nieznanego rodzaju.');
  const kind = v.kind as WorkoutSet['kind'];
  // Reps in reserve are optional; a value that is not a small whole number is dropped rather than refused.
  const rir = Number.isInteger(v.rir) && (v.rir as number) >= 0 && (v.rir as number) <= 10 ? (v.rir as number) : undefined;
  return {
    weight: v.weight,
    reps: v.reps,
    done: v.done,
    ...(kind && kind !== 'normal' ? { kind } : {}),
    ...(rir !== undefined ? { rir } : {}),
  };
}

function workout(v: unknown, exerciseIds: Set<string>): Workout {
  check(
    isObject(v) && isText(v.id) && isText(v.name) && isMoment(v.startedAt) && Array.isArray(v.entries),
    'Plik zawiera niepoprawny trening.',
  );
  check(v.finishedAt === undefined || isMoment(v.finishedAt), 'Plik zawiera trening z niepoprawną datą zakończenia.');
  return {
    id: v.id,
    planId: isText(v.planId) ? v.planId : undefined,
    name: v.name,
    startedAt: v.startedAt,
    finishedAt: v.finishedAt,
    entries: v.entries.map((entry) => {
      check(isObject(entry) && isText(entry.exerciseId) && Array.isArray(entry.sets), 'Plik zawiera niepoprawny trening.');
      check(exerciseIds.has(entry.exerciseId), `Trening „${v.name}” odwołuje się do ćwiczenia, którego nie ma w pliku.`);
      return { exerciseId: entry.exerciseId, sets: entry.sets.map(workoutSet), ...note(entry.note), ...targets(entry) };
    }),
    ...note(v.note),
    updatedAt: isText(v.updatedAt) ? v.updatedAt : v.startedAt,
  };
}

function measurement(v: unknown): Measurement {
  check(
    isObject(v) && isText(v.id) && isText(v.date) && /^\d{4}-\d{2}-\d{2}$/.test(v.date) && isMoment(v.date) && isObject(v.values),
    'Plik zawiera niepoprawny pomiar ciała.',
  );
  const values: Measurement['values'] = {};
  for (const measure of MEASURES) {
    const value = v.values[measure];
    if (value === undefined) continue;
    check(isAmount(value) && value > 0, 'Plik zawiera pomiar ciała z niepoprawną wartością.');
    values[measure] = value;
  }
  return { id: v.id, date: v.date, values, updatedAt: isText(v.updatedAt) ? v.updatedAt : new Date(0).toISOString() };
}

function goal(v: unknown, exerciseIds: Set<string>): Goal {
  check(isObject(v) && isText(v.id), 'Plik zawiera niepoprawny cel.');
  if (v.kind === 'lift') {
    check(isText(v.exerciseId) && exerciseIds.has(v.exerciseId), 'Plik zawiera cel dla ćwiczenia, którego nie ma w pliku.');
    check(isAmount(v.targetWeight) && v.targetWeight > 0, 'Plik zawiera cel z niepoprawnym ciężarem.');
    return { id: v.id, kind: 'lift', exerciseId: v.exerciseId, targetWeight: v.targetWeight };
  }
  check(v.kind === 'frequency' && Number.isInteger(v.perWeek) && (v.perWeek as number) > 0, 'Plik zawiera niepoprawny cel.');
  return { id: v.id, kind: 'frequency', perWeek: v.perWeek as number };
}

/**
 * The app shows one workout in progress. A file with several (started in two browser tabs, say) keeps the newest
 * one going and closes the older ones as "Zakończ" would: done sets stay, a workout with none is left out. Refusing
 * the whole file instead would leave the person with a backup that can never be restored.
 */
function oneInProgress(workouts: Workout[]): Workout[] {
  const open = workouts.filter((w) => !w.finishedAt).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  if (open.length <= 1) return workouts;
  const older = new Set(open.slice(1));
  return workouts.flatMap((w) => {
    if (!older.has(w)) return [w];
    const closed = finishWorkout(w, isMoment(w.updatedAt) && w.updatedAt > w.startedAt ? w.updatedAt : w.startedAt);
    return closed ? [closed] : [];
  });
}

/** Validates a backup file. Never throws; on failure the error is a message for the user. */
export function parseBackup(text: string): BackupResult {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return { ok: false, error: 'To nie jest plik kopii zapasowej (niepoprawny JSON).' };
  }
  let combined: { withNutrition: boolean } | undefined;
  try {
    if (isObject(file) && file.app === COMBINED_APP) {
      combined = { withNutrition: isObject(file.jadlospis) };
      file = file.trening;
      check(isObject(file), 'W tym pliku nie ma danych Treningu.');
    }
    check(isObject(file) && file.app !== 'jadlospis', 'To kopia samej diety. Wczytaj ją w zakładce Dieta → Cele → Importuj.');
    check(isObject(file) && file.app === APP, 'To nie jest plik kopii zapasowej tej aplikacji.');
    check(
      file.version === VERSION,
      typeof file.version === 'number' && file.version > VERSION
        ? 'Ta kopia pochodzi z nowszej wersji aplikacji. Zaktualizuj aplikację i spróbuj jeszcze raz.'
        : 'Nie rozpoznaję wersji tej kopii zapasowej.',
    );
    const d = file.data;
    check(
      isObject(d) && Array.isArray(d.exercises) && Array.isArray(d.plans) && Array.isArray(d.workouts),
      'Plik kopii zapasowej jest niekompletny.',
    );
    check(isObject(d.settings) && isAmount(d.settings.restSeconds) && d.settings.restSeconds > 0, 'Plik zawiera niepoprawny czas przerwy.');
    const settings = d.settings;
    const restSeconds = d.settings.restSeconds;
    const exercises = d.exercises.map(exercise);
    const ids = new Set(exercises.map((e) => e.id));
    check(ids.size === exercises.length, 'Plik zawiera zduplikowane ćwiczenia.');
    const workouts = oneInProgress(d.workouts.map((w) => workout(w, ids)));
    check(new Set(workouts.map((w) => w.id)).size === workouts.length, 'Plik zawiera zduplikowane treningi.');
    const plans = d.plans.map((p) => plan(p, ids));
    const planIds = new Set(plans.map((p) => p.id));
    check(planIds.size === plans.length, 'Plik zawiera zduplikowane plany.');
    // Backups made before body measurements existed simply have none.
    check(d.measurements === undefined || Array.isArray(d.measurements), 'Plik zawiera niepoprawne pomiary ciała.');
    const measurements = (d.measurements ?? []).map(measurement);
    check(d.goals === undefined || Array.isArray(d.goals), 'Plik zawiera niepoprawne cele.');
    const goals = (d.goals ?? []).map((g) => goal(g, ids));
    return {
      ok: true,
      data: {
        exercises,
        plans,
        workouts,
        measurements,
        goals,
        settings: {
          restSeconds,
          restSound: settings.restSound !== false,
          // A schedule may point at plans that are not in the file; those days become rest days.
          schedule: Array.from({ length: 7 }, (_, i) => {
            const id = Array.isArray(settings.schedule) ? settings.schedule[i] : null;
            return isText(id) && planIds.has(id) ? id : null;
          }),
          unit: (WEIGHT_UNITS as readonly unknown[]).includes(settings.unit) ? (settings.unit as (typeof WEIGHT_UNITS)[number]) : 'kg',
          ...(isMoment(settings.lastBackupAt) ? { lastBackupAt: settings.lastBackupAt } : {}),
        },
      },
      ...(combined ? { combined } : {}),
    };
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, error: e.message };
    throw e;
  }
}
