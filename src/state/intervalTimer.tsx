import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { phaseAt, totalSeconds, type IntervalPlan, type Phase } from '../domain/intervals';
import { readInterval, signalTrack, TRACK_RATE, type SavedInterval, type SignalClips } from '../domain/intervalSound';
import { loadSignalClips } from './sounds';
import { useWakeLock } from '../ui/useWakeLock';

/** Where the running workout is remembered, so leaving the screen or reopening the app does not lose it. */
const STORAGE_KEY = 'interval-run';

function loadRun(): SavedInterval | null {
  try {
    return readInterval(localStorage.getItem(STORAGE_KEY), Date.now());
  } catch {
    return null;
  }
}

export interface IntervalTimer {
  /** The workout in progress (running or paused), or null. */
  run: SavedInterval | null;
  /** Seconds since its start, not counting pauses. */
  elapsed: number;
  phase: Phase;
  running: boolean;
  /** Running but silent: after the app was reopened the sound needs a tap to start again. */
  silent: boolean;
  start(plan: IntervalPlan): void;
  /**
   * Loads the signal sounds, so they are ready by the time a workout starts. Called by the timer screen: the
   * sounds are not fetched and decoded on every start of the app, only where they are used.
   */
  prepare(): void;
  pause(): void;
  resume(): void;
  stop(): void;
}

const Context = createContext<IntervalTimer | null>(null);

export function useIntervalTimer(): IntervalTimer {
  const timer = useContext(Context);
  if (!timer) throw new Error('useIntervalTimer must be used inside <IntervalTimerProvider>');
  return timer;
}

/**
 * The interval workout for the whole app, so it keeps going on other screens. The signals are one recording of
 * the whole workout (see signalTrack) played by an audio element: the phone keeps it playing with the screen
 * locked, where timers in the page stop.
 */
