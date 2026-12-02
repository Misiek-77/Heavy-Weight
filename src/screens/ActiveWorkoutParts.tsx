import { useEffect, useState } from 'react';
import { RIR_VALUES, SET_KINDS, type Workout, type WorkoutSet } from '../domain/types';
import { displayWeight, formatClock, formatEntrySet, fromUnit, minutesOf, secondsOf, weightUnit } from '../ui/format';
import { Icon } from '../ui/Icon';
import { NumberField } from '../ui/NumberField';
import { rirLabel, SET_KIND_INFO } from '../ui/setKinds';
import { Sheet } from '../ui/Sheet';

// Pieces of the workout in progress (ActiveWorkout.tsx), kept apart so that screen reads as one flow.

export /** Time since the workout started. Its own component, so the tick redraws one line and not the whole screen. */
function Clock({ startedAt }: { startedAt: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <p className="clock" role="timer" aria-label="Czas treningu">
      {formatClock((now - Date.parse(startedAt)) / 1000)}
    </p>
  );
}

/** One set: its kind, what was done last time, weight and repetitions (or time), and the done tick. */
export function SetRow({
  name,
  n,
  set,
  prev,
  label,
  timed,
  cardio,
  now,
  onKind,
  onChange,
  onDone,
}: {
  name: string;
  /** Position from 1, for field labels that must stay unique. */
  n: number;
  set: WorkoutSet;
  prev: WorkoutSet | undefined;
  /** What the set is shown as: working sets counted from 1. */
  label: string;
  timed: boolean;
  /** Cardio: time in minutes and no weight. */
  cardio: boolean;
  /** The set to do next. */
  now: boolean;
  onKind(): void;
  onChange(patch: Partial<WorkoutSet>): void;
  onDone(button: HTMLButtonElement): void;
}) {
  return (
    <div className={set.done ? 'set-row done' : now ? 'set-row now' : 'set-row'}>
      <button
        type="button"
        className={set.kind && set.kind !== 'normal' ? `set-index kind-${set.kind}` : 'set-index'}
        aria-label={`${name}, seria ${n}: rodzaj serii i zapas powtórzeń, teraz ${SET_KIND_INFO[set.kind ?? 'normal'].label.toLowerCase()}${set.rir !== undefined ? `, zapas ${rirLabel(set.rir)}` : ''}`}
        onClick={onKind}
      >
        {SET_KIND_INFO[set.kind ?? 'normal'].mark || label}
        {set.rir !== undefined && <small className="rir">@{rirLabel(set.rir)}</small>}
      </button>
      <span className="set-prev">{prev ? formatEntrySet(prev, timed) : '—'}</span>
      {cardio ? (
        <span />
      ) : (
        <NumberField
          label={`${name}, seria ${n}, ciężar w ${weightUnit()}`}
          value={displayWeight(set.weight)}
          onChange={(weight) => onChange({ weight: fromUnit(weight) })}
        />
      )}
      {cardio ? (
        <NumberField
          label={`${name}, seria ${n}, czas w minutach`}
          value={minutesOf(set.reps)}
          onChange={(minutes) => onChange({ reps: secondsOf(minutes) })}
        />
      ) : (
        <NumberField
          integer
          label={`${name}, seria ${n}, ${timed ? 'czas w sekundach' : 'powtórzenia'}`}
          value={set.reps}
          onChange={(reps) => onChange({ reps })}
        />
      )}
      <button
        type="button"
        className="check"
        aria-pressed={set.done}
        aria-label={`${name}, seria ${n}: zrobiona`}
        disabled={!set.done && set.reps === 0}
        onClick={(e) => onDone(e.currentTarget)}
      >
        <Icon name="check" />
      </button>
    </div>
  );
}

