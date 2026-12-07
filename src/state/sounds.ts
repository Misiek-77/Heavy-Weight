import type { SignalClips, SignalKind } from '../domain/intervalSound';

/** The app's sounds: soft mallet tones made with ElevenLabs, in public/sounds. */
export type SoundName = SignalKind | 'rest-end';

/**
 * How much of each recording to keep (the files end in a long quiet tail) and how loud its peak is, from 0 to 1.
 * Kept well below full scale so the cues stay calm; the countdown tick is the quietest.
 */
const SOUNDS: Record<SoundName, { seconds: number; level: number }> = {
  'rest-end': { seconds: 1.1, level: 0.55 },
  work: { seconds: 1.3, level: 0.55 },
  rest: { seconds: 0.85, level: 0.5 },
  tick: { seconds: 0.3, level: 0.3 },
  done: { seconds: 1.7, level: 0.55 },
};
/** Fade at the cut, so it does not click. */
const FADE = 0.08;

const cache = new Map<string, Promise<Float32Array>>();

/** Mono samples of one sound at `rate`, trimmed, faded out and brought to its level. */
export function loadSound(name: SoundName, rate: number): Promise<Float32Array> {
  const key = `${name}@${rate}`;
  let found = cache.get(key);
  if (!found) {
    found = decode(name, rate);
    // A failed load (offline before the files were cached) is tried again next time.
    found.catch(() => cache.delete(key));
    cache.set(key, found);
  }
  return found;
}

async function decode(name: SoundName, rate: number): Promise<Float32Array> {
  const { seconds, level } = SOUNDS[name];
  const file = await fetch(`${import.meta.env.BASE_URL}sounds/${name}.mp3`);
  if (!file.ok) throw new Error(`sound ${name}: HTTP ${file.status}`);
  // An offline context decodes straight to the wanted rate, without playing anything.
  const decoded = await new OfflineAudioContext(1, 1, rate).decodeAudioData(await file.arrayBuffer());
  const source = decoded.getChannelData(0);
  const out = new Float32Array(Math.min(source.length, Math.round(seconds * rate)));
  let peak = 0;
  for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(source[i]));
  const gain = peak > 0 ? level / peak : 0;
  const fade = Math.round(FADE * rate);
  for (let i = 0; i < out.length; i++) out[i] = source[i] * gain * Math.min(1, (out.length - i) / fade);
  return out;
}

/** All the interval timer's sounds at `rate`, or null when the browser cannot decode them. */
export async function loadSignalClips(rate: number): Promise<SignalClips | null> {
  if (typeof OfflineAudioContext === 'undefined') return null;
  try {
    const kinds: SignalKind[] = ['work', 'rest', 'tick', 'done'];
    const clips = await Promise.all(kinds.map((k) => loadSound(k, rate)));
    return Object.fromEntries(kinds.map((k, i) => [k, clips[i]]));
  } catch {
    return null;
  }
}

/** Plays a sound now on `audio`; false when it could not (not loaded yet), so the caller can beep instead. */
export function playSound(audio: AudioContext, samples: Float32Array | undefined): boolean {
  if (!samples) return false;
  try {
    void audio.resume();
    const buffer = audio.createBuffer(1, samples.length, audio.sampleRate);
    buffer.copyToChannel(samples as Float32Array<ArrayBuffer>, 0);
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(audio.destination);
    source.start();
    return true;
  } catch {
    return false;
  }
}
