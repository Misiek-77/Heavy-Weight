import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { tabFor, type Tab } from '../domain/home';
import { useIntervalTimer } from '../state/intervalTimer';
import { useRestTimer } from '../state/restTimer';
import { useStore } from '../state/store';
import { formatClock } from './format';
import { Icon, type IconName } from './Icon';

/** Top row of a screen: optional back link on the left, actions on the right. */
export function Header({ back, children }: { back?: string; children?: ReactNode }) {
  return (
    <div className="header">
      {back && (
        <Link className="icon-btn" to={back} aria-label="Wróć">
          <Icon name="back" />
        </Link>
      )}
      <span className="spacer" />
      {children}
    </div>
  );
}

const TABS: { to: Tab; label: string; icon: IconName }[] = [
  { to: '/', label: 'Dziś', icon: 'home' },
  { to: '/trening', label: 'Trening', icon: 'dumbbell' },
  { to: '/dieta', label: 'Dieta', icon: 'today' },
  { to: '/postepy', label: 'Postępy', icon: 'progress' },
];

export function TabBar() {
  const { activeWorkout } = useStore();
  const { pathname } = useLocation();
  const current = tabFor(pathname);
  return (
    <div className="tabbar">
      <nav aria-label="Główna nawigacja">
        {TABS.map((tab) => (
          <Link
            key={tab.to}
            to={tab.to}
            className={current === tab.to ? 'tab active' : 'tab'}
            aria-current={pathname === tab.to ? 'page' : undefined}
          >
            <Icon name={tab.icon} />
            {tab.label}
            {tab.to === '/trening' && activeWorkout && (
              <span className="dot">
                <span className="visually-hidden">(trening w toku)</span>
              </span>
            )}
          </Link>
        ))}
      </nav>
    </div>
  );
}

const PHASE_SHORT = { prep: 'Start za', work: 'Praca', rest: 'Przerwa', done: 'Koniec' } as const;

/** The interval workout docked above the tab bar while it goes on and its own screen is not open. */
export function IntervalBar() {
  const timer = useIntervalTimer();
  const { pathname } = useLocation();
  if (!timer.run || pathname === '/minutnik') return null;
  const { phase, run } = timer;
  return (
    <div className="restbar intervalbar" role="timer" aria-label="Minutnik interwałowy">
      <div
        className="restbar-progress"
        style={{ width: `${phase.length > 0 ? Math.min(100, (phase.remaining / phase.length) * 100) : 0}%` }}
      />
      <div className="restbar-inner">
        <Link className="restbar-time" to="/minutnik">
          <small>
            {PHASE_SHORT[phase.kind]}
            {phase.kind === 'work' || phase.kind === 'rest' ? ` · runda ${phase.round}/${run.plan.rounds}` : ''}
          </small>
          {formatClock(phase.remaining)}
        </Link>
        {phase.kind !== 'done' &&
          (timer.running ? (
            <button type="button" className="btn btn-small" onClick={timer.pause}>
              Pauza
            </button>
          ) : (
            <button type="button" className="btn btn-small" onClick={timer.resume}>
              Wznów
            </button>
          ))}
        <button type="button" className="btn btn-small btn-quiet" onClick={timer.stop}>
          {phase.kind === 'done' ? 'Gotowe' : 'Zakończ'}
        </button>
      </div>
    </div>
  );
}

/** Rest countdown docked above the tab bar while a rest is running. */
export function RestBar() {
  const rest = useRestTimer();
  if (rest.remaining === null) return null;
  return (
    <div className="restbar" role="timer" aria-label="Przerwa">
      <div className="restbar-progress" style={{ width: `${Math.min(100, (rest.remaining / rest.total) * 100)}%` }} />
      <div className="restbar-inner">
        <div className="restbar-time">
          <small>Przerwa</small>
          {formatClock(rest.remaining)}
        </div>
        {rest.silent && (
          <button type="button" className="icon-btn" aria-label="Włącz dźwięk końca przerwy" onClick={rest.unmute}>
            <Icon name="sound" />
          </button>
        )}
        <button type="button" className="btn btn-small" onClick={() => rest.add(-15)}>
          −15 s
        </button>
        <button type="button" className="btn btn-small" onClick={() => rest.add(15)}>
          +15 s
        </button>
        <button type="button" className="btn btn-small btn-quiet" onClick={rest.stop}>
          Pomiń
        </button>
      </div>
    </div>
  );
}
