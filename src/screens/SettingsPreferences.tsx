import { useState } from 'react';
import { WEIGHT_UNITS } from '../domain/types';
import { useStore } from '../state/store';
import { getTheme, setTheme, useSystemDark, type Theme } from '../state/theme';
import { formatClock } from '../ui/format';
import { Icon } from '../ui/Icon';

const REST_STEP = 15;
const REST_MIN = 15;
const REST_MAX = 600;

const THEMES: { value: Theme; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Jasny' },
  { value: 'dark', label: 'Ciemny' },
];

/** The first part of the settings screen: theme, weight unit and the rest between sets. */
export function PreferenceSections() {
  const store = useStore();
  const systemDark = useSystemDark();
  const [theme, setThemeState] = useState<Theme>(getTheme);
  const setRest = (restSeconds: number) =>
    store.saveSettings({ ...store.settings, restSeconds: Math.min(REST_MAX, Math.max(REST_MIN, restSeconds)) });
  return (
    <>
      <section className="section">
        <h2 className="label">Motyw</h2>
        <div className="segmented" role="group" aria-label="Motyw">
          {THEMES.map((t) => (
            <button
              key={t.value}
              type="button"
              aria-pressed={theme === t.value}
              onClick={() => {
                setTheme(t.value);
                setThemeState(t.value);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        {theme === 'system' && (
          <p className="muted small" style={{ marginTop: 8 }}>
            Zgodnie z ustawieniem urządzenia, obecnie {systemDark ? 'ciemny' : 'jasny'}.
          </p>
        )}
      </section>

      <section className="section">
        <h2 className="label">Jednostki ciężaru</h2>
        <div className="segmented" role="group" aria-label="Jednostki ciężaru">
          {WEIGHT_UNITS.map((unit) => (
            <button
              key={unit}
              type="button"
              aria-pressed={store.settings.unit === unit}
              onClick={() => store.saveSettings({ ...store.settings, unit })}
            >
              {unit === 'kg' ? 'Kilogramy (kg)' : 'Funty (lb)'}
            </button>
          ))}
        </div>
        <p className="muted small" style={{ marginTop: 8 }}>
          Dotyczy ciężarów, objętości i wagi ciała. Zapisane wyniki przeliczają się same; obwody zostają w centymetrach.
        </p>
      </section>

      <section className="section">
        <h2 className="label">Przerwa między seriami</h2>
        <div className="item" style={{ minHeight: 0, padding: 0 }}>
          <span className="item-main muted small">Stoper startuje po odhaczeniu serii.</span>
          <div className="stepper" role="group" aria-label="Czas przerwy">
            <button
              type="button"
              className="icon-btn"
              aria-label="Krótsza przerwa"
              disabled={store.settings.restSeconds <= REST_MIN}
              onClick={() => setRest(store.settings.restSeconds - REST_STEP)}
            >
              <Icon name="minus" />
            </button>
            <output>{formatClock(store.settings.restSeconds)}</output>
            <button
              type="button"
              className="icon-btn"
              aria-label="Dłuższa przerwa"
              disabled={store.settings.restSeconds >= REST_MAX}
              onClick={() => setRest(store.settings.restSeconds + REST_STEP)}
            >
              <Icon name="plus" />
            </button>
          </div>
        </div>
        <label className="item" style={{ minHeight: 0, padding: '14px 0 0' }}>
          <span className="item-main muted small">Sygnał dźwiękowy po zakończeniu przerwy. Na Androidzie telefon dodatkowo zawibruje.</span>
          <input
            type="checkbox"
            className="switch"
            checked={store.settings.restSound}
            onChange={(e) => store.saveSettings({ ...store.settings, restSound: e.target.checked })}
          />
        </label>
      </section>
    </>
  );
}
