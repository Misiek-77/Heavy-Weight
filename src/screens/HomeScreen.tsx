import { Link, useNavigate } from 'react-router-dom';
import { backupDue, dietBackupDue, snoozeUntil } from '../domain/backupReminder';
import { finishedToday, mealAt, weeklyGoal } from '../domain/home';
import { finishedWorkouts } from '../domain/stats';
import { dayKey, summarize } from '../domain/summary';
import type { Plan } from '../domain/types';
import { planForDay } from '../domain/wizard';
import { createWorkout } from '../domain/workout';
import { dayTotals, goalsForDay } from '../nutrition/domain/nutrients';
import { goalSetLabel, goalsOn } from '../nutrition/domain/goalPlan';
import { KcalRing } from '../nutrition/screens/parts';
import { useNutrition } from '../nutrition/state/nutritionContext';
import { useTrainingLink } from '../nutrition/state/training';
import { useStore } from '../state/store';
import { Header } from '../ui/Chrome';
import { formatDay, formatLongDay, formatWhole, plural, weightStep } from '../ui/format';
import { Icon } from '../ui/Icon';
import { useToday } from '../ui/useToday';

/** The first screen: what to train today, how the diet stands and how the week is going. */
export function HomeScreen() {
  const store = useStore();
  // Moves on at midnight, even if the app stays open overnight.
  const now = useToday();
  const plan = planForDay(store.settings.schedule, store.plans, now);
  const scheduled = store.settings.schedule.some((id) => store.plans.some((p) => p.id === id));
  const done = finishedToday(store.workouts, now);

  const greeting = store.activeWorkout
    ? 'Cześć! Trening trwa.'
    : done
      ? 'Cześć! Dzisiejszy trening za Tobą.'
      : plan
        ? `Cześć! Dziś czas na ${plan.name}.`
        : scheduled
          ? 'Cześć! Dziś odpoczynek.'
          : 'Cześć! Co dziś robimy?';

  return (
    <main className="screen">
      <Header>
        <Link className="icon-btn" to="/ustawienia" aria-label="Ustawienia">
          <Icon name="settings" />
        </Link>
      </Header>
      <p className="brand">GymLab</p>
      <h1 className="title">{greeting}</h1>
      <p className="subtitle">{formatLongDay(now)}</p>

      <BackupReminder now={now} />
      <WorkoutCard plan={plan} done={done} />
      <DietCards now={now} />
      <WeekCard now={now} />
    </main>
  );
}

