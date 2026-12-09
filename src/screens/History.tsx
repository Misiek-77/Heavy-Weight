import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { finishedWorkouts, workoutVolume } from '../domain/stats';
import type { Workout } from '../domain/types';
import { entryKeys, removeEntry, removeSet, repeatWorkout, reviseWorkout, setEntryNote, setLabels, updateSet } from '../domain/workout';
import { useStore } from '../state/store';
import { Header } from '../ui/Chrome';
import { ExerciseThumb } from '../ui/ExerciseThumb';
import { rirLabel, SET_KIND_INFO } from '../ui/setKinds';
import {
  displayWeight,
  formatDay,
  formatDuration,
  formatEntrySet,
  formatRange,
  formatVolume,
  fromUnit,
  minutesOf,
  plural,
  secondsOf,
  weightStep,
  weightUnit,
} from '../ui/format';
import { Icon } from '../ui/Icon';
import { NoteField } from '../ui/NoteField';
import { NumberField } from '../ui/NumberField';
import { Confirm } from '../ui/Sheet';

const durationOf = (w: Workout) => Date.parse(w.finishedAt ?? w.startedAt) - Date.parse(w.startedAt);
const setCount = (w: Workout) => w.entries.reduce((n, e) => n + e.sets.length, 0);

const monthFormat = new Intl.DateTimeFormat('pl-PL', { month: 'long', year: 'numeric' });

/** How many workouts the list shows at first, and how many more each "older" tap adds. */
const PAGE = 30;
/**
 * How many are shown, kept for the visit: coming back from a workout's details opens the list as it was left,
 * not cut back to the first page.
 */
let shownBefore = PAGE;

/** Workouts (newest first) split into calendar months: "listopad 2026". */
function byMonth(workouts: Workout[]): { label: string; workouts: Workout[] }[] {
  const groups: { label: string; workouts: Workout[] }[] = [];
  for (const w of workouts) {
    const label = monthFormat.format(new Date(w.startedAt));
    if (groups.at(-1)?.label === label) groups.at(-1)!.workouts.push(w);
    else groups.push({ label, workouts: [w] });
  }
  return groups;
}

/** The first `count` workouts of the months, each month keeping its full count as `total`. */
function pageOfMonths(months: { label: string; workouts: Workout[] }[], count: number) {
  const page: { label: string; total: number; workouts: Workout[] }[] = [];
  let left = count;
  for (const month of months) {
    if (left <= 0) break;
    page.push({ ...month, total: month.workouts.length, workouts: month.workouts.slice(0, left) });
    left -= month.workouts.length;
  }
  return page;
}

