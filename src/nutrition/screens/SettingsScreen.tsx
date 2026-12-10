import { useRef, useState } from 'react';
import { formatWhole, plural } from '../../ui/format';
import { DietTabs } from './DietTabs';
import { NumberField } from '../../ui/NumberField';
import { saveFile } from '../../ui/saveFile';
import { Confirm } from '../../ui/Sheet';
import { getTheme, setTheme, useSystemDark, type Theme } from '../../state/theme';
import { parseBackup, serializeBackup } from '../data/backup';
import { diaryCsv } from '../data/csv';
import type { GoalPlan } from '../domain/goalPlan';
import type { NutritionData } from '../domain/types';
import { GoalSetsEditor } from './GoalSetsEditor';
import { useNutrition } from '../state/nutritionContext';
import { datedFileName } from '../../ui/fileName';

type Message = { kind: 'ok' | 'error'; text: string } | null;

/** Daily goals, theme and backups of the nutrition diary. */
export function SettingsScreen() {
  const store = useNutrition();
  const [plan, setPlan] = useState<GoalPlan>(() => ({ goalSets: store.settings.goalSets, weekPlan: store.settings.weekPlan }));
  const latestWeight = [...store.weights].sort((a, b) => a.date.localeCompare(b.date)).at(-1)?.kg ?? 0;
  const [waterGoal, setWaterGoal] = useState(store.settings.waterGoalMl);
  const [bonus, setBonus] = useState(store.settings.trainingBonusKcal);
  const [fromCombined, setFromCombined] = useState<{ withTraining: boolean } | null>(null);
  const [theme, setThemeState] = useState<Theme>(getTheme);
  const systemDark = useSystemDark();
  const [message, setMessage] = useState<Message>(null);
  const [pending, setPending] = useState<NutritionData | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const changed =
    JSON.stringify(plan.goalSets) !== JSON.stringify(store.settings.goalSets) ||
    JSON.stringify(plan.weekPlan) !== JSON.stringify(store.settings.weekPlan) ||
    waterGoal !== store.settings.waterGoalMl ||
    bonus !== store.settings.trainingBonusKcal;

  async function exportData() {
    const now = new Date().toISOString();
    const { products, entries, weights, water, settings } = store;
    const result = await saveFile(
      new Blob([serializeBackup({ products, entries, weights, water, settings }, now)], { type: 'application/json' }),
      datedFileName('dieta-kopia', new Date(now), 'json'),
      'Kopia zapasowa diety',
    );
    if (result === 'cancelled') return;
    store.saveSettings({ ...store.settings, lastBackupAt: now });
    setMessage({ kind: 'ok', text: result === 'shared' ? 'Kopia zapasowa została zapisana.' : 'Kopia zapasowa została pobrana.' });
  }

  return (
    <main className="screen">
      <DietTabs />
      <h1 className="title">Cele i ustawienia</h1>

      <section className="section stack">
        <h2 className="label">Cele na dzień</h2>
        <GoalSetsEditor plan={plan} onChange={setPlan} latestWeight={latestWeight} />
        <h2 className="label">Dzień treningowy</h2>
        <label className="field">
          <span>Dodatkowe kcal w dni z treningiem</span>
          <NumberField integer label="Dodatkowe kalorie w dni treningowe" value={bonus} onChange={setBonus} />
        </label>
        <p className="muted small">
          Gdy danego dnia jest zapisany trening, cel kalorii rośnie o tyle, a dodatek idzie w węglowodany. 0 wyłącza dodatek. Zwykle 200–400
          kcal.
        </p>
        <h2 className="label">Woda</h2>
        <label className="field">
          <span>Cel wody na dzień (ml)</span>
          <NumberField integer label="Cel wody w ml" value={waterGoal} onChange={setWaterGoal} />
        </label>
        <p className="muted small">
          Często podaje się około 30–35 ml na kg masy ciała
          {latestWeight > 0 && `, u Ciebie około ${formatWhole(Math.round((latestWeight * 33) / 50) * 50)} ml`}.
        </p>
        <button
          type="button"
          className="btn btn-primary btn-block"
          disabled={!changed || plan.goalSets.some((set) => set.goals.kcal <= 0 || !set.name.trim()) || waterGoal <= 0}
          onClick={() => store.saveSettings({ ...store.settings, ...plan, waterGoalMl: waterGoal, trainingBonusKcal: bonus })}
        >
          {changed ? 'Zapisz cele' : 'Cele zapisane'}
        </button>
      </section>

      <section className="section">
        <h2 className="label">Motyw</h2>
        <div className="segmented" role="group" aria-label="Motyw">
          {(
            [
              ['system', 'System'],
              ['light', 'Jasny'],
              ['dark', 'Ciemny'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={theme === value}
              onClick={() => {
                setTheme(value);
                setThemeState(value);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {theme === 'system' && (
          <p className="muted small" style={{ marginTop: 8 }}>
            Zgodnie z urządzeniem, obecnie {systemDark ? 'ciemny' : 'jasny'}.
          </p>
        )}
      </section>

      <section className="section">
        <h2 className="label">Dane</h2>
        <p className="muted small" style={{ marginBottom: 12 }}>
          Dziennik i produkty są zapisane tylko na tym urządzeniu. „Eksportuj” na iPhonie otwiera udostępnianie: wybierz „Zachowaj w
          Plikach”, np. w iCloud Drive.
        </p>
        <div className="row-actions">
          <button type="button" className="btn" onClick={() => void exportData()}>
            Eksportuj
          </button>
          <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
            Importuj
          </button>
        </div>
        <button
          type="button"
          className="btn btn-block"
          style={{ marginTop: 8 }}
          disabled={store.entries.length === 0}
          onClick={async () => {
            const result = await saveFile(
              new Blob([diaryCsv(store.entries)], { type: 'text/csv;charset=utf-8' }),
              datedFileName('dieta-dziennik', new Date(), 'csv'),
              'Dziennik diety',
            );
            if (result !== 'cancelled')
              setMessage({ kind: 'ok', text: 'Dziennik został zapisany jako plik CSV (do Excela lub Arkuszy Google).' });
          }}
        >
          Pobierz dziennik (CSV)
        </button>
        <p className="muted small" style={{ marginTop: 8 }}>
          Tu zapisujesz i wczytujesz samą dietę, także kopię ze starej aplikacji Jadłospis. Kopię wszystkiego (treningi, dietę i zdjęcia)
          zrobisz w Ustawieniach: zakładka Dziś, ikona w prawym górnym rogu.
        </p>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            const result = parseBackup(await file.text());
            if (result.ok) {
              setMessage(null);
              setFromCombined(result.combined ?? null);
              setPending(result.data);
            } else setMessage({ kind: 'error', text: result.error });
          }}
        />
        {message && (
          <p className={message.kind === 'error' ? 'note error' : 'note'} role="status" style={{ marginTop: 12 }}>
            {message.text}
          </p>
        )}
        <p className="muted small" style={{ marginTop: 16 }}>
          Dane produktów ze skanowanych kodów pochodzą z otwartej bazy Open Food Facts (openfoodfacts.org). Wysyłany jest tylko kod
          kreskowy.
        </p>
      </section>

      <Confirm
        open={pending !== null}
        onClose={() => setPending(null)}
        onConfirm={() =>
          pending &&
          void store.replaceAll(pending).then(
            () => {
              setPlan({ goalSets: pending.settings.goalSets, weekPlan: pending.settings.weekPlan });
              setWaterGoal(pending.settings.waterGoalMl);
              setBonus(pending.settings.trainingBonusKcal);
              setMessage({
                kind: 'ok',
                text: fromCombined?.withTraining
                  ? 'Dieta została zaimportowana. Żeby przywrócić z tego pliku także treningi, wczytaj go w Ustawieniach treningu.'
                  : 'Dane zostały zaimportowane.',
              });
            },
            () => setMessage({ kind: 'error', text: 'Nie udało się zapisać danych. Dotychczasowe dane są nienaruszone.' }),
          )
        }
        title="Zastąpić dane?"
        message={
          pending
            ? `Plik zawiera ${plural(pending.products.length, 'produkt', 'produkty', 'produktów')}, ${plural(pending.entries.length, 'wpis', 'wpisy', 'wpisów')} i ${plural(pending.weights.length, 'pomiar wagi', 'pomiary wagi', 'pomiarów wagi')}. Import zastąpi wszystko, co jest teraz w jadłospisie.`
            : ''
        }
        confirmLabel="Zastąp dane"
      />
    </main>
  );
}