function WorkoutCard({ plan, done }: { plan: Plan | undefined; done: boolean }) {
  const store = useStore();
  const navigate = useNavigate();
  const active = store.activeWorkout;

  const start = (from: Plan) => {
    store.saveWorkout(
      createWorkout({ plan: from, name: from.name, now: new Date().toISOString(), history: store.workouts, step: weightStep() }),
    );
    navigate('/trening');
  };

  return (
    <section className="hero">
      {active ? (
        <>
          <p className="hero-title">{active.name}</p>
          <Link className="btn btn-block hero-btn" to="/trening">
            Wróć do treningu
          </Link>
        </>
      ) : plan && !done ? (
        <>
          <p className="hero-title">{plan.name}</p>
          {plan.note && <p className="hero-sub">{plan.note}</p>}
          <p className="hero-sub">
            {plural(plan.items.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')} ·{' '}
            {plural(
              plan.items.reduce((n, i) => n + i.targetSets, 0),
              'seria',
              'serie',
              'serii',
            )}
          </p>
          <button type="button" className="btn btn-block hero-btn" onClick={() => start(plan)}>
            Zaczynamy
          </button>
        </>
      ) : (
        <>
          <p className="hero-sub">
            {done ? 'Masz ochotę na więcej? Możesz zacząć kolejny trening.' : 'Wybierz plan albo zacznij pusty trening.'}
          </p>
          <Link className="btn btn-block hero-btn" to="/trening">
            Wybierz trening
          </Link>
        </>
      )}
    </section>
  );
}

function DietCards({ now }: { now: Date }) {
  const diet = useNutrition();
  const { workoutDays } = useTrainingLink();
  const today = dayKey(now);

  if (diet.unavailable) {
    return (
      <p className="note section" role="status">
        Danych diety nie da się teraz otworzyć. Treningi działają normalnie.
      </p>
    );
  }

  const setName = goalSetLabel(diet.settings, today);
  const eaten = dayTotals(diet.entries, today).day.kcal;
  const goals = goalsForDay(goalsOn(diet.settings, today), diet.settings.trainingBonusKcal, workoutDays.has(today));
  const water = diet.water.find((w) => w.date === today)?.ml ?? 0;
  const goal = diet.settings.waterGoalMl;

  return (
    <>
      <div className="home-pair">
        <Link className="home-card home-kcal" to="/dieta">
          <KcalRing eaten={eaten} goal={goals.kcal} />
          <span className="small muted">
            {formatWhole(eaten)} z {formatWhole(goals.kcal)} kcal
          </span>
          {setName && <span className="small muted goal-set-name">{setName}</span>}
        </Link>
        <section className="home-card home-water" aria-label="Woda">
          <span className="home-water-icon">
            <Icon name="water" />
          </span>
          <p className="home-big">{formatWhole(water)} ml</p>
          <span className="bar-track" aria-hidden="true">
            <span className="bar-fill water-fill" style={{ width: `${Math.min(100, (water / Math.max(1, goal)) * 100)}%` }} />
          </span>
          <p className="small muted">z {formatWhole(goal)} ml</p>
        </section>
      </div>
      <div className="home-pair">
        <Link className="btn" to={`/dieta/dodaj?posilek=${mealAt(new Date())}&dzien=${today}`}>
          <Icon name="plus" />
          Posiłek
        </Link>
        <button
          type="button"
          className="btn"
          aria-label="Dodaj szklankę wody (250 ml)"
          onClick={() => diet.setWater({ date: today, ml: water + 250 })}
        >
          <Icon name="plus" />
          250 ml wody
        </button>
      </div>
    </>
  );
}

function WeekCard({ now }: { now: Date }) {
  const store = useStore();
  const count = summarize(store.workouts, now, store.timedIds).week.workouts;
  const goal = weeklyGoal(store.goals);
  return (
    <Link className="home-card home-week" to="/postepy">
      <span className="item-main">
        <span className="home-big">{goal ? `${count} z ${goal} treningów` : plural(count, 'trening', 'treningi', 'treningów')}</span>
        <span className="item-sub">w tym tygodniu</span>
      </span>
      <span className="item-end">
        <Icon name="forward" />
      </span>
    </Link>
  );
}

function BackupReminder({ now }: { now: Date }) {
  const store = useStore();
  const diet = useNutrition();
  const finishedCount = finishedWorkouts(store.workouts).length;
  const lastBackup = store.settings.lastBackupAt ?? '';
  const newSinceBackup = store.workouts.filter((w) => w.finishedAt && w.finishedAt > lastBackup).length;
  const remindDiet = dietBackupDue(store.settings, { entries: diet.entries, lastBackupAt: diet.settings.lastBackupAt }, now);
  if (!backupDue(store.settings, finishedCount, now, newSinceBackup) && !remindDiet) return null;

  return (
    <section className="section reminder" role="note">
      <p>
        <strong>Zrób kopię zapasową.</strong>{' '}
        {remindDiet
          ? 'Nowe wpisy diety są zapisane tylko na tym urządzeniu. „Eksportuj wszystko” zapisze treningi i dietę razem.'
          : `Masz ${plural(finishedCount, 'trening', 'treningi', 'treningów')} zapisanych tylko na tym urządzeniu${store.settings.lastBackupAt ? `, a ostatnia kopia jest z dnia ${formatDay(store.settings.lastBackupAt)}` : ''}.`}
      </p>
      <div className="reminder-actions">
        <Link className="btn btn-small btn-primary" to="/ustawienia">
          Przejdź do kopii
        </Link>
        <button
          type="button"
          className="btn btn-small btn-quiet"
          onClick={() => store.saveSettings({ ...store.settings, backupSnoozedUntil: snoozeUntil(new Date()) })}
        >
          Później
        </button>
      </div>
    </section>
  );
}
