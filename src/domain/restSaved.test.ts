import { describe, expect, it } from 'vitest';
import { readRest } from './restSaved';

const NOW = 1_000_000;
const saved = JSON.stringify({ endsAt: NOW + 30_000, total: 90, sound: true });

describe('readRest', () => {
  it('brings back a rest that is still running', () => {
    expect(readRest(saved, NOW)).toEqual({ endsAt: NOW + 30_000, total: 90, sound: true });
  });

  it('forgets one that ran out while the app was closed', () => {
    expect(readRest(saved, NOW + 30_000)).toBeNull();
  });

  it.each([
    [null],
    ['not json'],
    ['{}'],
    [JSON.stringify({ endsAt: 'soon', total: 90 })],
    [JSON.stringify({ endsAt: NOW + 5000, total: 0 })],
  ])('ignores %s', (text) => {
    expect(readRest(text, NOW)).toBeNull();
  });
});
