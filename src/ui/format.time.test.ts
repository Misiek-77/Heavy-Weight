import { describe, expect, it } from 'vitest';
import { formatDay, formatEntrySet, formatSeconds, minutesOf, secondsOf } from './format';

describe('times', () => {
  it('read as seconds, minutes or both', () => {
    expect(formatSeconds(45)).toBe('45 s');
    expect(formatSeconds(1800)).toBe('30 min');
    expect(formatSeconds(150)).toBe('2 min 30 s');
    expect(formatEntrySet({ weight: 0, reps: 1800 }, true)).toBe('30 min');
  });
  it('go from minutes typed in to stored seconds and back', () => {
    expect(secondsOf(30)).toBe(1800);
    expect(secondsOf(2.5)).toBe(150);
    expect(minutesOf(150)).toBe(2.5);
    expect(minutesOf(1800)).toBe(30);
  });
});

describe('a day on its own', () => {
  it('is shown as that day, whatever the time zone', () => {
    // Noon of the day, so it is the same calendar day on any device; new Date('2026-03-09') would be midnight UTC.
    expect(formatDay('2026-03-09')).toBe(formatDay(new Date(2026, 2, 9, 12).toISOString()));
  });
});
