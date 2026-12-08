import { addBeeps, mixClip, silentTrack } from './wav';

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

/** Silence after the end of a rest, so the closing sound plays out. */
const TAIL = 1.5;
/** The longest rest recorded: an hour of track is about 29 MB, and nobody rests that long between sets. */
export const MAX_REST_TRACK_SECONDS = 60 * 60;

/**
 * A rest as a sound file: `seconds` of silence and then the end-of-rest sound (`chime`, or two beeps while it is not
 * available). Played from the moment it is made, so the signal comes with the screen locked too. Null when the rest
 * is too long to record.
 */
export function restTrack(seconds: number, rate: number, chime?: Float32Array): Uint8Array | null {
  const at = Math.max(0, seconds);
  if (!Number.isFinite(at) || at > MAX_REST_TRACK_SECONDS) return null;
  const wav = silentTrack(at + TAIL, rate);
  if (chime) mixClip(wav, rate, at, chime);
  else addBeeps(wav, rate, at, 2, 880);
  return wav;
}
