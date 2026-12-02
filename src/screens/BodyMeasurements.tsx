import { useMemo, useState } from 'react';
import { newId } from '../domain/id';
import { dayKey } from '../domain/summary';
import { MEASURES, type Measure, type Measurement } from '../domain/types';
import { useNutrition } from '../nutrition/state/nutritionContext';
import { useStore } from '../state/store';
import { displayWeight, formatDay, formatNumber, fromUnit, toUnit, weightUnit } from '../ui/format';
import { Icon } from '../ui/Icon';
import { LineChart } from '../ui/LineChart';
import { MEASURE_INFO } from '../ui/measures';
import { NumberField } from '../ui/NumberField';
import { Confirm, Sheet } from '../ui/Sheet';
import { Stat } from '../ui/Stat';

/** Body weight and measurements on the progress screen: a chart per measure, the list, and the form to add one. */
export function BodyMeasurements({ now }: { now: Date }) {
  const store = useStore();
  const [measure, setMeasure] = useState<Measure>('weight');
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Measurement | null>(null);
  const sorted = useMemo(() => [...store.measurements].sort((a, b) => a.date.localeCompare(b.date)), [store.measurements]);
  const shown = (m: Measure, value: number) => (m === 'weight' ? toUnit(value) : value);
  const unitOf = (m: Measure) => (m === 'weight' ? weightUnit() : MEASURE_INFO[m].unit);
  const fromDiary = useNutrition().weights;
  // Weight logged in the diet counts too: one reading a day, the most recently changed one winning.
  const merged = useMemo(() => {
    if (measure !== 'weight') return null;
    const byDay = new Map<string, { kg: number; at: string; diary: boolean }>();
    for (const m of sorted) if (m.values.weight !== undefined) byDay.set(m.date, { kg: m.values.weight, at: m.updatedAt, diary: false });
    for (const w of fromDiary) {
      const had = byDay.get(w.date);
      if (!had || had.at < w.updatedAt) byDay.set(w.date, { kg: w.kg, at: w.updatedAt, diary: true });
    }
    return [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [measure, sorted, fromDiary]);
  const fromDiaryShown = merged?.some(([, v]) => v.diary) ?? false;
  const points = merged
    ? merged.map(([date, v]) => ({ date, value: toUnit(v.kg) }))
    : sorted.filter((m) => m.values[measure] !== undefined).map((m) => ({ date: m.date, value: shown(measure, m.values[measure]!) }));
  const { label } = MEASURE_INFO[measure];
  const unit = unitOf(measure);
  const latest = points.at(-1);
  const change = latest && points.length > 1 ? latest.value - points[0].value : null;

  return (
    <section className="section">
      <h2 className="label">Pomiary ciała</h2>
      <div className="chips" role="group" aria-label="Pomiar">
        {MEASURES.map((m) => (
          <button key={m} type="button" className="chip" aria-pressed={measure === m} onClick={() => setMeasure(m)}>
            {MEASURE_INFO[m].label}
          </button>
        ))}
      </div>

      {latest ? (
        <>
          <div className="stats" style={{ marginTop: 16 }}>
            <Stat value={formatNumber(Math.round(latest.value * 10) / 10)} unit={unit} label={formatDay(latest.date)} />
            {change !== null ? (
              <Stat
                value={`${change > 0 ? '+' : change < 0 ? '−' : ''}${formatNumber(Math.round(Math.abs(change) * 10) / 10)}`}
                unit={unit}
                label={`Od ${formatDay(points[0].date)}`}
              />
            ) : (
              <span />
            )}
            <span />
          </div>
          {points.length > 1 && <LineChart points={points} unit={unit} />}
          {fromDiaryShown && <p className="muted small">Razem z wagą zapisaną w Diecie.</p>}
        </>
      ) : (
        <p className="empty">Brak pomiarów: {label.toLowerCase()}.</p>
      )}

      <button type="button" className="btn btn-block" style={{ marginTop: 16 }} onClick={() => setAdding(true)}>
        <Icon name="plus" />
        Dodaj pomiar
      </button>

      {sorted.length > 0 && (
        <ul className="list" style={{ marginTop: 8 }}>
          {[...sorted].reverse().map((m) => (
            <li key={m.id}>
              <div className="item">
                <span className="item-main">
                  <span className="item-title">{formatDay(m.date)}</span>
                  <span className="item-sub">
                    {MEASURES.filter((k) => m.values[k] !== undefined)
                      .map((k) => `${MEASURE_INFO[k].label} ${formatNumber(Math.round(shown(k, m.values[k]!) * 10) / 10)} ${unitOf(k)}`)
                      .join(' · ')}
                  </span>
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Usuń pomiar z dnia ${formatDay(m.date)}`}
                  onClick={() => setRemoving(m)}
                >
                  <Icon name="trash" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Sheet open={adding} onClose={() => setAdding(false)} title="Nowy pomiar">
        {adding && <MeasurementForm today={dayKey(now)} onDone={() => setAdding(false)} />}
      </Sheet>
      <Confirm
        open={removing !== null}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && store.removeMeasurement(removing.id)}
        title="Usunąć pomiar?"
        message="Pomiar zniknie z listy i z wykresu. Tej operacji nie można cofnąć."
        confirmLabel="Usuń pomiar"
      />
    </section>
  );
}

function MeasurementForm({ today, onDone }: { today: string; onDone(): void }) {
  const store = useStore();
  const [date, setDate] = useState(today);
  // Opening the form on a day that already has an entry edits that entry instead of adding a second one.
  const existing = store.measurements.find((m) => m.date === date);
  const [values, setValues] = useState<Measurement['values']>(() => existing?.values ?? {});
  const filled = MEASURES.some((m) => (values[m] ?? 0) > 0);

  function changeDate(next: string) {
    setDate(next);
    setValues(store.measurements.find((m) => m.date === next)?.values ?? {});
  }

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (!filled || !date) return;
        const kept = Object.fromEntries(MEASURES.filter((m) => (values[m] ?? 0) > 0).map((m) => [m, values[m]]));
        store.saveMeasurement({ id: existing?.id ?? newId(), date, values: kept, updatedAt: new Date().toISOString() });
        onDone();
      }}
    >
      <label className="field">
        <span>Data</span>
        <input className="input" type="date" value={date} max={today} required onChange={(e) => changeDate(e.target.value)} />
      </label>
      <div className="measure-grid">
        {MEASURES.map((m) => (
          <label className="field" key={m}>
            <span>
              {MEASURE_INFO[m].label} ({m === 'weight' ? weightUnit() : MEASURE_INFO[m].unit})
            </span>
            <NumberField
              label={`${MEASURE_INFO[m].label} w ${m === 'weight' ? weightUnit() : MEASURE_INFO[m].unit}`}
              value={m === 'weight' ? displayWeight(values[m] ?? 0) : (values[m] ?? 0)}
              onChange={(value) => setValues((v) => ({ ...v, [m]: m === 'weight' ? fromUnit(value) : value }))}
            />
          </label>
        ))}
      </div>
      <p className="muted small">Wpisz tylko to, co mierzysz. Puste pola zostaną pominięte.</p>
      <button type="submit" className="btn btn-primary btn-block" disabled={!filled || !date}>
        Zapisz pomiar
      </button>
    </form>
  );
}
