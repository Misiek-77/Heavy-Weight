import type { Nutrients } from './types';

/**
 * Reads the nutrition table of a food label from OCR text. Built for Polish labels, including the common
 * bilingual ones ("Tłuszcz/Fat"), and for what OCR really does to a photo of a curved, glossy package:
 *
 * - row names come back garbled or cut off ("W prpać > yias" for "Węglowodany", "lowodany", "Muszcz"). Names are
 *   matched loosely, and EU labels list the rows in a fixed order, so a row that cannot be named takes the place
 *   left for it between the rows that can;
 * - the "g" after a number turns into a digit and decimal commas vanish or turn into spaces ("1,5 g" → "159",
 *   "86,64 g" → "86 64 g"). The energy row survives best (the kJ figure pins the kcal one), so the readings of fat,
 *   carbohydrates and protein are chosen together to fit it: 4 kcal per gram of protein and carbohydrate, 9 per
 *   gram of fat. Sugars may not exceed carbohydrates nor saturates fat;
 * - thousands written with a space ("2 715,55 kJ"), kJ and kcal on one line or on two, in either order;
 * - O instead of 0, B instead of 8, letters misread inside words, a value pushed onto the next line.
 *
 * It also tells whether the values are per 100 g or per portion: ready meals (catering) give only the energy and
 * nutrients of the whole portion, often without its weight.
 */

export interface LabelReading {
  /** Values that were found: per 100 g (or 100 ml), or per portion when `basis` is "portion". */
  values: Partial<Nutrients>;
  /**
   * What the values are for. "portion" only when the label gives a portion column and no 100 g one and the
   * portion's weight is unknown: then the values are those of the whole portion.
   */
  basis: 'per100' | 'portion';
  /** When the label gave only a per-portion column with its size in grams; values were scaled to 100 g. */
  portionGrams?: number;
}

type Key = keyof Nutrients;
/** Table rows in the order EU rules print them; saturates is a row of its own, only used to place the others. */
type Row = Key | 'saturates';
const ORDER: Row[] = ['fat', 'saturates', 'carbs', 'sugar', 'fiber', 'protein', 'salt'];

/** Words that name a row, without diacritics, Polish and English. Checked in this order. */
const KEYWORDS: [Row | 'energy', string[]][] = [
  ['energy', ['energetyczna', 'energia', 'energy']],
  ['sugar', ['cukry', 'sugars', 'sugar']],
  ['fat', ['tluszcz', 'fat']],
  ['carbs', ['weglowodany', 'carbohydrate']],
  ['fiber', ['blonnik', 'fibre', 'fiber']],
  ['protein', ['bialko', 'protein']],
  ['salt', ['sol', 'salt']],
];

/** Lower case, no diacritics, "ł" as "l". */
const plain = (s: string) => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '');

/**
 * Fewest edits that make `word` into some piece of `text` (the piece may start and end anywhere): how well the
 * word appears inside the text, allowing for OCR slips.
 */
function within(word: string, text: string): number {
  let prev: number[] = Array.from({ length: text.length + 1 }, () => 0);
  for (let i = 1; i <= word.length; i++) {
    const cur = [i];
    for (let j = 1; j <= text.length; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (word[i - 1] === text[j - 1] ? 0 : 1));
    prev = cur;
  }
  return Math.min(...prev);
}

/** Edits allowed when looking for a word of this length: none for short words, about one in three or four letters. */
const allowance = (n: number) => (n <= 3 ? 0 : n <= 5 ? 1 : n <= 8 ? 2 : 3);

/**
 * How well a row name matches a keyword, as a share of slips (0 is exact), or Infinity. Either the keyword
 * appears in the name ("tluszcz/fat", "p> (luszezz") or the name is a piece of the keyword cut off by the edge of
 * the photo or the fold of the package ("lowodany", "tlus").
 */
