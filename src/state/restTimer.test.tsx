// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RestBar } from '../ui/Chrome';
import { RestTimerProvider, useRestControls, type RestControls } from './restTimer';
import { loadSound } from './sounds';

// The recorded sound is not decoded in jsdom; what matters is when it is asked for.
vi.mock('./sounds', () => ({ loadSound: vi.fn(() => Promise.resolve(new Float32Array(10))) }));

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
  vi.mocked(loadSound).mockClear();
  // Decoding needs an offline audio context; jsdom has none, so one is pretended for the sound to be asked for.
  vi.stubGlobal('OfflineAudioContext', function OfflineAudioContext() {});
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('the rest timer', () => {
  it('does not load the end-of-rest sound on every start of the app, only when the workout screen asks', () => {
    renderTimer();
    expect(loadSound).not.toHaveBeenCalled();
    act(() => controls().prepare());
    expect(loadSound).toHaveBeenCalledWith('rest-end', expect.any(Number));
  });

  it('loads the sound for a rest brought back after a reload', () => {
    localStorage.setItem('rest-timer', JSON.stringify({ endsAt: Date.now() + 60_000, total: 90, sound: true }));
    renderTimer();
    expect(loadSound).toHaveBeenCalledTimes(1);
  });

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
