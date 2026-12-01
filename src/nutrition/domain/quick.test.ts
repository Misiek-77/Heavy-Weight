import { describe, expect, it } from 'vitest';
import { diaryCsv } from '../data/csv';
import { copyEntries } from './diary';
import { dayTotals } from './nutrients';
import { isQuick, QUICK_NAME, quickEntry, quickValues } from './quick';

const base = { id: 'q1', date: '2026-12-01', meal: 'lunch' as const, createdAt: '2026-12-01T12:00:00.000Z' };

describe('quick entries', () => {
  it('count fully towards the day and the meal', () => {
    const e = quickEntry({ name: 'Pizza na mieście', kcal: 850, protein: 30, fat: 35, carbs: 100 }, base);
    const t = dayTotals([e], '2026-12-01');
    expect(t.day.kcal).toBe(850);
    expect(t.meals.lunch.protein).toBe(30);
    expect(t.meals.lunch.fat).toBe(35);
    expect(t.meals.lunch.carbs).toBe(100);
    expect(isQuick(e)).toBe(true);
  });

  it('get a default name and give their totals back for editing', () => {
    const e = quickEntry({ name: '  ', kcal: 400, protein: 0, fat: 0, carbs: 0 }, base);
    expect(e.name).toBe(QUICK_NAME);
    expect(quickValues(e)).toEqual({ name: '', kcal: 400, protein: 0, fat: 0, carbs: 0 });
  });

  it('stay quick when copied to another day', () => {
    const e = quickEntry({ name: 'Obiad w pracy', kcal: 700, protein: 40, fat: 20, carbs: 80 }, base);
    const [copy] = copyEntries([e], '2026-12-02', 'dinner', '2026-12-02T18:00:00.000Z', () => 'q2');
    expect(isQuick(copy)).toBe(true);
    expect(dayTotals([copy], '2026-12-02').day.kcal).toBe(700);
  });

  it('leave the amount empty in the spreadsheet', () => {
    const e = quickEntry({ name: 'Kebab', kcal: 900, protein: 45, fat: 40, carbs: 90 }, base);
    const row = diaryCsv([e]).split('\r\n')[1];
    expect(row).toBe('2026-12-01;Obiad;Kebab;;900;45;40;90;;;');
  });
});