function matchKeyword(name: string, keyword: string): number {
  const compact = name
    .replace(/[^a-z ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!compact) return Infinity;
  let best = Infinity;
  const errors = within(keyword, compact);
  if (errors <= allowance(keyword.length)) best = errors / keyword.length;
  // A cut-off name: one of its words (4 letters or more) is a piece of the keyword.
  if (keyword.length >= 5)
    for (const word of compact.split(' ')) {
      if (word.length < 4) continue;
      const e = within(word, keyword);
      if (e <= Math.floor(word.length / 5)) best = Math.min(best, (e + 1) / word.length);
    }
  return best;
}

/** The name of a line: the text before its first digit. */
const nameOf = (line: string) => line.split(/\d/)[0];

/** What a line is about, from its name, in either language ("tluszcz/fat"). */
function lineKey(line: string): Row | 'energy' | null {
  const name = nameOf(line);
  if (/nasyc|saturat|kwas\w* tl|tluszczow/.test(name)) return 'saturates';
  if (/polyol|skrobia|starch|alkohol|jednonienas|wielonienas|mono|poly/.test(name)) return null;
  // "w tym cukry": the "w tym" says it is a sub-row; what follows decides which.
  const rest = name.replace(/^.*?\b(w ?tym|of which|in tym)\b/, ' ');
  let found: Row | 'energy' | null = null;
  let score = Infinity;
  for (const [key, words] of KEYWORDS)
    for (const w of words) {
      const s = matchKeyword(rest, w);
      if (s < score) {
        score = s;
        found = key;
      }
    }
  return found;
}

interface Token {
  /** The number as written, with a decimal point. */
  text: string;
  value: number;
  /** "kcal", "kj", "k" (an energy unit OCR garbled), "mg", "g" or "" when none was read. */
  unit: string;
}

/**
 * The line with OCR's usual damage to numbers undone: O, B, A, S, Z read for 0, 8, 4, 5, 2 inside amounts;
 * thousands written with a space ("2 715,55"); a decimal comma read as a space ("86 64 g") or with a space after
 * it ("6, 69").
 */
function repairNumbers(line: string): string {
  return (
    line
      // Letters inside an amount with a decimal part ("ba.27" for "84.27", "2o,5" for "20,5").
      .replace(/(?<![a-z\d])([\dobasz]{1,3})([.,]\d{1,2}(?![\d])| \d{2}(?=\s*[gq9]\b))/g, (all, whole: string, rest: string) =>
        (/[obasz]/.test(whole) && /\d|^[ob]/.test(whole)) || /^[ba]{2}$/.test(whole)
          ? whole.replace(/o/g, '0').replace(/b/g, '8').replace(/a/g, '4').replace(/s/g, '5').replace(/z/g, '2') + rest
          : all,
      )
      .replace(/(?<=\d)[o](?=[\d.,\s]|$)/g, '0')
      .replace(/(?<=[\s<~(]|^)[o](?=[.,]\d)/g, '0')
      // "/,5g": a 7 whose top OCR saw as a slash.
      .replace(/(?<=\s|^)\/(?=[.,]\d)/g, '7')
      // Thousands: "2 715,55" and "2 715 kJ".
      .replace(/(?<![\d.,])(\d{1,2}) (\d{3})(?=[.,]\d|\s*k)/g, '$1$2')
      // "86 64 g", "633 23 kcal": a decimal comma read as a space, then a unit.
      .replace(/(?<![\d.,])(\d{1,3}) (\d{2})(?=\s*(?:[gq](?![a-z])|k))/g, '$1.$2')
      // "6, 69": a space after the decimal comma.
      .replace(/(?<![\d.,])(\d{1,3}), (\d{1,3})(?![\d.,])/g, '$1,$2')
  );
}

/**
 * Numbers in a line, decimal commas as points. A digit stuck to letters ("-5akoproe", a garbled word) is part of
 * the word, not an amount.
 */
function numbersIn(line: string): Token[] {
  const fixed = repairNumbers(line);
  const out: Token[] = [];
  for (const m of fixed.matchAll(/(?<![a-z\d.,])(\d+(?:[.,]\d+)?)\s*(kcal|kj|k[a-z!.]{0,3}|mg|g|q)?(?![a-z])/gi)) {
    const text = m[1].replace(',', '.');
    const value = parseFloat(text);
    let unit = (m[2] ?? '').toLowerCase();
    if (unit === 'q') unit = 'g';
    else if (unit.startsWith('k') && unit !== 'kcal' && unit !== 'kj') unit = unit.startsWith('kc') ? 'kcal' : /j/.test(unit) ? 'kj' : 'k';
    if (Number.isFinite(value)) out.push({ text, value, unit });
  }
  return out;
}

/** How many decimals the label prints its gram amounts with: 1 on most packages, 2 on some (catering). */
function decimalsOf(tokens: Token[]): 1 | 2 {
  let one = 0;
  let two = 0;
  for (const t of tokens) {
    const d = (t.text.split('.')[1] ?? '').length;
    if (t.value < 1) continue;
    if (d === 1) one++;
    // A two-decimal number is a sure sign only with a unit after it; without one its last digit may be a "g".
    if (d === 2 && t.unit === 'g') two++;
  }
  return two >= 2 && two > one ? 2 : 1;
}

/**
 * What a misread amount may really have been, each with the number of repairs it took: as read; with its last
 * digit dropped when no unit follows (a "g" read as 9, 0, 1, 4, 7 or 8); with a lost decimal comma put back after
 * the first or second digit; or with a middle 8 read as the comma.
 */
function readings(t: Token, decimals: 1 | 2, nineIsG = false): { value: number; edits: number }[] {
  const out = new Map<number, number>();
  const add = (written: string, edits: number) => {
    const value = Math.round(parseFloat(written) * 1000) / 1000;
    // A reading with more decimals than the label prints is less likely.
    const cost = edits + ((written.split('.')[1] ?? '').length > decimals ? 2 : 0);
    if (Number.isFinite(value) && value >= 0 && (out.get(value) ?? Infinity) > cost) out.set(value, cost);
  };
  // "1,19" with no unit after it on a one-decimal label is most likely "1,1g" with the g read as 9: that reading
  // comes first.
  // On such a label a whole number ending in 9 is likewise most often an amount with its g ("109" for 10 g).
  const gAsNine =
    nineIsG || (!t.unit && (new RegExp(`^\\d+\\.\\d{${decimals}}9$`).test(t.text) || (decimals === 1 && /^\d{2,}9$/.test(t.text))));
  const variants: [string, number][] = [[t.text, gAsNine ? 1 : 0]];
  if (!t.unit && /[901478]$/.test(t.text) && t.text.replace('.', '').length >= 2)
    variants.push([t.text.slice(0, -1).replace(/\.$/, ''), gAsNine ? 0 : 1]);
  for (const [s, e] of variants) {
    add(s, e);
    if (!s.includes('.') && s.length >= 2) {
      for (let at = 1; at < s.length && at <= 3; at++)
        if (s.length - at <= decimals || at <= 2) add(`${s.slice(0, at)}.${s.slice(at)}`, e + 1);
      if (s.length === 3 && s[1] === '8') add(`${s[0]}.${s[2]}`, e + 2);
    }
  }
  return [...out].map(([value, edits]) => ({ value, edits })).sort((a, b) => a.edits - b.edits);
}

/**
 * The amounts of a table row: the numbers after the last word that comes before them. A table prints the values
 * to the right of the name, so a digit OCR left inside a garbled name ("| 2 mł io oekinko 109") is not taken for
 * one, and letters after the numbers ("34,11 y oD") do not hide them.
 */
function rowNumbers(line: string): Token[] {
  const nums = numbersIn(line);
  if (nums.length === 0) return nums;
  const fixed = repairNumbers(line);
  const lastNumber = [...fixed.matchAll(/\d/g)].at(-1)!.index;
  let end = 0;
  for (const m of fixed.matchAll(/[a-z]{2,}/g)) {
    if (m.index > lastNumber) break;
    if (!/^(kcal|kj|mg)$/.test(m[0])) end = m.index + m[0].length;
  }
  const found = numbersIn(fixed.slice(end));
  // A lone digit before a proper amount ("luszcz 1 12,21 g") is a speck or a misread letter of the name.
  const weak = (t: Token) => !t.unit && /^\d$/.test(t.text);
  return found.length > 1 && weak(found[0]) && !weak(found[1]) ? found.slice(1) : found;
}

/** Portion size from a header like "w porcji (30 g)" or "per portion 30 g". */
function portionSize(text: string): number | undefined {
  const m = /(porcj\w*|portion|serving)[^\d\n]{0,15}(\d+(?:[.,]\d+)?)\s*(g|ml)\b/.exec(text);
  const grams = m ? parseFloat(m[2].replace(',', '.')) : NaN;
  return grams > 0 ? grams : undefined;
}

/** Whether the table has a 100 g (or 100 ml) column. */
const hasPer100 = (text: string) =>
  /(w|na|per|\/)\s*100\s*(g|ml)|100\s*(g|ml)\s*(produktu|zawiera)/.test(text) || /^\s*100\s*g\s*$/m.test(text);

/** Whether two amounts agree within a share of the second. */
const near = (a: number, b: number, share: number) => b > 0 && Math.abs(a - b) <= share * b;

/** kJ per kcal. Labels round in different ways, so pairs are accepted a little either side. */
const KJ = 4.184;

/**
 * The energy in kcal from the lines of the energy row: the line with its name and the lines around it that
 * carry no other row's name (kJ and kcal are often printed one under the other, in either order).
 */
function energyFrom(lines: string[], at: number): number | undefined {
  const near1 = [at, at + 1, at - 1, at + 2].filter((i) => i >= 0 && i < lines.length && (i === at || lineKey(lines[i]) === null));
  const nums = near1
    .flatMap((i) => numbersIn(lines[i]))
    .filter((n) => n.value > 0)
    // A kJ figure that lost its decimal comma and thousands space ("2 638,60" read as "265860").
    .map((n) => (n.unit === 'kj' && n.value >= 10000 && /^\d+$/.test(n.text) ? { ...n, value: n.value / 100 } : n));
  // A pair where one is about 4.18 times the other: the smaller is the kcal. Survives units OCR garbled.
  for (const big of nums)
    for (const small of nums)
      if (big !== small && big.unit !== 'kcal' && small.unit !== 'kj' && near(big.value / small.value, KJ, 0.03)) return small.value;
  const kcal = nums.find((n) => n.unit === 'kcal');
  if (kcal) return kcal.value;
  const kj = nums.find((n) => n.unit === 'kj');
  if (kj) return Math.round(kj.value / KJ);
  return undefined;
}

/** Lines that end the table: dates, storage, the maker. */
const TABLE_END =
  /\d{1,2}[.,]\d{1,2}[.,]\d{4}|masa netto|net weight|netto|przechowyw|najlepiej spozyc|nalezy spozyc|data produkcji|produkcji|rekomendujemy|wyprodukowan|spozyc do/;

export function readLabel(ocrText: string): LabelReading {
  const all = plain(ocrText);
  const lines = all
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // The energy row: by its name, or else the line with a kJ figure (its name lost at the edge of the photo).
  let energyAt = lines.findIndex(
    (l) => lineKey(l) === 'energy' && numbersIn(l).length + numbersIn(lines[lines.indexOf(l) + 1] ?? '').length > 0,
  );
  if (energyAt < 0) energyAt = lines.findIndex((l) => lineKey(l) === 'energy');
  const energyUnit = (l: string) => !/menu|posilk|diet|dzienn/.test(l) && numbersIn(l).some((n) => n.unit.startsWith('k') && n.value >= 20);
  if (energyAt < 0) energyAt = lines.findIndex(energyUnit);
  let kcal = energyAt >= 0 ? energyFrom(lines, energyAt) : undefined;

  // The table: lines after the energy row that carry a number, up to the dates, the net weight or the end.
  // Ingredient lines (with percentages) are not part of it. A name alone on its line names the amount on the next.
  const table: { key: Row | null; first: Token; second?: Token }[] = [];
  let pending: Row | null = null;
  for (let i = energyAt >= 0 ? energyAt + 1 : 0; i < lines.length; i++) {
    const line = lines[i];
    if (TABLE_END.test(line)) {
      if (table.length > 0) break;
      continue;
    }
    let key = lineKey(line);
    if (key === 'energy' || /%/.test(line)) continue;
    // The kJ or kcal line just under the energy row.
    const nums = rowNumbers(line).filter((n) => n.unit !== 'kcal' && n.unit !== 'kj' && n.unit !== 'k');
    if (numbersIn(line).some((n) => n.unit === 'kcal' || n.unit === 'kj' || n.unit === 'k') && nums.length === 0) continue;
    if (nums.length === 0) {
      if (key) pending = key;
      continue;
    }
    // A lone digit with no unit and no name is a speck OCR read, not an amount.
    const weak = !nums[0].unit && /^\d$/.test(nums[0].text);
    if (!key && pending && !weak) key = pending;
    pending = null;
    if (!key && weak) continue;
    table.push({ key, first: nums[0], second: nums[1] });
  }

  // Rows without a readable name take the places left for them between named rows, in the fixed order. Fibre is
  // optional: a label that never names it has no such row, and when there is one place too many it is the one
  // left empty.
  const noFiber = !/blonnik|fibre|fiber/.test(all);
  const named: (Row | null)[] = table.map((r) => r.key as Row | null);
  for (let i = 0; i < table.length; i++) {
    if (named[i]) continue;
    let j = i;
    while (j < table.length && !named[j]) j++;
    const before = i > 0 ? ORDER.indexOf(named[i - 1] as Row) : -1;
    const after = j < table.length ? ORDER.indexOf(named[j] as Row) : ORDER.length;
    let places = ORDER.slice(before + 1, Math.max(before + 1, after));
    const run = j - i;
    if (noFiber || places.length > run) places = places.filter((p) => p !== 'fiber');
    if (places.length === run) for (let k = 0; k < run; k++) named[i + k] = places[k];
    // At the end of the table: when it was cut off at the bottom of the photo the rows that are there fill the
    // places from the top, and lines read below it (the maker, the dates) are left over.
    else if (j === table.length && i > 0) for (let k = 0; k < Math.min(run, places.length); k++) named[i + k] = places[k];
    i = j;
  }

  // Salt is printed with two decimals even on labels that give one for everything else, so it does not count.
  const decimals = decimalsOf(table.filter((_, i) => named[i] !== 'salt').flatMap((r) => [r.first, ...(r.second ? [r.second] : [])]));

  const rows = new Map<Row, { first: Token; second?: Token }>();
  table.forEach((r, i) => {
    const key = named[i] as Row | null;
    if (key && !rows.has(key)) rows.set(key, r);
  });

  const portion = portionSize(all);
  const per100 = hasPer100(all);

  const values: Partial<Nutrients> = {};
  const plainValue = (t: Token) => (t.unit === 'mg' ? t.value / 1000 : t.value);

  // Values the label gives for a whole portion can add up to more than 100 g.
  const limit = per100 || portion ? 100 : 1000;

  // Fat, carbohydrates, protein and fibre, chosen together to fit the energy when it is known. EU labels count
  // fibre apart from carbohydrates, at 2 kcal per gram.
  const macros = (['fat', 'carbs', 'protein'] as const).filter((k) => rows.has(k));
  const fiberRow = rows.get('fiber');
  let fiberFit: number | undefined;
  if (kcal && macros.length === 3) {
    const options = macros.map((k) => readings(rows.get(k)!.first, decimals).filter((r) => r.value <= limit));
    const fiberOptions = fiberRow
      ? fiberRow.first.unit === 'mg'
        ? [{ value: fiberRow.first.value / 1000, edits: 0 }]
        : readings(fiberRow.first, decimals).filter((r) => r.value <= 50)
      : [{ value: 0, edits: 0 }];
    let best: { pick: number[]; fiber: number; cost: number } | null = null;
    for (const f of options[0])
      for (const c of options[1])
        for (const p of options[2])
          for (const fb of fiberOptions) {
            if (f.value + c.value + p.value + fb.value > limit) continue;
            const energy = p.value * 4 + c.value * 4 + fb.value * 2 + f.value * 9;
            const miss = Math.abs(energy - kcal) / kcal;
            const cost = miss * 100 + (f.edits + c.edits + p.edits + fb.edits) * 0.5;
            if (!best || cost < best.cost) best = { pick: [f.value, c.value, p.value], fiber: fb.value, cost };
          }
    // Only trusted when it fits the energy closely; otherwise the plain readings stand, flagged on the check screen.
    if (best && best.cost <= 12) {
      macros.forEach((k, n) => (values[k] = best!.pick[n]));
      if (fiberRow) fiberFit = best.fiber;
    }
  }
  // Without the energy to check against: the reading that needed the fewest repairs.
  for (const k of macros) {
    if (values[k] !== undefined) continue;
    const row = rows.get(k)!;
    values[k] =
      row.first.unit === 'mg'
        ? row.first.value / 1000
        : (readings(row.first, decimals).filter((r) => r.value <= limit)[0]?.value ?? row.first.value);
  }

  // The energy from the macronutrients, when the energy row could not be read but all three were.
  if (kcal === undefined && energyAt >= 0 && macros.length === 3) {
    const k = numbersIn(lines[energyAt]).find((n) => n.value >= 1);
    const fromMacros = values.protein! * 4 + values.carbs! * 4 + values.fat! * 9;
    // A kcal figure with its unit lost: accepted when the macronutrients agree with it.
    if (k && near(k.value, fromMacros, 0.06)) kcal = k.value;
  }

  // Sugars within carbohydrates, saturates within fat, salt and fibre plausible: the least repaired reading that fits.
  const inside = (k: Row, max: number) => {
    const row = rows.get(k);
    if (!row) return undefined;
    if (row.first.unit === 'mg') return row.first.value / 1000;
    // Salt keeps two decimals ("0,08"), unless the label prints one and a "g" was plainly read as 9 ("149" for 1,4 g).
    const saltG = k === 'salt' && decimals === 1 && !row.first.unit && /^\d{2,}9$/.test(row.first.text);
    const fits = readings(row.first, k === 'salt' && !saltG ? 2 : decimals, saltG).filter((r) => r.value <= max);
    // More than 5 g of salt is rare (soy sauce, stock cubes): a reading under it is preferred unless it takes much more repair.
    if (k === 'salt') fits.sort((x, y) => x.edits + (x.value > 5 ? 1.5 : 0) - (y.edits + (y.value > 5 ? 1.5 : 0)));
    // Nothing plausible ("65" g of salt in a meal): better left for the user to type than wrong.
    return fits[0]?.value;
  };
  const sugar = inside('sugar', values.carbs ?? limit);
  if (sugar !== undefined) values.sugar = sugar;
  const fib = fiberFit ?? inside('fiber', 50);
  if (fib !== undefined) values.fiber = fib;
  const salt = inside('salt', per100 ? 100 : 20);
  if (salt !== undefined) values.salt = salt;
  if (kcal !== undefined) values.kcal = kcal;

  // A stray "kcal" figure in the table part, when no energy row was recognised. Not a diet's daily total from a
  // catering header ("Wybór menu 5 posiłków 2500 kcal").
  if (values.kcal === undefined) {
    for (const line of lines) {
      if (/menu|posilk|diet|dzienn/.test(line)) continue;
      const k = numbersIn(line).find((n) => n.unit === 'kcal');
      if (k) {
        values.kcal = k.value;
        break;
      }
    }
  }

  // With both columns, the portion one is a further check: a 100 g value ten or a hundred times what the portion
  // implies most likely lost its decimal comma.
  if (portion && per100) {
    for (const [k, row] of rows) {
      if (k === 'saturates' || !row.second || row.second.value <= 0) continue;
      const a = values[k];
      if (a === undefined) continue;
      const expected = (plainValue(row.second) * 100) / portion;
      if (near(a, expected, 0.3)) continue;
      const fixed = [a / 10, a / 100].find((c) => near(c, expected, 0.15));
      if (fixed !== undefined) values[k] = Math.round(fixed * 1000) / 1000;
    }
  }

  // Only a portion column with its weight: scale everything to 100 g.
  if (portion && !per100) {
    const f = 100 / portion;
    for (const k of Object.keys(values) as Key[]) values[k] = Math.round(values[k]! * f * 10) / 10;
    return { values, basis: 'per100', portionGrams: portion };
  }

  // Per portion without its weight: said so by the label ("Wartość energetyczna porcji"), or plain from the
  // numbers (more than 100 g of nutrients, or more energy than any food has in 100 g).
  const macroSum = (values.fat ?? 0) + (values.carbs ?? 0) + (values.protein ?? 0);
  const portionOnly = !per100 && (/porcj|portion|serving/.test(all) || macroSum > 100 || (values.kcal ?? 0) > 900);
  return { values, basis: portionOnly ? 'portion' : 'per100' };
}

/** The values a label must give for a product to be saved. */
export const REQUIRED: Key[] = ['kcal', 'protein', 'fat', 'carbs'];

/**
 * How much a reading can be trusted, to choose among readings of the same photo (several OCR passes, or the
 * same pass read as plain text and as rebuilt rows): the values it found, more for the required ones, and much
 * more when its energy agrees with its fat, carbohydrates and protein, and its sub-rows fit within their rows.
 */
export function readingScore(r: LabelReading): number {
  const v = r.values;
  let score = 0;
  for (const k of REQUIRED) if (v[k] !== undefined) score += 2;
  for (const k of ['sugar', 'fiber', 'salt'] as const) if (v[k] !== undefined) score += 1;
  if (v.kcal !== undefined && v.fat !== undefined && v.carbs !== undefined && v.protein !== undefined) {
    const energy = v.fat * 9 + v.carbs * 4 + v.protein * 4 + (v.fiber ?? 0) * 2;
    const miss = Math.abs(energy - v.kcal) / Math.max(1, v.kcal);
    score += miss <= 0.04 ? 6 : miss <= 0.1 ? 3 : -2;
  }
  if (v.sugar !== undefined && v.carbs !== undefined && v.sugar > v.carbs) score -= 2;
  if (r.basis === 'per100' && (v.kcal ?? 0) > 900) score -= 3;
  return score;
}

/** The most trustworthy of several readings of one photo; on a tie, the earlier one. */
export function bestReading(list: LabelReading[]): LabelReading {
  return list.reduce((best, r) => (readingScore(r) > readingScore(best) ? r : best));
}

/** A reading good enough to stop at: everything required, and an energy that agrees with the macronutrients. */
export const trustworthy = (r: LabelReading) => readingScore(r) >= 14;

/**
 * The reading of a photo from its OCR passes (each as plain text and as rebuilt table rows), with the text it
 * came from, for the check screen.
 */
export function readLabelPasses(passes: { text: string; rows: string }[]): { reading: LabelReading; text: string } {
  const candidates = passes.flatMap((p) => [
    { reading: readLabel(p.rows), text: p.rows },
    { reading: readLabel(p.text), text: p.text },
  ]);
  if (candidates.length === 0) return { reading: readLabel(''), text: '' };
  return candidates.reduce((best, c) => (readingScore(c.reading) > readingScore(best.reading) ? c : best));
}
