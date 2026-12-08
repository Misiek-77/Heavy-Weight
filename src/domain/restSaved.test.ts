import { describe, expect, it } from 'vitest';
import { MAX_REST_TRACK_SECONDS, readRest, restTrack } from './restSaved';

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

describe('the recording of a rest', () => {
  const RATE = 8000;
  const at = (wav: Uint8Array, second: number) => wav.slice(44 + second * RATE, 44 + second * RATE + 400);
  const loud = (samples: Uint8Array) => Math.max(...samples) - Math.min(...samples);

  it('is silent for the rest and sounds at its end', () => {
    const chime = Float32Array.from({ length: 800 }, (_, i) => (i % 2 ? 0.5 : -0.5));
    const wav = restTrack(90, RATE, chime)!;
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe('RIFF');
    // A little longer than the rest, so the sound plays out.
    expect(wav.length - 44).toBe(Math.ceil(91.5 * RATE));
    expect(loud(at(wav, 45))).toBe(0);
    expect(Array.from(wav.subarray(44 + 90 * RATE, 44 + 90 * RATE + 2))).toEqual([65, 192]);
  });

  it('beeps at the end while the recorded sound is not available', () => {
    expect(loud(at(restTrack(30, RATE)!, 30))).toBeGreaterThan(100);
  });

  it('sounds at once when the time is already up, and is not made for an absurd length', () => {
    expect(loud(at(restTrack(-5, RATE)!, 0))).toBeGreaterThan(100);
    expect(restTrack(MAX_REST_TRACK_SECONDS + 1, RATE)).toBeNull();
  });
});