export function HistoryScreen() {
  const { workouts, timedIds } = useStore();
  const finished = finishedWorkouts(workouts);
  // A long history is drawn in parts: every row works out its volume, and years of training are hundreds of rows.
  const [shown, setShown] = useState(shownBefore);
  const showMore = () => {
    shownBefore = shown + PAGE;
    setShown(shownBefore);
  };
  // Months are counted over the whole history, so a month cut by the page still says how many workouts it has.
  const groups = pageOfMonths(byMonth(finished), shown);
  return (
    <main className="screen">
      <Header back="/postepy" />
      <h1 className="title">Historia</h1>
      <p className="subtitle">
        {finished.length === 0
          ? 'Tu pojawią się zakończone treningi.'
          : plural(finished.length, 'zapisany trening', 'zapisane treningi', 'zapisanych treningów')}
      </p>

      <div className="section">
        {finished.length === 0 ? (
          <p className="empty">Zakończ pierwszy trening, żeby zobaczyć go w historii.</p>
        ) : (
          groups.map((group) => (
            <section key={group.label} className="history-month">
              <h2 className="label">
                {group.label} · {plural(group.total, 'trening', 'treningi', 'treningów')}
              </h2>
              <ul className="list">
                {group.workouts.map((w) => (
                  <li key={w.id}>
                    <Link className="item" to={`/historia/${w.id}`}>
                      <span className="item-main">
                        <span className="item-title">{w.name}</span>
                        <span className="item-sub">
                          {formatDay(w.startedAt)} · {formatDuration(durationOf(w))} · {formatVolume(workoutVolume(w, timedIds))}{' '}
                          {weightUnit()}
                        </span>
                      </span>
                      <span className="item-end">
                        <Icon name="forward" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
        {finished.length > shown && (
          <button type="button" className="btn btn-block" onClick={showMore}>
            Pokaż starsze ({finished.length - shown})
          </button>
        )}
      </div>
    </main>
  );
}

export function WorkoutDetail() {
  const { id } = useParams();
  const store = useStore();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [editing, setEditing] = useState(false);
  const workout = store.workouts.find((w) => w.id === id && w.finishedAt);
  if (!workout) return <Navigate to="/historia" replace />;
  // Keyed by the saved version, so a fresh draft starts every time editing opens.
  if (editing) return <WorkoutEditor key={workout.updatedAt} workout={workout} onDone={() => setEditing(false)} />;

  return (
    <main className="screen">
      <Header back="/historia">
        <button type="button" className="btn btn-small btn-quiet" onClick={() => setEditing(true)}>
          Edytuj
        </button>
        <button type="button" className="icon-btn" aria-label="Usuń trening" onClick={() => setConfirming(true)}>
          <Icon name="trash" />
        </button>
      </Header>
      <h1 className="title">{workout.name}</h1>
      <p className="subtitle">{formatDay(workout.startedAt)}</p>

      <div className="stats">
        <div>
          <div className="stat-value">{formatDuration(durationOf(workout))}</div>
          <div className="stat-label">Czas</div>
        </div>
        <div>
          <div className="stat-value">
            {formatVolume(workoutVolume(workout, store.timedIds))} <small>{weightUnit()}</small>
          </div>
          <div className="stat-label">Objętość</div>
        </div>
        <div>
          <div className="stat-value">{setCount(workout)}</div>
          <div className="stat-label">Serie</div>
        </div>
      </div>

      {workout.note && <p className="note-text">{workout.note}</p>}

      {workout.entries.map((entry, i) => (
        <section className="section" key={i}>
          <h2 className="item-title">
            <Link className="thumb-link" to={`/cwiczenia/${entry.exerciseId}`}>
              <ExerciseThumb exerciseId={entry.exerciseId} />
              {store.exerciseName(entry.exerciseId)}
            </Link>
          </h2>
          {(entry.repMax || entry.linkNext) && (
            <p className="entry-target">
              {[
                formatRange(entry.repMin, entry.repMax, store.timedIds.has(entry.exerciseId)) &&
                  `Cel: ${formatRange(entry.repMin, entry.repMax, store.timedIds.has(entry.exerciseId))}`,
                entry.linkNext && 'super seria z następnym',
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
          <dl className="set-list">
            {entry.sets.map((set, n) => (
              <div key={n} style={{ display: 'contents' }}>
                <dt>{setLabels(entry.sets)[n]}</dt>
                <dd>
                  {formatEntrySet(set, store.timedIds.has(entry.exerciseId))}
                  {set.rir !== undefined && <span className="muted"> · zapas {rirLabel(set.rir)}</span>}
                  {set.kind && set.kind !== 'normal' && <span className="kind-tag">{SET_KIND_INFO[set.kind].label}</span>}
                </dd>
              </div>
            ))}
          </dl>
          {entry.note && <p className="note-text">{entry.note}</p>}
        </section>
      ))}

      <div className="section">
        {store.activeWorkout ? (
          <Link className="btn btn-block" to="/trening">
            Masz trening w toku — wróć do niego
          </Link>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => {
              store.saveWorkout(repeatWorkout(workout, store.workouts, new Date().toISOString(), weightStep()));
              navigate('/trening');
            }}
          >
            Powtórz ten trening
          </button>
        )}
      </div>

      <Confirm
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          store.removeWorkout(workout.id);
          navigate('/historia');
        }}
        title="Usunąć trening?"
        message="Trening zniknie z historii i przestanie liczyć się do rekordów. Tej operacji nie można cofnąć."
        confirmLabel="Usuń trening"
      />
    </main>
  );
}

/** Corrects a finished workout: its name and note, each set's weight and repetitions, and which sets or exercises stay. */
function WorkoutEditor({ workout, onDone }: { workout: Workout; onDone(): void }) {
  const store = useStore();
  const [draft, setDraft] = useState(workout);
  const revised = reviseWorkout(draft, new Date().toISOString());
  const keys = entryKeys(draft);

  return (
    <main className="screen">
      <Header>
        <button type="button" className="btn btn-small btn-quiet" onClick={onDone}>
          Anuluj
        </button>
        <button
          type="button"
          className="btn btn-small btn-primary"
          style={{ marginRight: 10 }}
          disabled={!revised}
          onClick={() => {
            if (revised) store.saveWorkout(revised);
            onDone();
          }}
        >
          Zapisz
        </button>
      </Header>
      <input
        className="workout-name"
        aria-label="Nazwa treningu"
        value={draft.name}
        maxLength={60}
        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
      />
      <p className="subtitle">{formatDay(draft.startedAt)} · popraw wyniki i zapisz</p>
      <NoteField
        label="Notatka do treningu"
        placeholder="Notatka do treningu"
        value={draft.note ?? ''}
        onChange={(note) => setDraft({ ...draft, note })}
      />
      {!revised && <p className="note error">Nie zostało nic do zapisania. Jeśli trening jest zbędny, usuń go zamiast edytować.</p>}

      {draft.entries.map((entry, entryIndex) => {
        const name = store.exerciseName(entry.exerciseId);
        const timed = store.timedIds.has(entry.exerciseId);
        const cardio = store.cardioIds.has(entry.exerciseId);
        return (
          <section className="entry" key={keys[entryIndex]}>
            <div className="entry-head">
              <h2 className="thumb-link">
                <ExerciseThumb exerciseId={entry.exerciseId} />
                {name}
              </h2>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Usuń ćwiczenie: ${name}`}
                onClick={() => setDraft(removeEntry(draft, entryIndex))}
              >
                <Icon name="close" />
              </button>
            </div>
            <div className="sets">
              <div className="sets-head" aria-hidden="true">
                <span>#</span>
                <span>Rodzaj</span>
                <span>{cardio ? '' : weightUnit()}</span>
                <span>{cardio ? 'Min.' : timed ? 'Sek.' : 'Powt.'}</span>
                <span />
              </div>
              {entry.sets.map((set, setIndex) => (
                <div className="set-row" key={setIndex}>
                  <span className="set-index">{setLabels(entry.sets)[setIndex]}</span>
                  <span className="set-prev">{set.kind && set.kind !== 'normal' ? SET_KIND_INFO[set.kind].label : ''}</span>
                  {cardio ? (
                    <span />
                  ) : (
                    <NumberField
                      label={`${name}, seria ${setIndex + 1}, ciężar w ${weightUnit()}`}
                      value={displayWeight(set.weight)}
                      onChange={(weight) => setDraft(updateSet(draft, entryIndex, setIndex, { weight: fromUnit(weight) }))}
                    />
                  )}
                  {cardio ? (
                    <NumberField
                      label={`${name}, seria ${setIndex + 1}, czas w minutach`}
                      value={minutesOf(set.reps)}
                      onChange={(minutes) => setDraft(updateSet(draft, entryIndex, setIndex, { reps: secondsOf(minutes) }))}
                    />
                  ) : (
                    <NumberField
                      integer
                      label={`${name}, seria ${setIndex + 1}, ${timed ? 'czas w sekundach' : 'powtórzenia'}`}
                      value={set.reps}
                      onChange={(reps) => setDraft(updateSet(draft, entryIndex, setIndex, { reps }))}
                    />
                  )}
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`${name}: usuń serię ${setIndex + 1}`}
                    onClick={() => setDraft(removeSet(draft, entryIndex, setIndex))}
                  >
                    <Icon name="close" />
                  </button>
                </div>
              ))}
            </div>
            <NoteField
              label={`Notatka do ćwiczenia: ${name}`}
              placeholder="Notatka do ćwiczenia"
              value={entry.note ?? ''}
              onChange={(note) => setDraft(setEntryNote(draft, entryIndex, note))}
            />
          </section>
        );
      })}
      <p className="muted small" style={{ marginTop: 16 }}>
        Seria z zerem powtórzeń zostanie usunięta, a ćwiczenie bez serii zniknie z treningu. Rekordy przeliczą się same.
      </p>
    </main>
  );
}
