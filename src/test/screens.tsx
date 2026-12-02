/**
 * Renders the whole app the way main.tsx does, on a fresh in-memory IndexedDB, for tests that click through
 * screens. Test files using it start with `// @vitest-environment jsdom`.
 */
import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { IDBFactory } from 'fake-indexeddb';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { App } from '../App';
import { createIdbRepository } from '../data/idbRepository';
import { createNutritionRepository } from '../nutrition/data/repository';
import { NutritionProvider } from '../nutrition/state/NutritionProvider';
import { IntervalTimerProvider } from '../state/intervalTimer';
import { RestTimerProvider } from '../state/restTimer';
import { StoreProvider } from '../state/store';

// The service worker registration is not part of what these tests look at.
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({ needRefresh: [false, () => {}], offlineReady: [false, () => {}], updateServiceWorker: async () => {} }),
}));

beforeEach(() => {
  // Every test starts with an empty phone.
  globalThis.indexedDB = new IDBFactory();
  localStorage.clear();
  // jsdom has no <dialog> behaviour; the sheets only need open/close to toggle the attribute.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
  window.scrollTo = () => {};
  // jsdom plays no media and makes no object URLs; the interval timer's sound only needs them to exist.
  HTMLMediaElement.prototype.play = function () {
    return Promise.resolve();
  };
  HTMLMediaElement.prototype.pause = function () {};
  URL.createObjectURL ??= () => 'blob:test';
  URL.revokeObjectURL ??= () => {};
  // jsdom has no media queries; the theme follows a light system setting here.
  window.matchMedia ??= (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
});

afterEach(() => cleanup());

/** The app opened at `hash` (for example "/dieta"). */
export function renderApp(hash = '/') {
  window.location.hash = hash;
  return render(
    <StoreProvider repository={createIdbRepository()}>
      <NutritionProvider repository={createNutritionRepository()}>
        <RestTimerProvider>
          <IntervalTimerProvider>
            <App />
          </IntervalTimerProvider>
        </RestTimerProvider>
      </NutritionProvider>
    </StoreProvider>,
  );
}
