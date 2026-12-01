import type { DiaryEntry, Meal } from './types';

/**
 * A quick entry: energy (and, if known, macros) written straight into the diary, for a meal out or anything
 * without a product. It is stored as an ordinary entry of 100 "grams" whose values per 100 g are the totals,
 * so day totals, copying meals and backups handle it with no special case.
 */
export const QUICK_PRODUCT_ID = 'quick';
export const QUICK_NAME = 'Szybki wpis';

export interface QuickValues {
  name: string;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

export const isQuick = (e: Pick<DiaryEntry, 'productId'>) => e.productId === QUICK_PRODUCT_ID;

export function quickEntry(values: QuickValues, base: { id: string; date: string; meal: Meal; createdAt: string }): DiaryEntry {
  return {
    ...base,
    productId: QUICK_PRODUCT_ID,
    name: values.name.trim() || QUICK_NAME,
    grams: 100,
    per100: { kcal: values.kcal, protein: values.protein, fat: values.fat, carbs: values.carbs },
  };
}

/** What a quick entry holds, for editing it: the totals, whatever amount it was saved with. */
export function quickValues(e: DiaryEntry): QuickValues {
  const share = e.grams / 100;
  return {
    name: e.name === QUICK_NAME ? '' : e.name,
    kcal: e.per100.kcal * share,
    protein: e.per100.protein * share,
    fat: e.per100.fat * share,
    carbs: e.per100.carbs * share,
  };
}
