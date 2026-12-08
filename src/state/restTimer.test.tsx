// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RestBar } from '../ui/Chrome';
import { RestTimerProvider, useRestControls, type RestControls } from './restTimer';

/** A stand-in for the audio element: remembers what it was asked to play. */
class FakeAudio extends EventTarget {
  static all: FakeAudio[] = [];
  src = '';
  played: string[] = [];
  paused = 0;
  /** What the next play() answers: the phone allowing or refusing it. */
  static allow = true;
  constructor() {
    super();
    FakeAudio.all.push(this);
  }
  play() {
    this.played.push(this.src);
    if (!FakeAudio.allow) return Promise.reject(new DOMException('not allowed', 'NotAllowedError'));
    this.dispatchEvent(new Event('playing'));
    return Promise.resolve();
  }
  pause() {
    this.paused++;
    this.dispatchEvent(new Event('pause'));
  }
}

let urls = 0;
/** The controls, as a screen would get them; read through `controls()` in the tests. */
const held: { current: RestControls | null } = { current: null };
const controls = () => held.current!;
function Grab() {
  const c = useRestControls();
  useEffect(() => {
    held.current = c;
  }, [c]);
  return null;
}
const renderTimer = () =>
  render(
    <RestTimerProvider>
      <Grab />
      <RestBar />
    </RestTimerProvider>,
  );
// RestBar reads the store only for other bars; it needs nothing else from it.
vi.mock('../state/store', () => ({ useStore: () => ({}) }));

beforeEach(() => {
  FakeAudio.all = [];
  FakeAudio.allow = true;
  vi.stubGlobal('Audio', FakeAudio);
  URL.createObjectURL = () => `blob:track-${++urls}`;
  URL.revokeObjectURL = () => undefined;
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('the rest timer', () => {
  it('plays the recording of the rest from the tap that starts it', () => {
    renderTimer();
    act(() => controls().start(90, true));
    expect(FakeAudio.all).toHaveLength(1);
    expect(FakeAudio.all[0].played).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /Włącz dźwięk/ })).toBeNull();
  });

  it('plays nothing for a rest without sound', () => {
    renderTimer();
    act(() => controls().start(90, false));
    expect(FakeAudio.all).toHaveLength(0);
  });

  it('records the rest again when time is added or taken off, and stops it when skipped', async () => {
    renderTimer();
    act(() => controls().start(90, true));
    await userEvent.click(screen.getByRole('button', { name: '+15 s' }));
    await userEvent.click(screen.getByRole('button', { name: '−15 s' }));
    const audio = FakeAudio.all[0];
    expect(audio.played).toHaveLength(3);
    expect(new Set(audio.played).size).toBe(3);
    await userEvent.click(screen.getByRole('button', { name: 'Pomiń' }));
    expect(audio.paused).toBe(1);
    expect(screen.queryByRole('timer')).toBeNull();
  });

  it('after a reload offers to turn the sound back on, and plays the rest of it', async () => {
    localStorage.setItem('rest-timer', JSON.stringify({ endsAt: Date.now() + 60_000, total: 90, sound: true }));
    renderTimer();
    // Nothing plays without a tap: the bar says so.
    const turnOn = screen.getByRole('button', { name: 'Włącz dźwięk końca przerwy' });
    await userEvent.click(turnOn);
    expect(FakeAudio.all[0].played).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /Włącz dźwięk/ })).toBeNull();
  });

  it('offers the sound again when the phone refuses to play it', async () => {
    FakeAudio.allow = false;
    renderTimer();
    await act(async () => controls().start(90, true));
    expect(screen.getByRole('button', { name: 'Włącz dźwięk końca przerwy' })).toBeTruthy();
  });
});
