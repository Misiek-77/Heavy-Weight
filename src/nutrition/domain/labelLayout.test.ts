import { describe, expect, it } from 'vitest';
import { rowsFromWords, type PlacedWord } from './labelLayout';

/** A word of a given height at a place, as Tesseract reports it. */
const word = (text: string, x: number, y: number, w = text.length * 20, h = 30): PlacedWord => ({
  text,
  x0: x,
  y0: y,
  x1: x + w,
  y1: y + h,
});

describe('rebuilding table rows from word positions', () => {
  it('puts each amount back next to its name when the names and the numbers came as separate blocks', () => {
    // The order Tesseract lists them in: the names column first, then the numbers column.
    const words = [
      word('Tłuszcz', 0, 0),
      word('Węglowodany', 0, 50),
      word('Białko', 0, 100),
      word('12,21', 600, 2),
      word('g', 720, 2),
      word('86,64', 600, 52),
      word('g', 720, 52),
      word('42,25', 600, 101),
      word('g', 720, 101),
    ];
    expect(rowsFromWords(words)).toBe('Tłuszcz 12,21 g\nWęglowodany 86,64 g\nBiałko 42,25 g');
  });

  it('follows the rows of a tilted photo instead of reading straight across', () => {
    // Every row climbs 40 px over the 800 px of its width, more than the 50 px between rows would allow straight.
    const tilt = 0.05;
    const rows = ['Tłuszcz 19,55 g', 'Węglowodany 84,27 g', 'Białko 34,11 g', 'Sól 3,65 g'];
    const words: PlacedWord[] = [];
    rows.forEach((row, r) =>
      row.split(' ').forEach((text, i) => {
        const x = [0, 600, 720][i];
        const centre = x + (text.length * 20) / 2;
        words.push(word(text, x, 300 + r * 45 - centre * tilt));
      }),
    );
    // Shuffled, as no order can be relied on.
    words.sort((a, b) => a.x0 * 7 + a.y0 - (b.x0 * 7 + b.y0));
    expect(rowsFromWords(words)).toBe(rows.join('\n'));
  });

  it('keeps small print and a large heading on their own lines', () => {
    const words = [
      word('Wartość', 0, 0, 200, 60),
      word('odżywcza', 220, 0, 240, 60),
      word('w', 0, 70),
      word('100', 40, 70),
      word('g', 120, 70),
    ];
    expect(rowsFromWords(words)).toBe('Wartość odżywcza\nw 100 g');
  });

  it('gives nothing for no words', () => {
    expect(rowsFromWords([])).toBe('');
    expect(rowsFromWords([word(' ', 0, 0)])).toBe('');
  });
});
