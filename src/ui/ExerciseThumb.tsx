import { CUTOUT, ILLUSTRATED } from './illustrated';

/**
 * Illustration shown with an exercise name: a small tile, or across the card (`hero`). Decorative: the name beside it already says what it is.
 * Exercises without an illustration (custom ones) get an empty tile so rows stay aligned.
 */
export function ExerciseThumb({ exerciseId, large, hero }: { exerciseId: string; large?: boolean; hero?: boolean }) {
  const key = exerciseId.startsWith('seed-') ? exerciseId.slice('seed-'.length) : '';
  const className = hero ? 'exercise-hero' : large ? 'thumb thumb-large' : 'thumb';
  if (!ILLUSTRATED.has(key)) return <span className={className} aria-hidden="true" />;
  const cutout = CUTOUT.has(key);
  return (
    <img
      className={cutout ? `${className} cutout` : className}
      src={`${import.meta.env.BASE_URL}exercises/${hero ? '' : 'thumbs/'}${key}.${cutout ? 'png' : 'jpg'}`}
      width={hero ? 960 : 320}
      height={hero ? (cutout ? 480 : 717) : 239}
      loading="lazy"
      decoding="async"
      alt=""
    />
  );
}
