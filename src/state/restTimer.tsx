import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { TRACK_RATE } from '../domain/intervalSound';
import { readRest, restTrack, type SavedRest } from '../domain/restSaved';
import { loadSound } from './sounds';

/** Where the running rest is remembered, so closing or updating the app does not lose it. */
const STORAGE_KEY = 'rest-timer';

function loadRest(): SavedRest | null {
  try {
    return readRest(localStorage.getItem(STORAGE_KEY), Date.now());
  } catch {
    return null;
  }
}

/** What starts and changes a rest. Stable for the life of the app, so using it never causes a redraw. */
export interface RestControls {
  /** Starts a rest; with `sound` a short signal plays when it runs out. Call it inside a tap. */
  start(seconds: number, sound?: boolean): void;
  /** Lengthens or shortens the running rest. Call it inside a tap: the recording is made again. */
  add(deltaSeconds: number): void;
  stop(): void;
  /** Turns the signal of the running rest back on (after the app was reopened). Call it inside a tap. */
  unmute(): void;
  /**
   * Loads the end-of-rest sound, so it is ready by the time a rest starts. Called by the workout screen: the
   * sound is not fetched and decoded on every start of the app, only where rests happen.
   */
  prepare(): void;
}

export interface RestTimer extends RestControls {
  /** Whole seconds left, or null when no rest is running. */
  remaining: number | null;
  /** Length of the current rest in seconds, including any added time. */
  total: number;
  /** The rest should end with a sound, but its recording is not playing (the app was reopened, or the phone stopped it). */
  silent: boolean;
}

// Three contexts, so a component redraws only as often as the part it reads changes: the countdown every
// second, whether a rest is running only when one starts or ends, the controls never.
const ControlsContext = createContext<RestControls | null>(null);
const RestingContext = createContext(false);
const CountdownContext = createContext<{ remaining: number | null; total: number; silent: boolean }>({
  remaining: null,
  total: 0,
  silent: false,
});

export function useRestControls(): RestControls {
  const controls = useContext(ControlsContext);
  if (!controls) throw new Error('useRestControls must be used inside <RestTimerProvider>');
  return controls;
}

/** Whether a rest is running. */
export const useResting = () => useContext(RestingContext);

/** The countdown and the controls. Redraws every second while a rest runs, so keep it to small components. */
export function useRestTimer(): RestTimer {
  return { ...useRestControls(), ...useContext(CountdownContext) };
}

/**
 * The rest between sets for the whole app. Its end signal is a recording of the whole rest (silence, then the
 * sound) played by an audio element from the tap that starts it: a phone keeps playing that with the screen locked
 * and in silent mode, where page timers and generated sound stop. It pauses music playing in another app.
 */
