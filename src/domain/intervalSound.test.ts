import { describe, expect, it } from 'vitest';
import { INTERVAL_PRESETS, totalSeconds } from './intervals';
import { readInterval, signals, signalTrack, TRACK_RATE } from './intervalSound';

const tabata = INTERVAL_PRESETS.tabata;

describe('interval signals', () => {
  it('tick the count-in, mark work and rest, and end with three beeps', () => {
    const s = signals(tabata);
    expect(s.slice(0, 4)).toEqual([
      { at: 7, times: 1, frequency: 440 },
      { at: 8, times: 1, frequency: 440 },
      { at: 9, times: 1, frequency: 440 },
      { at: 10, times: 2, frequency: 990 },
    ]);
    expect(s).toContainEqual({ at: 30, times: 1, frequency: 660 });
    expect(s.at(-1)).toEqual({ at: totalSeconds(tabata), times: 3, frequency: 660 });
    // Work starts once per round.
    expect(s.filter((x) => x.frequency === 990)).toHaveLength(8);
  });

  it('give EMOM a start beep every minute and no rest beeps', () => {
    const s = signals({ ...INTERVAL_PRESETS.emom, rounds: 3 });
    expect(s.filter((x) => x.frequency === 990).map((x) => x.at)).toEqual([10, 70, 130]);
    expect(s.filter((x) => x.times === 1 && x.frequency === 660)).toEqual([]);
  });
});

describe('the recorded track', () => {
  it('is a WAV as long as the workout, silent between the beeps', () => {
    const wav = signalTrack(tabata);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe('RIFF');
    expect(String.fromCharCode(...wav.slice(8, 12))).toBe('WAVE');
    const samples = wav.length - 44;
    expect(samples).toBe(Math.ceil((totalSeconds(tabata) + 1) * TRACK_RATE));
    // Second 2 is silence, the work start at second 10 is not.
    expect(wav[44 + 2 * TRACK_RATE + 100]).toBe(128);
    const startOfWork = wav.slice(44 + 10 * TRACK_RATE, 44 + 10 * TRACK_RATE + 400);
    expect(Math.max(...startOfWork) - Math.min(...startOfWork)).toBeGreaterThan(100);
  });
});

describe('the remembered workout', () => {
  const plan = { workSeconds: 20, restSeconds: 10, rounds: 8 };
  it('comes back while it is still going', () => {
    const saved = JSON.stringify({ plan, startedAt: 1_000_000, pausedAt: null });
    expect(readInterval(saved, 1_000_000 + 60_000)).toEqual({ plan, startedAt: 1_000_000, pausedAt: null });
  });
  it('comes back paused at the same point', () => {
    const saved = JSON.stringify({ plan, startedAt: 1_000_000, pausedAt: 1_030_000 });
    expect(readInterval(saved, 9_999_999_999)?.pausedAt).toBe(1_030_000);
  });
  it('is gone once finished or unreadable', () => {
    expect(readInterval(JSON.stringify({ plan, startedAt: 0, pausedAt: null }), 10_000_000)).toBeNull();
    expect(readInterval('{oops', 0)).toBeNull();
    expect(
      readInterval(JSON.stringify({ plan: { workSeconds: 0, restSeconds: 0, rounds: 1 }, startedAt: 0, pausedAt: null }), 1),
    ).toBeNull();
  });
});
