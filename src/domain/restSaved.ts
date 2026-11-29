/** A rest between sets as it is remembered across reloads. */
export interface SavedRest {
  /** When it runs out, milliseconds since 1970. */
  endsAt: number;
  /** Its whole length in seconds. */
  total: number;
  sound: boolean;
}

/** The remembered rest if it is still running; anything unreadable or finished is nothing. */
export function readRest(text: string | null, now: number): SavedRest | null {
  try {
    const r = JSON.parse(text ?? 'null');
    const ok = typeof r?.endsAt === 'number' && typeof r.total === 'number' && r.total > 0 && r.endsAt > now;
    return ok ? { endsAt: r.endsAt, total: r.total, sound: r.sound === true } : null;
  } catch {
    return null;
  }
}
