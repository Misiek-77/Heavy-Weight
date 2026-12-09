import type { Worker } from 'tesseract.js';
import { rowsFromWords } from '../domain/labelLayout';

/**
 * Text recognition of a photographed food label, on the phone (Tesseract, Polish model). Nothing leaves the
 * device: the engine comes with the app and the Polish model is downloaded once from a public CDN (only the
 * file, no photo); both are kept for offline use, the engine by the service worker and the model by Tesseract.
 */

export type OcrStage = 'preparing' | 'loading' | 'reading';
export interface OcrProgress {
  stage: OcrStage;
  /** 0 to 1 within the stage, when known. */
  share?: number;
  /** Which reading of the photo, from 1: a hard photo is read a second time another way. */
  pass?: number;
}

/**
 * Longest side the photo is brought to. Tesseract reads best when lines of text are about 30 px high; a
 * nutrition table photographed with its package is small in the frame, so phone photos are reduced only this
 * far and smaller ones (screenshots, shared images) are enlarged to it. Tested on a real label: 2× enlargement
 * turned "1,5g" from "159" into "1,5g".
 */
const TARGET_SIDE = 2600;
/** Never enlarge more than this: past it the letters only get blurrier. */
const MAX_ENLARGE = 2.5;

/**
 * The photo made easier to read: scaled, grey, and with its levels stretched so faint print on a coloured
 * background stands out. Returns a canvas Tesseract can read directly.
 */
export async function preparePhoto(file: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(MAX_ENLARGE, TARGET_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = image.data;
  // Grey by luminance, and a histogram for the levels.
  const histogram = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) {
    const g = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    d[i] = g;
    histogram[g]++;
  }
  // Stretch between the 2nd and 98th percentile, so the darkest print goes black and the paper white.
  const total = d.length / 4;
  let low = 0;
  let high = 255;
  let below = histogram[0];
  while (low < 255 && below < total * 0.02) below += histogram[++low];
  let above = histogram[255];
  while (high > 0 && above < total * 0.02) above += histogram[--high];
  const span = Math.max(1, high - low);
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.max(0, Math.min(255, Math.round(((d[i] - low) * 255) / span)));
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

let worker: Promise<Worker> | null = null;
/**
 * How long the engine stays loaded after a reading. It holds well over 100 MB; kept for the whole visit it can get
 * the app closed by iOS in the background. Two minutes covers photographing a few labels in a row, after which
 * the engine loads again in a couple of seconds from the offline cache.
 */
export const OCR_IDLE_MS = 2 * 60_000;
let idle: ReturnType<typeof setTimeout> | undefined;

/** Lets go of the engine once no label has been read for a while. */
function releaseLater() {
  clearTimeout(idle);
  idle = setTimeout(() => {
    const loaded = worker;
    worker = null;
    void loaded?.then((w) => w.terminate()).catch(() => undefined);
  }, OCR_IDLE_MS);
}
let report: ((p: OcrProgress) => void) | null = null;
let passNumber = 1;

/** One engine for the whole visit: loading it is the slow part, reading another label then takes seconds. */
function engine(): Promise<Worker> {
  worker ??= import('tesseract.js')
    .then(({ createWorker }) =>
      createWorker('pol', 1, {
        // The engine is served by the app itself (see vite.config.ts), not loaded from a CDN. Absolute addresses:
        // the worker reads the core from inside its own script, where a relative path would point elsewhere.
        workerPath: new URL(`${import.meta.env.BASE_URL}${GYMLAB_OCR_DIR}/worker.min.js`, location.href).href,
        corePath: new URL(`${import.meta.env.BASE_URL}${GYMLAB_OCR_DIR}`, location.href).href,
        logger: (m: { status: string; progress: number }) => {
          if (m.status === 'recognizing text') report?.({ stage: 'reading', share: m.progress, pass: passNumber });
          else report?.({ stage: 'loading', share: m.progress });
        },
      }),
    )
    .catch((error) => {
      // A failed download (no internet the first time) is retried on the next photo.
      worker = null;
      throw error;
    });
  return worker;
}

/** One reading of the photo: Tesseract's own text, and the same words put back into the rows of the table. */
export interface OcrPass {
  text: string;
  rows: string;
}

/**
 * The passes over the photo, from the cheapest. Tesseract's automatic layout (mode 3) on the photo at full size
 * reads most labels. A close-up of a table, with letters far taller than Tesseract expects and ruled lines
 * between the rows, comes out empty that way: the second pass reads the photo smaller and looks for scattered
 * words (mode 11), which finds them. Measured on real photos: the second pass took the share of correctly read
 * values from 60 to 79 per cent.
 */
const PASSES: { side: number; mode: string }[] = [
  { side: TARGET_SIDE, mode: '3' },
  { side: 1600, mode: '11' },
];

/** The canvas brought to a longest side, for a pass. */
function scaled(canvas: HTMLCanvasElement, side: number): HTMLCanvasElement {
  const f = side / Math.max(canvas.width, canvas.height);
  if (f >= 1) return canvas;
  const out = document.createElement('canvas');
  out.width = Math.round(canvas.width * f);
  out.height = Math.round(canvas.height * f);
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, out.width, out.height);
  return out;
}

/**
 * The text on a photographed label, read in as many passes as it takes: after each one `enough` decides whether
 * what was read so far can be trusted. Throws when the engine cannot be loaded (first use without internet).
 */
export async function recognizeLabel(
  file: Blob,
  onProgress: (p: OcrProgress) => void,
  enough: (passes: OcrPass[]) => boolean,
): Promise<OcrPass[]> {
  report = onProgress;
  // A reading is starting: the engine must not be let go in the middle of it.
  clearTimeout(idle);
  try {
    onProgress({ stage: 'preparing' });
    const canvas = await preparePhoto(file);
    onProgress({ stage: 'loading' });
    const w = await engine();
    const passes: OcrPass[] = [];
    for (const [n, pass] of PASSES.entries()) {
      onProgress({ stage: 'reading', share: 0, pass: n + 1 });
      passNumber = n + 1;
      await w.setParameters({ tessedit_pageseg_mode: pass.mode as never });
      const { data } = await w.recognize(scaled(canvas, pass.side), {}, { text: true, blocks: true });
      // Every word with its box, from the block → paragraph → line → word tree.
      const words = (data.blocks ?? []).flatMap((b) =>
        b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words.map((x) => ({ text: x.text, ...x.bbox })))),
      );
      passes.push({ text: data.text, rows: rowsFromWords(words) });
      if (enough(passes)) break;
    }
    return passes;
  } finally {
    report = null;
    passNumber = 1;
    releaseLater();
  }
}
