import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { datedFileName } from './fileName';

describe('datedFileName', () => {
  beforeAll(() => {
    vi.stubEnv('TZ', 'Europe/Warsaw');
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('uses the local day, not the UTC one', () => {
    // Monday 30 November 2026, 00:00 in Warsaw is still Sunday 29 November in UTC.
    const monday = new Date(2026, 10, 30, 0, 0);
    expect(monday.toISOString().slice(0, 10)).toBe('2026-11-29');
    expect(datedFileName('trening-podsumowanie-week', monday, 'jpg')).toBe('trening-podsumowanie-week-2026-11-30.jpg');
    expect(datedFileName('trening-kopia', new Date(2026, 0, 1, 0, 30), 'json')).toBe('trening-kopia-2026-01-01.json');
  });
});
