import { useMemo, useRef, useState } from 'react';
import { parseBackup, serializeBackup } from '../data/backup';
import { buildFullBackup, parsePhotos } from '../data/fullBackup';
import { historyCsv } from '../data/csv';
import { importHistoryCsv } from '../data/importCsv';
import type { AppData, Photo } from '../domain/types';
import { useStore } from '../state/store';
import { parseBackup as parseDietBackup } from '../nutrition/data/backup';
import type { NutritionData } from '../nutrition/domain/types';
import { useNutrition } from '../nutrition/state/nutritionContext';
import { WEIGHT_UNITS, type WeightUnit } from '../domain/types';
import { Header } from '../ui/Chrome';
import { plural } from '../ui/format';
import { saveFile, type SaveResult } from '../ui/saveFile';
import { Confirm, Sheet } from '../ui/Sheet';
import { datedFileName } from '../ui/fileName';
import { PreferenceSections } from './SettingsPreferences';

type Message = { kind: 'ok' | 'error'; text: string } | null;

/** A backup file ready to hand over, and what to note once it is saved. */
interface PreparedBackup {
  blob: Blob;
  name: string;
  title: string;
  /** When it was made, remembered as the last backup. */
  at: string;
  withDiet: boolean;
  /** Parts that could not be read and are missing from the file ("diety", "zdjęć"), or ''. */
  missing: string;
}

