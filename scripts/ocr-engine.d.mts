import type { Plugin } from 'vite';

/** The folder the label reader's engine is served from, named by its version. */
export declare const OCR_DIR: string;
/** Serves the label reader's engine from the app itself; see ocr-engine.mjs. */
export declare function ocrEngine(): Plugin;
