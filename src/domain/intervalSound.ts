import { phaseAt, totalSeconds, type IntervalPlan } from './intervals';

/** One signal of the interval timer: `times` short beeps at `frequency` Hz, starting `at` seconds in. */
export interface Signal {
  at: number;
  times: number;
  frequency: number;
}

/**
 * Every signal of a workout: a double high beep when work starts, a single low one when rest starts, ticks over
 * the last three seconds of each phase (the count-in too), and three beeps at the end.
 */
export function signals(plan: IntervalPlan): Signal[] {
  const total = totalSeconds(plan);
  const out: Signal[] = [];
  for (let s = 0; s <= Math.ceil(total); s++) {
    const p = phaseAt(plan, s);
    if (p.kind === 'done') {
      out.push({ at: s, times: 3, frequency: 660 });
      break;
    }
    if (p.remaining === p.length && p.kind !== 'prep')
      out.push({ at: s, times: p.kind === 'work' ? 2 : 1, frequency: p.kind === 'work' ? 990 : 660 });
    else if (p.remaining <= 3 && p.remaining > 0) out.push({ at: s, times: 1, frequency: 440 });
  }
  return out;
}

/** Samples a second in the recorded track: enough for beeps under 1 kHz, small enough for an hour of them. */
export const TRACK_RATE = 4000;
const BEEP = 0.16;
const GAP = 0.22;

/**
 * The whole workout as one sound file (WAV, 8-bit mono): silence with every signal at its moment. A phone keeps
 * playing a started recording with the screen locked or another app open, which page timers and generated
 * sound do not survive; so the beeps come from this file, played from the second the workout is at.
 */
export function signalTrack(plan: IntervalPlan, rate = TRACK_RATE): Uint8Array {
  const length = Math.ceil((totalSeconds(plan) + 1) * rate);
  const wav = new Uint8Array(44 + length);
  const view = new DataView(wav.buffer);
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + length, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, rate, true);
  view.setUint32(28, rate, true); // bytes a second
  view.setUint16(32, 1, true); // bytes a sample
  view.setUint16(34, 8, true); // bits a sample
  text(36, 'data');
  view.setUint32(40, length, true);
  wav.fill(128, 44); // silence in unsigned 8-bit
  for (const s of signals(plan))
    for (let b = 0; b < s.times; b++) {
      const from = Math.round((s.at + b * GAP) * rate);
      const n = Math.round(BEEP * rate);
      for (let i = 0; i < n && from + i < length; i++) {
        const t = i / rate;
        // Quick rise and fall, so the beep does not click.
        const envelope = Math.min(1, t / 0.01, (BEEP - t) / 0.03);
        wav[44 + from + i] = Math.round(128 + 100 * envelope * Math.sin(2 * Math.PI * s.frequency * t));
      }
    }
  return wav;
}

/** A running interval workout as it is remembered across screens and reloads. */
export interface SavedInterval {
  plan: IntervalPlan;
  /** When it started, milliseconds since 1970, moved forward by any time spent paused. */
  startedAt: number;
  /** When it was paused, or null while running. */
  pausedAt: number | null;
}

/** The remembered workout if it is still going; anything unreadable or finished is nothing. */
export function readInterval(text: string | null, now: number): SavedInterval | null {
  try {
    const r = JSON.parse(text ?? 'null');
    const p = r?.plan;
    const whole = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && n >= 0;
    if (!p || !whole(p.workSeconds) || p.workSeconds <= 0 || !whole(p.restSeconds) || !whole(p.rounds) || p.rounds <= 0) return null;
    if (typeof r.startedAt !== 'number' || (r.pausedAt !== null && typeof r.pausedAt !== 'number')) return null;
    const plan: IntervalPlan = { workSeconds: p.workSeconds, restSeconds: p.restSeconds, rounds: p.rounds };
    const elapsed = ((r.pausedAt ?? now) - r.startedAt) / 1000;
    return elapsed >= 0 && elapsed < totalSeconds(plan) ? { plan, startedAt: r.startedAt, pausedAt: r.pausedAt } : null;
  } catch {
    return null;
  }
}
