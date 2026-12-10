import { useState } from 'react';
import { displayWeight, formatWhole, fromUnit, weightUnit } from '../../ui/format';
import { NumberField } from '../../ui/NumberField';
import { addGoalSet, assignDay, removeGoalSet, updateGoalSet, WEEKDAY_NAMES, WEEKDAYS, type GoalPlan } from '../domain/goalPlan';
import { goalsFromWeight } from '../domain/nutrients';
import type { GoalSet, Goals } from '../domain/types';

/** Daily goals: one set used every day, or several sets each given its weekdays. */
export function GoalSetsEditor({
  plan,
  onChange,
  latestWeight,
}: {
  plan: GoalPlan;
  onChange: (plan: GoalPlan) => void;
  latestWeight: number;
}) {
  const [weight, setWeight] = useState(latestWeight);
  const many = plan.goalSets.length > 1;

  return (
    <>
      {plan.goalSets.map((set) => (
        <SetCard
          key={set.id}
          set={set}
          many={many}
          plan={plan}
          onChange={onChange}
          canCompute={weight > 0}
          onCompute={() => onChange(updateGoalSet(plan, set.id, { goals: goalsFromWeight(weight, set.goals.kcal) }))}
        />
      ))}
      <button type="button" className="btn btn-block" onClick={() => onChange(addGoalSet(plan))}>
        {many ? 'Dodaj zestaw' : 'Dodaj zestaw na inne dni'}
      </button>
      {!many && <p className="muted small">Np. więcej kalorii w dni treningowe, a mniej w pozostałe, według dni tygodnia.</p>}
      <details className="disclosure">
        <summary>Wylicz z masy ciała</summary>
        <div className="stack">
          <label className="field">
            <span>Masa ciała ({weightUnit()})</span>
            <NumberField label={`Masa ciała w ${weightUnit()}`} value={displayWeight(weight)} onChange={(v) => setWeight(fromUnit(v))} />
          </label>
          <p className="muted small">
            Białko 2 g na kg, tłuszcz 25% energii, reszta to węglowodany. Kalorie zostają te wpisane w zestawie.
            {latestWeight > 0 && ' Wpisana jest ostatnia waga z Postępów.'}
            {many && ' Przycisk „Wylicz makro” jest przy każdym zestawie.'}
          </p>
          {!many && (
            <button
              type="button"
              className="btn"
              disabled={weight <= 0 || plan.goalSets[0].goals.kcal <= 0}
              onClick={() =>
                onChange(updateGoalSet(plan, plan.goalSets[0].id, { goals: goalsFromWeight(weight, plan.goalSets[0].goals.kcal) }))
              }
            >
              Wylicz makro
            </button>
          )}
        </div>
      </details>
    </>
  );
}

function SetCard({
  set,
  many,
  plan,
  onChange,
  canCompute,
  onCompute,
}: {
  set: GoalSet;
  many: boolean;
  plan: GoalPlan;
  onChange: (plan: GoalPlan) => void;
  canCompute: boolean;
  onCompute: () => void;
}) {
  const { goals } = set;
  const fromMacros = goals.protein * 4 + goals.fat * 9 + goals.carbs * 4;
  const off = Math.abs(fromMacros - goals.kcal) > 100;
  /** Field labels name the set when there are several, so each field says which one it belongs to. */
  const of = many ? `: ${set.name}` : '';
  const setGoal = (key: keyof Goals) => (value: number) => onChange(updateGoalSet(plan, set.id, { goals: { ...goals, [key]: value } }));
  const days = plan.weekPlan.flatMap((id, i) => (id === set.id ? [i] : []));

  const fields = (
    <>
      <div className="measure-grid">
        <label className="field">
          <span>Energia (kcal)</span>
          <NumberField integer label={`Cel kalorii${of}`} value={goals.kcal} onChange={setGoal('kcal')} />
        </label>
        <label className="field">
          <span>Białko (g)</span>
          <NumberField integer label={`Cel białka w gramach${of}`} value={goals.protein} onChange={setGoal('protein')} />
        </label>
        <label className="field">
          <span>Tłuszcz (g)</span>
          <NumberField integer label={`Cel tłuszczu w gramach${of}`} value={goals.fat} onChange={setGoal('fat')} />
        </label>
        <label className="field">
          <span>Węglowodany (g)</span>
          <NumberField integer label={`Cel węglowodanów w gramach${of}`} value={goals.carbs} onChange={setGoal('carbs')} />
        </label>
      </div>
      <p className={off ? 'note error' : 'muted small'}>
        Makro daje razem {formatWhole(fromMacros)} kcal
        {off ? ' — to wyraźnie inaczej niż cel kalorii.' : '.'}
      </p>
    </>
  );
  if (!many) return fields;

  return (
    <div className="goal-set stack">
      <label className="field">
        <span>Nazwa zestawu</span>
        <input
          className="input"
          value={set.name}
          maxLength={30}
          aria-label={`Nazwa zestawu: ${set.name}`}
          onChange={(e) => onChange(updateGoalSet(plan, set.id, { name: e.target.value }))}
        />
      </label>
      {fields}
      <div className="goal-days" role="group" aria-label={`Dni zestawu ${set.name}`}>
        {WEEKDAYS.map((day, i) => (
          <button
            key={day}
            type="button"
            className="chip"
            aria-pressed={plan.weekPlan[i] === set.id}
            aria-label={`${WEEKDAY_NAMES[i]}: ${set.name}`}
            onClick={() => onChange(assignDay(plan, i, set.id))}
          >
            {day}
          </button>
        ))}
      </div>
      {days.length === 0 && <p className="muted small">Nieprzypisany do żadnego dnia. Dotknij dnia, żeby go tu przenieść.</p>}
      <div className="goal-set-actions">
        <button type="button" className="btn btn-small" disabled={!canCompute || goals.kcal <= 0} onClick={onCompute}>
          Wylicz makro
        </button>
        <button type="button" className="btn btn-small btn-danger" onClick={() => onChange(removeGoalSet(plan, set.id))}>
          Usuń zestaw
        </button>
      </div>
    </div>
  );
}
