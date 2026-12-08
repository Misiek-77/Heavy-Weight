/**
 * Vite plugin: the label reader's engine (Tesseract's worker script and WebAssembly cores) served by the app
 * itself, from the installed packages, instead of being loaded from a CDN. In development it is served from
 * node_modules; in a build it is copied to dist/<OCR_DIR>. Used by vite.config.ts.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const tesseractDir = dirname(require.resolve('tesseract.js/package.json'));
const coreDir = dirname(require.resolve('tesseract.js-core/package.json'));

/** Where the engine is served from, named by its version so a new one is never mixed with a cached old one. */
export const OCR_DIR = `ocr-${require('tesseract.js/package.json').version}`;

/**
 * The worker script and the three LSTM-only cores (Tesseract picks one by what the phone's WebAssembly supports).
 * Each core is about 4 MB, so they are cached when first used, not precached.
 */
const FILES = {
  'worker.min.js': join(tesseractDir, 'dist', 'worker.min.js'),
  ...Object.fromEntries(
    ['tesseract-core-relaxedsimd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-lstm.wasm.js'].map((name) => [
      name,
      join(coreDir, name),
    ]),
  ),
};

/** @returns {import('vite').Plugin} */
export function ocrEngine() {
  return {
    name: 'gymlab-ocr-engine',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = new RegExp(`/${OCR_DIR}/([^/?]+)`).exec(req.url ?? '')?.[1];
        const file = name && FILES[name];
        if (!file) return next();
        res.setHeader('Content-Type', 'text/javascript');
        res.end(readFileSync(file));
      });
    },
    generateBundle() {
      for (const [name, file] of Object.entries(FILES))
        this.emitFile({ type: 'asset', fileName: `${OCR_DIR}/${name}`, source: readFileSync(file) });
    },
  };
}
