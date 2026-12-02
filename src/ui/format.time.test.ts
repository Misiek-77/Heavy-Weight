import { describe, expect, it } from 'vitest';
import { formatEntrySet, formatSeconds, minutesOf, secondsOf } from './format';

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
