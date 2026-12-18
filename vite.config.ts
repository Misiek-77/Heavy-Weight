/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { OCR_DIR, ocrEngine } from './scripts/ocr-engine.mjs';

export default defineConfig({
  base: './',
  define: { GYMLAB_OCR_DIR: JSON.stringify(OCR_DIR) },
  plugins: [
    react(),
    ocrEngine(),
    VitePWA({
      // The app asks before switching to a new version (src/ui/UpdateBanner.tsx), which also registers the worker.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png'],
      // Illustrations are precached so the how-to works offline at the gym.
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,jpg,webp,svg,woff2,mp3,mp4}'],
        // The OCR engine (12 MB) is cached the first time a label is read (below), not on every install.
        globIgnores: ['ocr-*/**'],
        // The largest file (a muscle chart or animation strip) is well under this; the default 2 MB is fine
        // today, but a bigger image must fail the build rather than silently miss the offline cache.
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // Old precaches from earlier versions are removed, so updates do not pile up on the phone.
        cleanupOutdatedCaches: true,
        // The label reader's engine (worker script and WebAssembly core) is part of the app, in its versioned
        // folder; it is kept the first time a label is read, so reading works offline afterwards. The Polish model
        // itself comes from jsDelivr and is cached by Tesseract in IndexedDB. Open Food Facts data is never cached.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/ocr-'),
            handler: 'CacheFirst',
            options: { cacheName: 'tesseract-engine', expiration: { maxEntries: 4 }, cacheableResponse: { statuses: [200] } },
          },
        ],
      },
      manifest: {
        name: 'GymLab',
        short_name: 'GymLab',
        description: 'Dziennik treningu siłowego i diety',
        lang: 'pl',
        display: 'standalone',
        id: './',
        start_url: '.',
        scope: '.',
        orientation: 'portrait',
        categories: ['health', 'fitness', 'sports', 'food'],
        background_color: '#0f1613',
        theme_color: '#0f1613',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { environment: 'node' },
});
