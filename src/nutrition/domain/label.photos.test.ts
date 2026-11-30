import { describe, expect, it } from 'vitest';
import { readLabel, readLabelPasses, trustworthy, type LabelReading } from './label';
import { PHOTOS } from './labelPhotos.fixture';
import type { Nutrients } from './types';

/** What the four labels in the photos really say. */
const TRUTH: Record<string, Partial<Nutrients>> = {
  burger: { kcal: 647.71, fat: 19.55, carbs: 84.27, sugar: 15.95, protein: 34.11, salt: 3.65 },
  pol: { kcal: 633.83, fat: 12.21, carbs: 86.64, sugar: 8.63, protein: 42.25, salt: 3.7 },
  third: { kcal: 633.26, fat: 23.62, carbs: 62.77, sugar: 2.65, protein: 43.42, salt: 1.97 },
  per100: { kcal: 221, fat: 7.5, carbs: 27, sugar: 6.6, fiber: 1.5, protein: 10, salt: 1.4 },
};

/** The reading the app makes of a photo: the second pass only when the first does not add up (as in LabelPhoto). */
function readPhoto(id: string): LabelReading {
  const { passes } = PHOTOS[id];
  const first = readLabelPasses(passes.slice(0, 1));
  return trustworthy(first.reading) ? first.reading : readLabelPasses(passes).reading;
}

/** Checks the values that should have been read; energy within 1 kcal (OCR often loses its decimals). */
function expectValues(reading: LabelReading, keys: (keyof Nutrients)[], label: string) {
  for (const k of keys) {
    const want = TRUTH[label][k]!;
    if (k === 'kcal') expect(Math.abs((reading.values.kcal ?? 0) - want), k).toBeLessThanOrEqual(1);
    else expect(reading.values[k], k).toBeCloseTo(want, 2);
  }
}

describe("the user's photos of catering labels (values per portion, two decimals, kcal above kJ)", () => {
  it('burger from a distance: all but salt, which OCR read as "165 g"', () => {
    const r = readPhoto('7');
    expect(r.basis).toBe('portion');
    expectValues(r, ['kcal', 'fat', 'carbs', 'sugar', 'protein'], 'burger');
    // "BA.27 9" was 84,27 g: letters read for digits.
    expect(r.values.carbs).toBe(84.27);
  });

  it('burger close up: "647 /1 kon!" next to "2 715,55 ki" still gives the kcal', () => {
    const r = readPhoto('11');
    expect(r.basis).toBe('portion');
    expectValues(r, ['kcal', 'fat', 'carbs', 'sugar', 'protein'], 'burger');
    // The salt was not readable ("> M NE"): left out rather than guessed.
    expect(r.values.salt).toBeUndefined();
  });

  it('burger cut off on the left and tilted: names like "Muszcz" and "lowodany" are still recognised', () => {
    const r = readPhoto('13');
    expectValues(r, ['kcal', 'fat', 'carbs', 'sugar', 'protein'], 'burger');
  });

  it('pork with the film folded over the table: "86 64 g" and "633 33 kcał" put back together', () => {
    const r = readPhoto('10');
    expect(r.basis).toBe('portion');
    expectValues(r, ['fat', 'carbs', 'sugar', 'protein', 'salt'], 'pol');
    // The kcal was read as 633,33 instead of 633,83.
    expect(Math.abs(r.values.kcal! - 633.83)).toBeLessThan(1);
  });

  it('pork in shadow, with no row name readable: rows placed by their order, kcal from a garbled kJ', () => {
    const r = readPhoto('14');
    expect(r.basis).toBe('portion');
    expectValues(r, ['fat', 'carbs', 'sugar', 'protein', 'salt'], 'pol');
    // From "2658,60 kJ" (the 3 read as 5): close, not exact.
    expect(Math.abs(r.values.kcal! - 633.83)).toBeLessThan(5);
  });

  it('third dish close up: every value', () => {
    const r = readPhoto('17');
    expect(r.basis).toBe('portion');
    expectValues(r, ['kcal', 'fat', 'carbs', 'sugar', 'protein', 'salt'], 'third');
  });

  it('third dish with glare: the first pass reads 23,62 as 43,62, so the second pass is used', () => {
    const { passes } = PHOTOS['19'];
    expect(trustworthy(readLabelPasses(passes.slice(0, 1)).reading)).toBe(false);
    const r = readPhoto('19');
    expectValues(r, ['kcal', 'fat', 'carbs', 'sugar', 'protein', 'salt'], 'third');
  });

  it('a badly blurred photo gives no energy and macronutrients that contradict each other, so nothing is trusted', () => {
    expect(trustworthy(readPhoto('15'))).toBe(false);
  });
});