/** The sheet for one set: repetitions in reserve, the kind of set, and joining exercises into a superset. */
export function SetKindSheet({
  workout,
  target,
  name,
  onClose,
  onChange,
  onToggleLink,
}: {
  workout: Workout;
  target: { entryIndex: number; setIndex: number } | null;
  name(exerciseId: string): string;
  onClose(): void;
  onChange(patch: Partial<WorkoutSet>): void;
  onToggleLink(linkIndex: number): void;
}) {
  return (
    <Sheet open={target !== null} onClose={onClose} title="Seria">
      <h3 className="label">Zapas powtórzeń (RIR)</h3>
      <p className="muted small" style={{ marginTop: 4 }}>
        Ile powtórzeń dałbyś jeszcze radę zrobić. Gdy przy każdej serii zostają 3 lub więcej, następnym razem aplikacja doda ciężar.
      </p>
      <div className="chips" role="group" aria-label="Zapas powtórzeń" style={{ marginBottom: 18 }}>
        {RIR_VALUES.map((rir) => {
          const current = target && workout.entries[target.entryIndex]?.sets[target.setIndex]?.rir;
          return (
            <button
              key={rir}
              type="button"
              className="chip"
              aria-pressed={current === rir}
              onClick={() => {
                // Tapping the chosen value again clears it.
                onChange({ rir: current === rir ? undefined : rir });
              }}
            >
              {rirLabel(rir)}
            </button>
          );
        })}
      </div>
      <h3 className="label">Rodzaj serii</h3>
      <ul className="list">
        {SET_KINDS.map((kind) => {
          const current = target && (workout.entries[target.entryIndex]?.sets[target.setIndex]?.kind ?? 'normal');
          return (
            <li key={kind}>
              <button
                type="button"
                className="item"
                aria-pressed={current === kind}
                onClick={() => {
                  onChange({ kind });
                  onClose();
                }}
              >
                <span className={`set-index kind-${kind}`} aria-hidden="true">
                  {SET_KIND_INFO[kind].mark || '1'}
                </span>
                <span className="item-main">
                  <span className="item-title">{SET_KIND_INFO[kind].label}</span>
                  <span className="item-sub">{SET_KIND_INFO[kind].hint}</span>
                </span>
                {current === kind && (
                  <span className="item-end">
                    <Icon name="check" />
                  </span>
                )}
              </button>
            </li>
          );
        })}
        {target && (
          <SupersetChoice
            workout={workout}
            entryIndex={target.entryIndex}
            name={name}
            onToggle={(i) => {
              onToggleLink(i);
              onClose();
            }}
          />
        )}
      </ul>
    </Sheet>
  );
}

/**
 * "Łączona (super seria)" among the set kinds: a superset joins whole exercises, done in turns with the rest
 * only after both, so choosing it links this exercise with the next one (the last one with the one before).
 */
function SupersetChoice({
  workout,
  entryIndex,
  name,
  onToggle,
}: {
  workout: Workout;
  entryIndex: number;
  name(exerciseId: string): string;
  onToggle(linkIndex: number): void;
}) {
  const entries = workout.entries;
  const entry = entries[entryIndex];
  const before = entries[entryIndex - 1];
  if (!entry) return null;
  // The link to toggle: this exercise's own, or the previous one's when this is the last exercise.
  const linkIndex = entry.linkNext
    ? entryIndex
    : before?.linkNext
      ? entryIndex - 1
      : entryIndex < entries.length - 1
        ? entryIndex
        : entryIndex - 1;
  const partner = entries[linkIndex === entryIndex ? entryIndex + 1 : entryIndex - 1];
  const linked = linkIndex >= 0 && !!entries[linkIndex]?.linkNext;
  const disabled = entries.length < 2 || linkIndex < 0;
  return (
    <li>
      <button type="button" className="item" aria-pressed={linked} disabled={disabled} onClick={() => onToggle(linkIndex)}>
        <span className="set-index kind-superset" aria-hidden="true">
          S
        </span>
        <span className="item-main">
          <span className="item-title">Łączona (super seria)</span>
          <span className="item-sub">
            {disabled
              ? 'Dodaj drugie ćwiczenie, żeby połączyć je w super serię.'
              : linked
                ? `Połączone z: ${name(partner.exerciseId)}. Dotknij, żeby rozłączyć.`
                : `Na zmianę z: ${name(partner.exerciseId)}, przerwa dopiero po obu ćwiczeniach.`}
          </span>
        </span>
        {linked && (
          <span className="item-end">
            <Icon name="check" />
          </span>
        )}
      </button>
    </li>
  );
}
