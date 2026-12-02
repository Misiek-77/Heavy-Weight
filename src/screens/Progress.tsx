import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { dayKey, monthGrid, muscleLoad, summarize, trainingDays, weeklyLoad } from '../domain/summary';
import { MUSCLE_GROUPS, type MuscleGroup } from '../domain/types';
import { useStore } from '../state/store';
import { Header } from '../ui/Chrome';
import { BodyMeasurements } from './BodyMeasurements';
import { GoalsSection } from './Goals';
import { formatNumber, formatVolume, plural, toUnit, weightUnit, capitalize } from '../ui/format';
import { Icon } from '../ui/Icon';
import { Stat } from '../ui/Stat';
import { BarChart } from '../ui/BarChart';
import { useToday } from '../ui/useToday';

const monthTitle = new Intl.DateTimeFormat('pl-PL', { month: 'long', year: 'numeric' });
const WEEKDAYS = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];
/** How far back the muscle-group comparison looks. */
const LOAD_DAYS = 28;

export function ProgressScreen() {
  const store = useStore();
  // One "now" for every section, moved on when the day changes (the app may stay open for days).
  const now = useToday();
  const summary = useMemo(() => summarize(store.workouts, now, store.timedIds), [store.workouts, now, store.timedIds]);

  return (
    <main className="screen">
      <Header />
      <h1 className="title">Postępy</h1>
      <p className="subtitle">
        {summary.allTime.workouts === 0
          ? 'Zakończ pierwszy trening, a pojawią się tu liczby.'
          : `${plural(summary.allTime.workouts, 'trening', 'treningi', 'treningów')} łącznie · ${formatVolume(summary.allTime.volume)} ${weightUnit()}`}
      </p>

      <section className="section">
        <h2 className="label">Ten tydzień</h2>
        <div className="stats">
          <Stat value={summary.week.workouts} label="Treningi" />
          <Stat value={formatVolume(summary.week.volume)} unit={weightUnit()} label="Objętość" />
          <Stat value={summary.weekStreak} label={summary.weekStreak === 1 ? 'Tydzień z rzędu' : 'Tygodni z rzędu'} />
        </div>
      </section>

      <section className="section">
        <h2 className="label">Ten miesiąc</h2>
        <div className="stats">
          <Stat value={summary.month.workouts} label="Treningi" />
          <Stat value={formatVolume(summary.month.volume)} unit={weightUnit()} label="Objętość" />
          <span />
        </div>
      </section>

      <section className="section">
        <ul className="list">
          {[
            ['/historia', 'Historia', 'Wszystkie zapisane treningi'],
            ['/postepy/podsumowanie', 'Podsumowanie', 'Tydzień, miesiąc i rok w liczbach'],
            ['/postepy/rekordy', 'Rekordy', 'Najlepsze wyniki i historia ich bicia'],
            ['/postepy/porownanie', 'Porównanie miesięcy', 'Ten miesiąc obok poprzedniego'],
            ['/postepy/zdjecia', 'Zdjęcia sylwetki', 'Dwa zdjęcia obok siebie'],
          ].map(([to, title, sub]) => (
            <li key={to}>
              <Link className="item" to={to}>
                <span className="item-main">
                  <span className="item-title">{title}</span>
                  <span className="item-sub">{sub}</span>
                </span>
                <span className="item-end">
                  <Icon name="forward" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <GoalsSection now={now} />
      <Calendar now={now} />
      <MuscleGroups now={now} />
      <WeeklyLoad now={now} />
      <BodyMeasurements now={now} />
    </main>
  );
}

function Calendar({ now }: { now: Date }) {
  const { workouts } = useStore();
  const [offset, setOffset] = useState(0);
  const days = useMemo(() => trainingDays(workouts), [workouts]);
  const { first, weeks } = monthGrid(now, offset);
  const today = dayKey(now);
  const count = weeks.flat().filter((d) => d.inMonth && days.has(d.key)).length;

  return (
    <section className="section">
      <div className="calendar-head">
        <h2 className="label">{capitalize(monthTitle.format(first))}</h2>
        <button type="button" className="icon-btn" aria-label="Poprzedni miesiąc" onClick={() => setOffset(offset - 1)}>
          <Icon name="back" />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label="Następny miesiąc"
          disabled={offset >= 0}
          onClick={() => setOffset(offset + 1)}
        >
          <Icon name="forward" />
        </button>
      </div>
      <div
        className="calendar"
        role="img"
        aria-label={`Kalendarz: ${plural(count, 'dzień treningowy', 'dni treningowe', 'dni treningowych')} w tym miesiącu`}
      >
        {WEEKDAYS.map((d) => (
          <span key={d} className="calendar-weekday">
            {d}
          </span>
        ))}
        {weeks.flat().map((d) => {
          const classes = ['calendar-day'];
          if (!d.inMonth) classes.push('out');
          if (days.has(d.key)) classes.push('on');
          if (d.key === today) classes.push('today');
          return (
            <span key={d.key} className={classes.join(' ')}>
              {d.day}
            </span>
          );
        })}
      </div>
    </section>
  );
}

function MuscleGroups({ now }: { now: Date }) {
  const { workouts, exercises } = useStore();
  const load = useMemo(() => muscleLoad(workouts, exercises, now, LOAD_DAYS), [workouts, exercises, now]);
  // "Other" is only worth a row when something landed there.
  const rows = load.filter((l) => (l.group !== 'inne' && l.group !== 'kardio') || l.sets > 0);
  const max = Math.max(1, ...rows.map((l) => l.sets));

  return (
    <section className="section">
      <h2 className="label">Partie mięśni · ostatnie 4 tygodnie</h2>
      <ul className="bars">
        {rows.map((l) => (
          <li key={l.group} className={l.sets === 0 ? 'bar-row empty-row' : 'bar-row'}>
            <span className="bar-name">{capitalize(l.group)}</span>
            <span className="bar-track" aria-hidden="true">
              <span className="bar-fill" style={{ width: `${(l.sets / max) * 100}%` }} />
            </span>
            <span className="bar-value">
              {l.sets === 0 ? 'brak serii' : `${plural(l.sets, 'seria', 'serie', 'serii')} · ${formatVolume(l.volume)} ${weightUnit()}`}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** How many weeks the weekly chart covers. */
const CHART_WEEKS = 12;

/** Working sets or kilograms moved, week by week, for all muscles or one group. */
function WeeklyLoad({ now }: { now: Date }) {
  const { workouts, exercises } = useStore();
  const [group, setGroup] = useState<MuscleGroup | null>(null);
  const [metric, setMetric] = useState<'sets' | 'volume'>('sets');
  const weeks = useMemo(() => weeklyLoad(workouts, exercises, now, CHART_WEEKS, group), [workouts, exercises, now, group]);
  const points = weeks.map((w) => ({ date: w.week, value: metric === 'sets' ? w.sets : toUnit(w.volume) }));
  const unit = metric === 'sets' ? 'ser.' : weightUnit();
  const thisWeek = points.at(-1)?.value ?? 0;
  const done = weeks.filter((w) => w.sets > 0);
  const average = done.length ? done.reduce((sum, w) => sum + (metric === 'sets' ? w.sets : toUnit(w.volume)), 0) / done.length : 0;

  return (
    <section className="section">
      <h2 className="label">Tydzień po tygodniu · ostatnie {CHART_WEEKS} tygodni</h2>
      <div className="chips" role="group" aria-label="Partia mięśni na wykresie">
        <button type="button" className="chip" aria-pressed={group === null} onClick={() => setGroup(null)}>
          Wszystkie
        </button>
        {MUSCLE_GROUPS.filter((g) => g !== 'inne' && g !== 'kardio').map((g) => (
          <button key={g} type="button" className="chip" aria-pressed={group === g} onClick={() => setGroup(g)}>
            {capitalize(g)}
          </button>
        ))}
      </div>
      <div className="segmented" role="group" aria-label="Miara na wykresie" style={{ marginTop: 10 }}>
        <button type="button" aria-pressed={metric === 'sets'} onClick={() => setMetric('sets')}>
          Serie
        </button>
        <button type="button" aria-pressed={metric === 'volume'} onClick={() => setMetric('volume')}>
          Objętość ({weightUnit()})
        </button>
      </div>
      {done.length === 0 ? (
        <p className="empty">Brak serii w tym okresie.</p>
      ) : (
        <>
          <div className="stats" style={{ marginTop: 16 }}>
            <Stat
              value={metric === 'sets' ? thisWeek : formatVolume(weeks.at(-1)!.volume)}
              unit={metric === 'sets' ? undefined : weightUnit()}
              label="Ten tydzień"
            />
            <Stat
              value={metric === 'sets' ? formatNumber(Math.round(average * 10) / 10) : formatNumber(Math.round(average))}
              unit={metric === 'sets' ? undefined : weightUnit()}
              label="Średnio na tydzień"
            />
            <span />
          </div>
          <BarChart points={points} unit={unit} />
        </>
      )}
    </section>
  );
}
