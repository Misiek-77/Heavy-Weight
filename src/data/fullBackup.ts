import type { AppData, Photo } from '../domain/types';
import { serializeBackup as serializeDiet } from '../nutrition/data/backup';
import type { NutritionData } from '../nutrition/domain/types';
import { serializeBackup } from './backup';
import { COMBINED_APP } from './backupFormat';

/**
 * Everything in one file: workouts, the diet diary and the physique photos (as base64). `diet` or `photos` null
 * means that part could not be read and is left out, which is not the same as being empty.
 */
export async function buildFullBackup(parts: {
  training: AppData;
  diet: NutritionData | null;
  photos: Photo[] | null;
  now: string;
}): Promise<string> {
  const { training, diet, photos, now } = parts;
  return JSON.stringify({
    app: COMBINED_APP,
    version: 1,
    exportedAt: now,
    trening: JSON.parse(serializeBackup(training, now)),
    ...(diet ? { jadlospis: JSON.parse(serializeDiet(diet, now)) } : {}),
    ...(photos
      ? {
          photos: await Promise.all(
            photos.map(async (p) => ({ id: p.id, date: p.date, type: p.image.type, data: await toBase64(p.image) })),
          ),
        }
      : {}),
  });
}

async function toBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  // In pieces: passing a whole photo as arguments at once overflows the call stack.
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export type PhotosResult = { ok: true; photos: Photo[] | undefined } | { ok: false; error: string };

const DAMAGED = 'Część ze zdjęciami jest uszkodzona.';

/** The photos of a backup file; `undefined` when the file carries none at all (older or partial backups). */
export function parsePhotos(text: string): PhotosResult {
  try {
    const list: unknown = JSON.parse(text)?.photos;
    if (list === undefined) return { ok: true, photos: undefined };
    if (!Array.isArray(list)) return { ok: false, error: DAMAGED };
    const photos = list.map((p): Photo => {
      const ok =
        typeof p?.id === 'string' &&
        p.id &&
        typeof p.date === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(p.date) &&
        !Number.isNaN(Date.parse(p.date)) &&
        typeof p.data === 'string';
      if (!ok) throw new Error(DAMAGED);
      const binary = atob(p.data);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      return {
        id: p.id,
        date: p.date,
        image: new Blob([bytes], { type: typeof p.type === 'string' && p.type.startsWith('image/') ? p.type : 'image/jpeg' }),
      };
    });
    return { ok: true, photos };
  } catch {
    return { ok: false, error: DAMAGED };
  }
}
