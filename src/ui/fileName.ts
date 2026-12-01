import { dayKey } from '../domain/date';

/**
 * "trening-kopia-2026-11-30.json": a file name with the local calendar day. `toISOString()` gives the UTC day,
 * which in Poland is the day before for the first hour or two after midnight, and for a period that starts at
 * local midnight (a week's summary) always is.
 */
export const datedFileName = (stem: string, date: Date, ext: string) => `${stem}-${dayKey(date)}.${ext}`;