describe("the user's photo of a table per 100 g with ruled lines between the rows", () => {
  it('reads nothing useful in the first pass (the letters are too large for it)', () => {
    const { passes } = PHOTOS['20'];
    expect(trustworthy(readLabelPasses(passes.slice(0, 1)).reading)).toBe(false);
  });

  it('reads every value in the second pass: "928 kJ/" over "221 kcal", "/,5g" for 7,5 g, "159" for 1,5 g', () => {
    const r = readPhoto('20');
    expect(r.basis).toBe('per100');
    expect(r.values).toEqual(TRUTH.per100);
  });
});

describe('reading OCR text of catering labels', () => {
  it('takes the kcal, not the kJ, with thousands written with a space', () => {
    const text = `Wartość energetyczna porcji 647,71 kcal
2 715,55 kJ
Tłuszcz 19,55 g
w tym kwasy tłuszczowe nasycone 4,62 g
Węglowodany 84,27 g
w tym cukry 15,95 g
Białko 34,11 g
Sól 3,65 g
Data produkcji: 25.11.2026`;
    expect(readLabel(text)).toEqual({ values: TRUTH.burger, basis: 'portion' });
  });

  it('takes the kcal when the kJ comes first on the same line', () => {
    const text = `Wartość energetyczna 2 638,60 kJ / 633,83 kcal
Tłuszcz 12,21 g
Węglowodany 86,64 g
Białko 42,25 g`;
    expect(readLabel(text).values.kcal).toBe(633.83);
  });

  it('does not take "w tym cukry" for carbohydrates nor "w tym kwasy nasycone" for fat', () => {
    const text = `Wartość energetyczna porcji 633,26 kcal
w tym kwasy tłuszczowe nasycone 4,14 g
Tłuszcz 23,62 g
w tym cukry 2,65 g
Węglowodany 62,77 g
Białko 43,42 g`;
    expect(readLabel(text).values).toMatchObject({ fat: 23.62, carbs: 62.77, sugar: 2.65, protein: 43.42 });
  });

  it('pairs a name and its amount printed on separate lines', () => {
    const text = `Wartość energetyczna 1046 kJ / 250 kcal
Tłuszcz
9 g
Węglowodany
30 g
Białko
8 g`;
    expect(readLabel(text).values).toMatchObject({ kcal: 250, fat: 9, carbs: 30, protein: 8 });
  });

  it('ignores the daily total in a catering header ("Wybór menu 5 posiłków 2500 kcal")', () => {
    const text = `Wybór menu 5 posiłków 2500 kcal
SKŁADNIKI: burger drobiowy`;
    expect(readLabel(text).values.kcal).toBeUndefined();
  });

  it('calls values per 100 g when the table says so, even with a portion word elsewhere', () => {
    const text = `Wartość odżywcza w 100 g
Wartość energetyczna 928 kJ/
221 kcal
Tłuszcz 7,5 g
Węglowodany 27 g
Białko 10 g
Zjedz całą porcję na ciepło`;
    expect(readLabel(text).basis).toBe('per100');
  });

  it('knows values are per portion when they add up to more than 100 g, even with the word "porcji" lost', () => {
    const text = `Wartość energetyczna 2 715,55 kJ
Tłuszcz 19,55 g
Węglowodany 84,27 g
Białko 34,11 g`;
    expect(readLabel(text).basis).toBe('portion');
  });
});
