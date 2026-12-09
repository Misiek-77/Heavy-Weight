// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createWorker } from 'tesseract.js';

const terminate = vi.fn(() => Promise.resolve());
vi.mock('tesseract.js', () => ({
  createWorker: vi.fn(() =>
    Promise.resolve({
      setParameters: () => Promise.resolve(),
      recognize: () => Promise.resolve({ data: { text: 'Białko 9,5 g', blocks: [] } }),
      terminate,
    }),
  ),
}));

const photo = new Blob(['x'], { type: 'image/png' });
/** The module is loaded afresh for each test, so no engine is left over from the one before. */
let ocr: typeof import('./labelOcr');
const read = () =>
  ocr.recognizeLabel(
    photo,
    () => {},
    () => true,
  );

beforeEach(async () => {
  vi.resetModules();
  ocr = await import('./labelOcr');
  vi.useFakeTimers();
  vi.mocked(createWorker).mockClear();
  terminate.mockClear();
  // jsdom draws nothing; the photo preparation only needs a canvas that answers.
  vi.stubGlobal('createImageBitmap', () => Promise.resolve({ width: 100, height: 50, close() {} }));
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage() {},
    getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData() {},
  } as unknown as CanvasRenderingContext2D);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the label reader engine', () => {
  it('stays loaded for labels read one after another', async () => {
    await read();
    await vi.advanceTimersByTimeAsync(ocr.OCR_IDLE_MS / 2);
    await read();
    expect(createWorker).toHaveBeenCalledTimes(1);
    expect(terminate).not.toHaveBeenCalled();
  });

  it('is let go after a while without reading, and loaded again for the next label', async () => {
    await read();
    await vi.advanceTimersByTimeAsync(ocr.OCR_IDLE_MS);
    expect(terminate).toHaveBeenCalledTimes(1);
    await read();
    expect(createWorker).toHaveBeenCalledTimes(2);
  });
});
