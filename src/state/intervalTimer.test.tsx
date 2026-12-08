// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IntervalPlan } from '../domain/intervals';
import { IntervalTimerProvider, useIntervalTimer, type IntervalTimer } from './intervalTimer';
import { loadSignalClips } from './sounds';

// The recorded sounds are not decoded in jsdom; what matters is when they are asked for.
vi.mock('./sounds', () => ({ loadSignalClips: vi.fn(() => Promise.resolve(null)) }));

/** A stand-in for the audio element: remembers what it was asked to play and from where. */
class FakeAudio extends EventTarget {
  static all: FakeAudio[] = [];
  src = '';
  currentTime = 0;
  /** The position each play() started from. */
  played: number[] = [];
  paused = 0;
  constructor() {
    super();
    FakeAudio.all.push(this);
  }
  play() {
    this.played.push(this.currentTime);
    this.dispatchEvent(new Event('playing'));
    return Promise.resolve();
  }
  pause() {
    this.paused++;
    this.dispatchEvent(new Event('pause'));
  }
}

const PLAN: IntervalPlan = { workSeconds: 20, restSeconds: 10, rounds: 8 };
const held: { current: IntervalTimer | null } = { current: null };
const timer = () => held.current!;
function Grab() {
  const t = useIntervalTimer();
  useEffect(() => {
    held.current = t;
  }, [t]);
  return null;
}
const renderTimer = () =>
  render(
    <IntervalTimerProvider>
      <Grab />
    </IntervalTimerProvider>,
  );

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-08T10:00:00Z'));
  FakeAudio.all = [];
  vi.stubGlobal('Audio', FakeAudio);
  URL.createObjectURL = () => 'blob:track';
  URL.revokeObjectURL = () => undefined;
  localStorage.clear();
  vi.mocked(loadSignalClips).mockClear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('the interval timer', () => {
  it('does not load its sounds until a screen asks for them, and then only once', () => {
    renderTimer();
    expect(loadSignalClips).not.toHaveBeenCalled();
    act(() => timer().prepare());
    act(() => timer().prepare());
    expect(loadSignalClips).toHaveBeenCalledTimes(1);
  });

  it('plays the recording of the whole workout from the tap that starts it, and remembers the workout', () => {
    renderTimer();
    act(() => timer().start(PLAN));
    expect(FakeAudio.all[0].played).toEqual([0]);
    expect(timer().running).toBe(true);
    expect(JSON.parse(localStorage.getItem('interval-run')!).plan).toEqual(PLAN);
  });

  it('pausing stops the sound and the clock; resuming plays on from where it was', () => {
    renderTimer();
    act(() => timer().start(PLAN));
    vi.setSystemTime(Date.now() + 30_000);
    act(() => timer().pause());
    expect(FakeAudio.all[0].paused).toBe(1);
    expect(timer().running).toBe(false);
    // Time spent paused does not count.
    vi.setSystemTime(Date.now() + 60_000);
    act(() => timer().resume());
    expect(timer().elapsed).toBe(30);
    expect(FakeAudio.all[0].played).toEqual([0, 30]);
  });

  it('stopping ends the workout and forgets it', () => {
    renderTimer();
    act(() => timer().start(PLAN));
    act(() => timer().stop());
    expect(timer().run).toBeNull();
    expect(FakeAudio.all[0].paused).toBe(1);
    expect(localStorage.getItem('interval-run')).toBeNull();
  });

  it('after a reload the workout goes on silently until a tap, and its sounds are loaded again', () => {
    localStorage.setItem('interval-run', JSON.stringify({ plan: PLAN, startedAt: Date.now() - 45_000, pausedAt: null }));
    renderTimer();
    expect(timer().running).toBe(true);
    expect(timer().silent).toBe(true);
    expect(loadSignalClips).toHaveBeenCalledTimes(1);
    act(() => timer().resume());
    expect(FakeAudio.all[0].played).toEqual([45]);
    expect(timer().silent).toBe(false);
  });

  it('a finished workout is not started again by the play button on the lock screen', () => {
    localStorage.setItem('interval-run', JSON.stringify({ plan: PLAN, startedAt: Date.now() - 300_000, pausedAt: Date.now() - 60_000 }));
    renderTimer();
    act(() => timer().resume());
    expect(FakeAudio.all).toHaveLength(0);
    expect(timer().running).toBe(false);
  });
});