export function RestTimerProvider({ children }: { children: ReactNode }) {
  // Based on an end timestamp, so the countdown stays right when the tab sleeps in the background.
  const [rest, setRest] = useState<SavedRest | null>(loadRest);
  /** The rest as last drawn, for the controls: they are made once and must not hold an old one. */
  const current = useRef(rest);
  useLayoutEffect(() => {
    current.current = rest;
  }, [rest]);
  const [now, setNow] = useState(() => Date.now());
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const trackUrl = useRef<string | null>(null);
  /** Which play() call is the latest, so the answer to an older one does not overwrite it. */
  const attempt = useRef(0);
  /** The end-of-rest sound at the track's rate; until it is decoded (or if it cannot be) the track beeps. */
  const chime = useRef<Float32Array | undefined>(undefined);

  const prepare = useCallback(() => {
    if (chime.current || typeof OfflineAudioContext === 'undefined') return;
    // loadSound keeps one load per sound, so calling this again while it decodes costs nothing.
    loadSound('rest-end', TRACK_RATE).then(
      (samples) => {
        chime.current = samples;
      },
      () => undefined,
    );
  }, []);
  // A rest brought back after a reload may need its sound again (unmute).
  const restored = rest !== null;
  useEffect(() => {
    if (restored) prepare();
  }, [restored, prepare]);

  /** Plays a recording that ends with the signal `seconds` from now. Must run inside a tap, or the phone refuses. */
  const play = useCallback((seconds: number) => {
    const mine = ++attempt.current;
    try {
      const track = restTrack(seconds, TRACK_RATE, chime.current);
      if (!track) throw new Error('rest too long to record');
      const url = URL.createObjectURL(new Blob([track as BlobPart], { type: 'audio/wav' }));
      if (!audio.current) {
        const created = new Audio();
        // The phone can stop the sound by itself (a call, another app's audio): the rest bar then offers it again.
        created.addEventListener('pause', () => setPlaying(false));
        created.addEventListener('playing', () => setPlaying(true));
        audio.current = created;
      }
      const el = audio.current;
      el.src = url;
      if (trackUrl.current) URL.revokeObjectURL(trackUrl.current);
      trackUrl.current = url;
      setPlaying(true);
      el.play().then(
        () => mine === attempt.current && setPlaying(true),
        () => mine === attempt.current && setPlaying(false),
      );
    } catch {
      setPlaying(false);
    }
  }, []);

  const silence = useCallback(() => {
    attempt.current++;
    audio.current?.pause();
    setPlaying(false);
  }, []);

  useEffect(() => {
    if (!rest) return;
    const tick = () => {
      const t = Date.now();
      if (t >= rest.endsAt) {
        // The recording goes on to play its closing sound; it ends by itself.
        setRest(null);
        navigator.vibrate?.([200, 100, 200]);
      } else {
        // Only when the shown second changes, so the countdown redraws once a second rather than on every tick.
        setNow((prev) => (Math.ceil((rest.endsAt - prev) / 1000) === Math.ceil((rest.endsAt - t) / 1000) ? prev : t));
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [rest]);

  useEffect(() => {
    try {
      if (rest) localStorage.setItem(STORAGE_KEY, JSON.stringify(rest));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage blocked: the rest still runs, it is only not remembered.
    }
  }, [rest]);

  // Leaving the app for good: let go of the recording.
  useEffect(
    () => () => {
      audio.current?.pause();
      if (trackUrl.current) URL.revokeObjectURL(trackUrl.current);
    },
    [],
  );

  const start = useCallback(
    (seconds: number, sound = false) => {
      const t = Date.now();
      setNow(t);
      setRest({ endsAt: t + seconds * 1000, total: seconds, sound });
      if (sound) play(seconds);
      else silence();
    },
    [play, silence],
  );
  const add = useCallback(
    (delta: number) => {
      const r = current.current;
      if (!r) return;
      const next = { ...r, endsAt: r.endsAt + delta * 1000, total: Math.max(1, r.total + delta) };
      setRest(next);
      if (!next.sound) return;
      const left = (next.endsAt - Date.now()) / 1000;
      // Shortened past its end: the rest ends now, with its signal.
      if (left > 0) play(left);
      else play(0);
    },
    [play],
  );
  const stop = useCallback(() => {
    setRest(null);
    silence();
  }, [silence]);
  const unmute = useCallback(() => {
    const r = current.current;
    if (r?.sound) play((r.endsAt - Date.now()) / 1000);
  }, [play]);

  const controls = useMemo<RestControls>(() => ({ start, add, stop, unmute, prepare }), [start, add, stop, unmute, prepare]);
  const remaining = rest ? Math.max(0, Math.ceil((rest.endsAt - now) / 1000)) : null;
  const total = rest?.total ?? 0;
  const silent = rest !== null && rest.sound && !playing;
  const countdown = useMemo(() => ({ remaining, total, silent }), [remaining, total, silent]);

  return (
    <ControlsContext.Provider value={controls}>
      <RestingContext.Provider value={rest !== null}>
        <CountdownContext.Provider value={countdown}>{children}</CountdownContext.Provider>
      </RestingContext.Provider>
    </ControlsContext.Provider>
  );
}