export function IntervalTimerProvider({ children }: { children: ReactNode }) {
  const [run, setRun] = useState<SavedInterval | null>(loadRun);
  const [now, setNow] = useState(() => Date.now());
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const trackUrl = useRef<string | null>(null);
  const trackFor = useRef<string>('');
  /** The recorded signal sounds once decoded; until then (or if they cannot be) the track beeps. */
  const clips = useRef<SignalClips | null>(null);

  const loading = useRef(false);
  const prepare = useCallback(() => {
    if (clips.current || loading.current) return;
    loading.current = true;
    void loadSignalClips(TRACK_RATE).then((c) => {
      clips.current = c;
      // Null (offline before the files were cached): tried again the next time.
      loading.current = false;
    });
  }, []);
  // A workout brought back after a reload may need its sound again.
  const restored = run !== null;
  useEffect(() => {
    if (restored) prepare();
  }, [restored, prepare]);

  const running = run !== null && run.pausedAt === null;
  const elapsed = run ? Math.max(0, ((run.pausedAt ?? now) - run.startedAt) / 1000) : 0;
  const phase = phaseAt(run?.plan ?? { workSeconds: 1, restSeconds: 0, rounds: 1 }, elapsed);

  useWakeLock(running);

  useEffect(() => {
    try {
      if (run) localStorage.setItem(STORAGE_KEY, JSON.stringify(run));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage blocked: the workout still runs, it is only not remembered.
    }
  }, [run]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [running]);

  // At the end the clock stops on "Koniec" until the person closes it.
  useEffect(() => {
    if (run && running && elapsed >= totalSeconds(run.plan)) {
      // The clock reaching the end is what changes here; it is only seen when a tick redraws.
      // eslint-disable-next-line react/set-state-in-effect
      setRun({ ...run, pausedAt: run.startedAt + totalSeconds(run.plan) * 1000 });
      navigator.vibrate?.([300, 120, 300, 120, 300]);
    }
  }, [run, running, elapsed]);

  // A buzz when work or rest starts, for phones that vibrate (the sound itself is in the recording).
  const lastPhase = useRef('');
  useEffect(() => {
    if (!running) return;
    const key = `${phase.kind}-${phase.round}`;
    if (key === lastPhase.current) return;
    const first = lastPhase.current === '';
    lastPhase.current = key;
    if (!first && (phase.kind === 'work' || phase.kind === 'rest')) navigator.vibrate?.(phase.kind === 'work' ? [250, 100, 250] : 250);
  }, [running, phase.kind, phase.round]);

  /** Plays the recording from `seconds` in. Must be called inside a tap the first time, or the phone refuses. */
  const play = useCallback((plan: IntervalPlan, seconds: number) => {
    try {
      const key = JSON.stringify(plan) + (clips.current ? ':sounds' : ':beeps');
      if (trackFor.current !== key) {
        if (trackUrl.current) URL.revokeObjectURL(trackUrl.current);
        const track = signalTrack(plan, TRACK_RATE, clips.current ?? {});
        trackUrl.current = URL.createObjectURL(new Blob([track as BlobPart], { type: 'audio/wav' }));
        trackFor.current = key;
      }
      if (!audio.current) {
        const created = new Audio();
        // The phone can stop the sound by itself (a call, another app's audio): the screen then offers to turn it on.
        created.addEventListener('pause', () => setPlaying(false));
        created.addEventListener('playing', () => setPlaying(true));
        audio.current = created;
      }
      const el = audio.current;
      const asked = Date.now();
      if (el.src !== trackUrl.current) {
        el.src = trackUrl.current!;
        // Safari may ignore a position set before the new file is read and start from 0, which would put every
        // signal off by the time already done; so the position is set again once it is read.
        el.addEventListener('loadedmetadata', () => (el.currentTime = seconds + (Date.now() - asked) / 1000), { once: true });
      }
      el.currentTime = seconds;
      el.play().then(
        () => setPlaying(true),
        () => setPlaying(false),
      );
      if ('mediaSession' in navigator)
        navigator.mediaSession.metadata = new MediaMetadata({ title: 'Minutnik interwałowy', artist: 'GymLab' });
    } catch {
      setPlaying(false);
    }
  }, []);

  const silence = useCallback(() => {
    audio.current?.pause();
    setPlaying(false);
  }, []);

  // Coming back to the app: put the recording back in step with the clock if the phone let them drift apart.
  useEffect(() => {
    if (!running || !playing) return;
    const resync = () => {
      const el = audio.current;
      if (document.visibilityState !== 'visible' || !el || !run) return;
      const want = (Date.now() - run.startedAt) / 1000;
      if (Math.abs(el.currentTime - want) > 0.5) el.currentTime = want;
    };
    document.addEventListener('visibilitychange', resync);
    return () => document.removeEventListener('visibilitychange', resync);
  }, [running, playing, run]);

  // Leaving the app for good: let go of the recording.
  useEffect(
    () => () => {
      audio.current?.pause();
      if (trackUrl.current) URL.revokeObjectURL(trackUrl.current);
    },
    [],
  );

  const start = useCallback(
    (plan: IntervalPlan) => {
      const t = Date.now();
      lastPhase.current = '';
      setNow(t);
      setRun({ plan, startedAt: t, pausedAt: null });
      play(plan, 0);
    },
    [play],
  );

  const pause = useCallback(() => {
    setRun((r) => (r && r.pausedAt === null ? { ...r, pausedAt: Date.now() } : r));
    silence();
  }, [silence]);

  const resume = useCallback(() => {
    // A finished workout is not started again (play on the lock screen after the end).
    if (!run || (run.pausedAt !== null && run.pausedAt - run.startedAt >= totalSeconds(run.plan) * 1000)) return;
    const t = Date.now();
    const startedAt = run.pausedAt === null ? run.startedAt : run.startedAt + (t - run.pausedAt);
    setNow(t);
    setRun({ ...run, startedAt, pausedAt: null });
    play(run.plan, (t - startedAt) / 1000);
  }, [run, play]);

  const stop = useCallback(() => {
    setRun(null);
    silence();
  }, [silence]);

  // Play and pause on the lock screen (or headphones) pause the workout itself, so the clock and the sound stay
  // together; otherwise the sound would stop while the clock ran on.
  useEffect(() => {
    if (!run || !('mediaSession' in navigator)) return;
    const session = navigator.mediaSession;
    const handle = (action: MediaSessionAction, handler: (() => void) | null) => {
      try {
        session.setActionHandler(action, handler);
      } catch {
        // An action this browser does not know.
      }
    };
    handle('pause', pause);
    handle('play', resume);
    return () => {
      handle('pause', null);
      handle('play', null);
    };
  }, [run, pause, resume]);

  const value = useMemo<IntervalTimer>(
    () => ({ run, elapsed, phase, running, silent: running && !playing, start, prepare, pause, resume, stop }),
    [run, elapsed, phase, running, playing, start, prepare, pause, resume, stop],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
