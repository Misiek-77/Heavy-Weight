// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveFile } from './saveFile';

const blob = new Blob(['{}'], { type: 'application/json' });
let downloads: string[] = [];

/** A phone whose share sheet takes files and answers `share` as given. */
function phone(share: () => Promise<void>) {
  vi.stubGlobal('navigator', { ...navigator, canShare: () => true, share: vi.fn(share) });
}

beforeEach(() => {
  downloads = [];
  URL.createObjectURL = () => 'blob:file';
  URL.revokeObjectURL = () => undefined;
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    downloads.push(this.download);
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('saveFile', () => {
  it('opens the share sheet where it takes files', async () => {
    phone(() => Promise.resolve());
    expect(await saveFile(blob, 'kopia.json', 'Kopia')).toBe('shared');
    expect(downloads).toEqual([]);
  });

  it('closing the sheet is not a failure and downloads nothing', async () => {
    phone(() => Promise.reject(new DOMException('closed', 'AbortError')));
    expect(await saveFile(blob, 'kopia.json', 'Kopia')).toBe('cancelled');
    expect(downloads).toEqual([]);
  });

  it('a sheet refused for coming too long after the tap is reported, when the caller can ask for another tap', async () => {
    phone(() => Promise.reject(new DOMException('no tap', 'NotAllowedError')));
    expect(await saveFile(blob, 'kopia.json', 'Kopia', { retryOnTap: true })).toBe('blocked');
    expect(downloads).toEqual([]);
  });

  it('otherwise a refused sheet falls back to a download', async () => {
    phone(() => Promise.reject(new DOMException('no tap', 'NotAllowedError')));
    expect(await saveFile(blob, 'kopia.json', 'Kopia')).toBe('downloaded');
    expect(downloads).toEqual(['kopia.json']);
  });

  it('downloads where there is no share sheet for files', async () => {
    vi.stubGlobal('navigator', { ...navigator, canShare: undefined });
    expect(await saveFile(blob, 'kopia.json', 'Kopia')).toBe('downloaded');
    expect(downloads).toEqual(['kopia.json']);
  });
});
