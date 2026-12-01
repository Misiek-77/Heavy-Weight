import { Component, useState, type ReactNode } from 'react';
import { buildFullBackup } from '../data/fullBackup';
import { createIdbRepository } from '../data/idbRepository';
import { createNutritionRepository } from '../nutrition/data/repository';
import { saveFile } from './saveFile';
import { datedFileName } from './fileName';

/**
 * Without this, one error while drawing leaves a blank page, and with it no way to reach the data. Here the
 * person gets a message and can still save everything to a file.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? <Rescue /> : this.props.children;
  }
}

/** Reads straight from storage: the app's own state may be what broke. */
async function rescueBackup(): Promise<string> {
  const training = createIdbRepository();
  const [data, photos, diet] = await Promise.all([
    training.loadAll(),
    training.listPhotos().catch(() => null),
    createNutritionRepository()
      .loadAll()
      .catch(() => null),
  ]);
  return buildFullBackup({ training: data, diet, photos, now: new Date().toISOString() });
}

function Rescue() {
  const [message, setMessage] = useState<string | null>(null);

  async function save() {
    try {
      const result = await saveFile(
        new Blob([await rescueBackup()], { type: 'application/json' }),
        datedFileName('trening-i-dieta-kopia', new Date(), 'json'),
        'Kopia zapasowa: wszystko',
      );
      if (result !== 'cancelled') setMessage('Kopia zapisana.');
    } catch {
      setMessage('Nie udało się odczytać danych do kopii.');
    }
  }

  return (
    <main className="screen" role="alert">
      <h1 className="title">Coś poszło nie tak</h1>
      <p className="subtitle">Ten ekran nie dał się wyświetlić. Twoje dane są nadal na urządzeniu. Najpierw zapisz kopię.</p>
      <div className="section stack">
        <button type="button" className="btn btn-primary btn-block" onClick={() => void save()}>
          Zapisz kopię wszystkiego
        </button>
        <button
          type="button"
          className="btn btn-block"
          onClick={() => {
            window.location.hash = '#/';
            window.location.reload();
          }}
        >
          Uruchom ponownie
        </button>
        {message && <p className="note">{message}</p>}
      </div>
    </main>
  );
}