export function SettingsScreen() {
  const store = useStore();
  const diet = useNutrition();
  /** What a backup file being imported would restore: workouts, the diet diary, or both (a full backup). */
  const [pending, setPending] = useState<{ training?: AppData; diet?: NutritionData; photos?: Photo[] } | null>(null);
  const [message, setMessage] = useState<Message>(null);
  /** A backup whose share sheet iOS refused (too long after the tap): one more tap shares it right away. */
  const [readyBackup, setReadyBackup] = useState<PreparedBackup | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const csvInput = useRef<HTMLInputElement>(null);
  /** A Strong or Hevy export waiting for confirmation, and the unit its weights are in (Strong does not say). */
  const [csvText, setCsvText] = useState<string | null>(null);
  const [csvUnit, setCsvUnit] = useState<WeightUnit>(store.settings.unit);
  // Parsed once per file and unit, not on every redraw of the screen: a long history takes a while, and every
  // parse makes new ids.
  const csvImport = useMemo(
    () => (csvText === null ? null : importHistoryCsv(csvText, store, csvUnit, new Date().toISOString())),
    [csvText, store, csvUnit],
  );

  const finishedCount = store.workouts.filter((w) => w.finishedAt).length;

  async function exportData(both = false) {
    let backup: PreparedBackup;
    try {
      backup = await prepareBackup(both);
    } catch {
      setMessage({ kind: 'error', text: 'Nie udało się przygotować kopii zapasowej. Spróbuj jeszcze raz.' });
      return;
    }
    await deliverBackup(backup);
  }

  /** The backup file, built from what is stored now; reading the photos for a full backup takes a while. */
  async function prepareBackup(both: boolean): Promise<PreparedBackup> {
    const { exercises, plans, workouts, measurements, goals, settings } = store;
    const now = new Date();
    const data = { exercises, plans, workouts, measurements, goals, settings };
    const at = now.toISOString();
    const { products, entries, weights, water } = diet;
    const withDiet = both && !diet.unavailable;
    let text: string;
    /** Photos are only in the full backup; null when they could not be read. */
    let photos: Photo[] | null = null;
    if (both) {
      photos = await store.photos.list().catch(() => null);
      text = await buildFullBackup({
        training: data,
        diet: withDiet ? { products, entries, weights, water, settings: diet.settings } : null,
        photos,
        now: at,
      });
    } else text = serializeBackup(data, at);
    return {
      blob: new Blob([text], { type: 'application/json' }),
      name: datedFileName(`${both ? 'trening-i-dieta' : 'trening'}-kopia`, now, 'json'),
      title: both ? 'Kopia zapasowa: treningi i dieta' : 'Kopia zapasowa treningów',
      at,
      withDiet,
      missing: both ? [!withDiet && 'diety', photos === null && 'zdjęć'].filter(Boolean).join(' ani ') : '',
    };
  }

  /** Hands the ready file over; when iOS refuses the share sheet after the slow preparation, offers a button for it. */
  async function deliverBackup(backup: PreparedBackup) {
    setReadyBackup(null);
    let result: SaveResult;
    try {
      result = await saveFile(backup.blob, backup.name, backup.title, { retryOnTap: true });
    } catch {
      setMessage({ kind: 'error', text: 'Nie udało się zapisać kopii zapasowej. Spróbuj jeszcze raz.' });
      return;
    }
    if (result === 'blocked') {
      setReadyBackup(backup);
      setMessage({ kind: 'ok', text: 'Kopia zapasowa jest gotowa. Dotknij „Udostępnij kopię”, aby ją zapisać.' });
      return;
    }
    if (result === 'cancelled') return;
    // Remembered so the backup reminder knows the data is safe for a while.
    const { backupSnoozedUntil: _snooze, ...rest } = store.settings;
    store.saveSettings({ ...rest, lastBackupAt: backup.at });
    if (backup.withDiet) diet.saveSettings({ ...diet.settings, lastBackupAt: backup.at });
    const done = result === 'shared' ? 'Kopia zapasowa została zapisana.' : 'Kopia zapasowa została pobrana.';
    setMessage(
      backup.missing
        ? { kind: 'error', text: `${done} Uwaga: nie udało się odczytać ${backup.missing}, więc nie ma ich w pliku.` }
        : { kind: 'ok', text: done },
    );
  }

  async function exportCsv() {
    try {
      await writeCsv();
    } catch {
      setMessage({ kind: 'error', text: 'Nie udało się zapisać historii jako CSV. Spróbuj jeszcze raz.' });
    }
  }

  async function writeCsv() {
    const csv = historyCsv(store.workouts, store.exercises, store.settings.unit);
    const result = await saveFile(
      new Blob([csv], { type: 'text/csv;charset=utf-8' }),
      datedFileName('trening-historia', new Date(), 'csv'),
      'Historia treningów',
    );
    if (result !== 'cancelled') setMessage({ kind: 'ok', text: 'Historia została zapisana jako plik CSV.' });
  }

  async function readFile(file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    const result = parseBackup(text);
    // A full backup restores the diet too; a diet-only backup (also from the old Jadłospis app) only the diet.
    const dietResult = !result.ok || result.combined?.withNutrition ? parseDietBackup(text) : null;
    const dietData = dietResult?.ok ? dietResult.data : undefined;
    const photoResult = parsePhotos(text);
    const photos = photoResult.ok ? photoResult.photos : undefined;
    if (result.ok || dietData) {
      // A full backup whose diet part cannot be read: the workouts are still offered, with a word about it.
      setMessage(
        result.ok && result.combined?.withNutrition && !dietData && dietResult && !dietResult.ok
          ? { kind: 'error', text: `Część z dietą jest uszkodzona i nie zostanie zaimportowana: ${dietResult.error}` }
          : !photoResult.ok
            ? { kind: 'error', text: `${photoResult.error} Obecne zdjęcia zostaną bez zmian.` }
            : null,
      );
      setPending({
        ...(result.ok ? { training: result.data } : {}),
        ...(dietData ? { diet: dietData } : {}),
        ...(photos ? { photos } : {}),
      });
    } else {
      setMessage({ kind: 'error', text: result.ok ? 'Nie udało się odczytać pliku.' : result.error });
    }
  }

  async function importData(data: { training?: AppData; diet?: NutritionData; photos?: Photo[] }) {
    // Each part is replaced in one step of its own, so a failure leaves that part as it was.
    let trainingDone = false;
    try {
      if (data.training) {
        await store.replaceAll(data.training);
        trainingDone = true;
      }
      if (data.diet) await diet.replaceAll(data.diet);
      if (data.photos) {
        try {
          await store.photos.replace(data.photos);
        } catch {
          setMessage({
            kind: 'error',
            text: 'Dane zostały zaimportowane, ale zdjęć nie udało się zapisać. Dotychczasowe zdjęcia są nienaruszone.',
          });
          return;
        }
      }
      setMessage({
        kind: 'ok',
        text:
          data.training && data.diet
            ? 'Treningi i dieta zostały zaimportowane.'
            : data.diet
              ? 'Dieta została zaimportowana.'
              : 'Dane zostały zaimportowane.',
      });
    } catch {
      setMessage({
        kind: 'error',
        text: trainingDone
          ? 'Treningi zostały zaimportowane, ale diety nie udało się zapisać. Dotychczasowa dieta jest nienaruszona.'
          : 'Nie udało się zapisać importowanych danych. Dotychczasowe dane są nienaruszone.',
      });
    }
  }

  return (
    <main className="screen">
      <Header back="/" />
      <h1 className="title">Ustawienia</h1>

      <PreferenceSections />

      <section className="section">
        <h2 className="label">Dane</h2>
        <p className="muted small" style={{ marginBottom: 12 }}>
          Wszystko jest zapisane tylko na tym urządzeniu. Na iPhonie „Eksportuj” otwiera udostępnianie: wybierz „Zachowaj w Plikach” i
          iCloud Drive, a kopia będzie bezpieczna nawet po utracie telefonu.
        </p>
        <div className="row-actions">
          <button type="button" className="btn" onClick={() => void exportData()}>
            Eksportuj
          </button>
          <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
            Importuj
          </button>
        </div>
        <button type="button" className="btn btn-block" style={{ marginTop: 8 }} onClick={() => void exportData(true)}>
          Eksportuj wszystko
        </button>
        <p className="muted small" style={{ marginTop: 8 }}>
          Jeden plik z treningami, dietą i zdjęciami sylwetki. „Importuj” przywraca z niego wszystko. Wczytuje też kopię ze starej aplikacji
          Jadłospis.
        </p>
        <p className="muted small" style={{ margin: '16px 0 12px' }}>
          Historię treningów możesz też pobrać jako arkusz (CSV) do Excela lub Arkuszy Google. To tylko odczyt, nie zastępuje kopii
          zapasowej.
        </p>
        <button type="button" className="btn" disabled={finishedCount === 0} onClick={() => void exportCsv()}>
          Pobierz historię (CSV)
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            void readFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        {message && (
          <p className={message.kind === 'error' ? 'note error' : 'note'} role="status" style={{ marginTop: 12 }}>
            {message.text}
          </p>
        )}
        {readyBackup && (
          <button
            type="button"
            className="btn btn-primary btn-block"
            style={{ marginTop: 8 }}
            onClick={() => void deliverBackup(readyBackup)}
          >
            Udostępnij kopię
          </button>
        )}
      </section>

      <section className="section">
        <h2 className="label">Z innej aplikacji</h2>
        <p className="muted small" style={{ marginBottom: 12 }}>
          Przenieś historię ze Strong albo Hevy: w tamtej aplikacji wyeksportuj dane do pliku CSV i wybierz go tutaj. Treningi zostaną
          dodane do obecnych, a ćwiczenia dopasowane po nazwie.
        </p>
        <button type="button" className="btn" onClick={() => csvInput.current?.click()}>
          Importuj ze Strong lub Hevy
        </button>
        <input
          ref={csvInput}
          type="file"
          accept="text/csv,.csv"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void file.text().then(setCsvText);
          }}
        />
      </section>

      <Sheet open={csvText !== null} onClose={() => setCsvText(null)} title="Import historii">
        {csvImport && !csvImport.ok && (
          <div className="stack">
            <p className="note error">{csvImport.error}</p>
            <button type="button" className="btn btn-block" onClick={() => setCsvText(null)}>
              Zamknij
            </button>
          </div>
        )}
        {csvImport?.ok && (
          <div className="stack">
            <p>
              Plik z aplikacji <strong>{csvImport.value.source === 'strong' ? 'Strong' : 'Hevy'}</strong>:{' '}
              {plural(csvImport.value.workouts.length, 'trening', 'treningi', 'treningów')} do dodania
              {csvImport.value.newExercises.length > 0 &&
                `, w tym ${plural(csvImport.value.newExercises.length, 'nowe ćwiczenie', 'nowe ćwiczenia', 'nowych ćwiczeń')}`}
              .
            </p>
            {csvImport.value.skipped > 0 && (
              <p className="muted small">
                {plural(csvImport.value.skipped, 'trening jest', 'treningi są', 'treningów jest')} już w aplikacji i zostanie pominięte.
              </p>
            )}
            {csvImport.value.droppedSets > 0 && (
              <p className="note error">
                Pominięte serie bez powtórzeń i czasu (np. sam dystans): {csvImport.value.droppedSets} —{' '}
                {csvImport.value.droppedExercises.join(', ')}.
              </p>
            )}
            {csvImport.value.newExercises.length > 0 && (
              <p className="muted small">
                Nowe ćwiczenia trafią do Twoich jako „inne”: {csvImport.value.newExercises.map((e) => e.name).join(', ')}. Partię mięśni
                możesz potem zmienić w ich edycji.
              </p>
            )}
            {csvImport.value.source === 'strong' && (
              <div>
                <span className="label">Ciężary w pliku są w</span>
                <div className="segmented" role="group" aria-label="Jednostka w pliku" style={{ marginTop: 8 }}>
                  {WEIGHT_UNITS.map((u) => (
                    <button key={u} type="button" aria-pressed={csvUnit === u} onClick={() => setCsvUnit(u)}>
                      {u === 'kg' ? 'Kilogramach' : 'Funtach'}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="row-actions">
              <button type="button" className="btn" onClick={() => setCsvText(null)}>
                Anuluj
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={csvImport.value.workouts.length === 0}
                onClick={() => {
                  store.addImported(csvImport.value.newExercises, csvImport.value.workouts);
                  setMessage({
                    kind: 'ok',
                    text: `Dodano ${plural(csvImport.value.workouts.length, 'trening', 'treningi', 'treningów')}.`,
                  });
                  setCsvText(null);
                }}
              >
                Dodaj
              </button>
            </div>
          </div>
        )}
      </Sheet>

      <Confirm
        open={pending !== null}
        onClose={() => setPending(null)}
        onConfirm={() => pending && void importData(pending)}
        title="Zastąpić dane?"
        message={
          pending
            ? [
                pending.training &&
                  `${plural(pending.training.workouts.length, 'trening', 'treningi', 'treningów')} i ${plural(pending.training.plans.length, 'plan', 'plany', 'planów')}`,
                pending.diet &&
                  `${plural(pending.diet.entries.length, 'wpis', 'wpisy', 'wpisów')} diety i ${plural(pending.diet.products.length, 'produkt', 'produkty', 'produktów')}`,
                pending.photos && plural(pending.photos.length, 'zdjęcie', 'zdjęcia', 'zdjęć'),
              ]
                .filter(Boolean)
                .join(', ')
                .replace(/^/, 'Plik zawiera ') +
              `. Import zastąpi ${pending.training && pending.diet ? 'wszystkie treningi i całą dietę' : pending.diet ? 'całą dietę' : 'wszystkie treningi'} zapisane teraz w aplikacji${pending.photos ? ', a także zdjęcia sylwetki' : ''}.`
            : ''
        }
        confirmLabel="Zastąp dane"
      />
    </main>
  );
}
