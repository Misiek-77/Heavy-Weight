// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createIdbRepository } from '../data/idbRepository';
import type { Workout } from '../domain/types';
import { StoreProvider, useStore } from './store';
import type { Store } from './storeContext';

/** What one tab shows: its workout in progress, by name. */
const tabs: Record<string, Store> = {};
function Tab({ id }: { id: string }) {
  const store = useStore();
  useEffect(() => {
    tabs[id] = store;
  }, [id, store]);
  return <p data-testid={id}>{store.activeWorkout?.name ?? '—'}</p>;
}
const openTab = (id: string) => (
  <StoreProvider repository={createIdbRepository()}>
    <Tab id={id} />
  </StoreProvider>
);

const workout = (name: string, updatedAt: string): Workout => ({
  id: 'w1',
  name,
  startedAt: '2026-12-09T10:00:00.000Z',
  entries: [],
  updatedAt,
});

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});
afterEach(() => cleanup());

describe('two tabs of the app', () => {
  it('a change saved in one tab shows in the other, so the other does not save its old copy over it', async () => {
    render(
      <>
        {openTab('a')}
        {openTab('b')}
      </>,
    );
    await screen.findByTestId('a');
    await screen.findByTestId('b');
    act(() => tabs.a.saveWorkout(workout('Push', '2026-12-09T10:00:00.000Z')));
    await waitFor(() => expect(screen.getByTestId('b')).toHaveTextContent('Push'));

    act(() => tabs.b.saveWorkout(workout('Push i nogi', '2026-12-09T10:05:00.000Z')));
    await waitFor(() => expect(screen.getByTestId('a')).toHaveTextContent('Push i nogi'));
  });
});
