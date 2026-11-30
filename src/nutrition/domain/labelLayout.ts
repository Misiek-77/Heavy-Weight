/**
 * Rebuilds the rows of a photographed table from the words the OCR engine found and where it found them.
 *
 * Tesseract splits a nutrition table into blocks: the row names in one, the amounts in another, so its plain
 * text lists all the names first and all the numbers after ("Tłuszcz / Węglowodany / Białko / 12,21 g / 86,64 g /
 * 42,25 g"). Placing each word by its position puts every amount back next to its name. A photo is rarely
 * level, so the rows are followed along the slope of the text rather than straight across.
 */

export interface PlacedWord {
  text: string;
  /** Box in image pixels. */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const median = (list: number[]) => {
  if (list.length === 0) return 0;
  const s = [...list].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

/**
 * The tilt of the text (dy per dx), from pairs of neighbouring words of similar size that sit side by side.
 * Robust to stray words: the median of many pairs.
 */
function slopeOf(words: PlacedWord[], height: number): number {
  const slopes: number[] = [];
  const byX = [...words].sort((a, b) => a.x0 - b.x0);
  for (let i = 0; i < byX.length; i++) {
    const a = byX[i];
    const ha = a.y1 - a.y0;
    let taken = 0;
    for (let j = i + 1; j < byX.length && taken < 2; j++) {
      const b = byX[j];
      const hb = b.y1 - b.y0;
      const dx = (b.x0 + b.x1) / 2 - (a.x0 + a.x1) / 2;
      if (dx <= 0 || dx > height * 12) continue;
      if (Math.abs(ha - hb) > 0.35 * Math.max(ha, hb)) continue;
      const dy = (b.y0 + b.y1) / 2 - (a.y0 + a.y1) / 2;
      // Only words on (nearly) the same row: at most about 15 degrees apart.
      if (Math.abs(dy) > dx * 0.27 || Math.abs(dy) > height * 1.5) continue;
      slopes.push(dy / dx);
      taken++;
    }
  }
  return slopes.length >= 3 ? median(slopes) : 0;
}

/** The words as lines of text, each row of the table on one line, left to right, top to bottom. */
export function rowsFromWords(input: PlacedWord[]): string {
  const words = input.filter((w) => w.text.trim() !== '' && w.y1 > w.y0 && w.x1 > w.x0);
  if (words.length === 0) return '';
  const height = median(words.map((w) => w.y1 - w.y0));
  const slope = slopeOf(words, height);
  // Each word's height on the page with the tilt taken out.
  const level = (w: PlacedWord) => (w.y0 + w.y1) / 2 - slope * ((w.x0 + w.x1) / 2);

  const sorted = [...words].sort((a, b) => level(a) - level(b));
  const rows: { level: number; height: number; words: PlacedWord[] }[] = [];
  for (const w of sorted) {
    const h = w.y1 - w.y0;
    const at = level(w);
    // The nearest row whose middle is within half a line of this word.
    let best: (typeof rows)[number] | null = null;
    for (const r of rows) {
      const gap = Math.abs(r.level - at);
      if (gap <= 0.5 * Math.min(Math.max(r.height, h), 2 * Math.min(r.height, h)) && (!best || gap < Math.abs(best.level - at))) best = r;
    }
    if (best) {
      best.words.push(w);
      // The row's level follows its words; its height stays that of its typical word.
      best.level = best.words.reduce((s, x) => s + level(x), 0) / best.words.length;
      best.height = median(best.words.map((x) => x.y1 - x.y0));
    } else rows.push({ level: at, height: h, words: [w] });
  }
  return rows
    .sort((a, b) => a.level - b.level)
    .map((r) =>
      r.words
        .sort((a, b) => a.x0 - b.x0)
        .map((w) => w.text.trim())
        .join(' '),
    )
    .join('\n');
}
