import type { Settings } from './types';

const DAY = 24 * 60 * 60 * 1000;
/** A backup older than this is worth refreshing, if anything new was logged since. */
export const BACKUP_MAX_AGE_DAYS = 7;
/** How long "later" hides the reminder. */
export const BACKUP_SNOOZE_DAYS = 3;
/** Below this many finished workouts there is too little to lose to nag about it. */
const MIN_WORKOUTS = 3;

/**
 * Whether to remind about saving a backup: data only lives on this device. Once a week at most, and only
 * when workouts were finished since the last backup (`newSinceBackup`), so an idle week asks for nothing.
 */
export function backupDue(settings: Settings, finishedWorkouts: number, now: Date, newSinceBackup: number): boolean {
  if (finishedWorkouts < MIN_WORKOUTS || newSinceBackup === 0) return false;
  if (settings.backupSnoozedUntil && now.getTime() < Date.parse(settings.backupSnoozedUntil)) return false;
  if (!settings.lastBackupAt) return true;
  return now.getTime() - Date.parse(settings.lastBackupAt) > BACKUP_MAX_AGE_DAYS * DAY;
}

/** Diary entries worth losing sleep over: fewer are quickly typed again. */
const MIN_DIET_ENTRIES = 15;

/**
 * The same for the diet: entries added since its last backup (its own export or a full one), once that backup
 * is over a week old. "Later" hides this too.
 */
export function dietBackupDue(
  settings: Settings,
  diet: { entries: { createdAt: string }[]; lastBackupAt?: string },
  now: Date,
): boolean {
  if (diet.entries.length < MIN_DIET_ENTRIES) return false;
  if (settings.backupSnoozedUntil && now.getTime() < Date.parse(settings.backupSnoozedUntil)) return false;
  const last = diet.lastBackupAt;
  if (!last) return true;
  return now.getTime() - Date.parse(last) > BACKUP_MAX_AGE_DAYS * DAY && diet.entries.some((e) => e.createdAt > last);
}

/** The moment until which the reminder stays hidden after "later". */
export const snoozeUntil = (now: Date) => new Date(now.getTime() + BACKUP_SNOOZE_DAYS * DAY).toISOString();
