import { useRef, useState } from 'react';
import { Icon } from '../../ui/Icon';
import { Sheet } from '../../ui/Sheet';
import { recognizeLabel, type OcrProgress } from '../data/labelOcr';
import { readLabelPasses, trustworthy, type LabelReading } from '../domain/label';

const STAGE_TEXT: Record<OcrProgress['stage'], string> = {
  preparing: 'Przygotowuję zdjęcie…',
  loading: 'Wczytuję czytnik etykiet… Za pierwszym razem pobiera się on z internetu, potem działa offline.',
  reading: 'Czytam etykietę…',
};

/**
 * A button that takes a photo of a nutrition table (or one from the library), reads it on the phone and hands
 * over what was found together with the raw text. Shows progress while it works.
 */
export function LabelPhoto({
  label,
  className,
  onRead,
}: {
  label: string;
  className: string;
  onRead(reading: LabelReading, text: string): void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<OcrProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function read(file: File) {
    setError(null);
    setProgress({ stage: 'preparing' });
    try {
      // A second, slower reading only when the first one does not add up.
      const passes = await recognizeLabel(file, setProgress, (sofar) => trustworthy(readLabelPasses(sofar).reading));
      setProgress(null);
      const { reading, text } = readLabelPasses(passes);
      onRead(reading, text);
    } catch {
      setProgress(null);
      setError(
        navigator.onLine === false
          ? 'Czytnik etykiet trzeba raz pobrać z internetu. Połącz się i spróbuj jeszcze raz — potem będzie działał offline.'
          : 'Nie udało się odczytać zdjęcia. Spróbuj jeszcze raz albo wpisz wartości ręcznie.',
      );
    }
  }

  return (
    <>
      <button type="button" className={className} disabled={progress !== null} onClick={() => input.current?.click()}>
        <Icon name="camera" />
        {label}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void read(file);
        }}
      />
      {error && (
        <p className="note error" role="alert" style={{ marginTop: 10 }}>
          {error}
        </p>
      )}
      <Sheet open={progress !== null} onClose={() => undefined} title="Odczyt etykiety">
        {progress && (
          <div className="stack" role="status">
            <p>{progress.stage === 'reading' && (progress.pass ?? 1) > 1 ? 'Czytam jeszcze raz, inaczej…' : STAGE_TEXT[progress.stage]}</p>
            <div className="bar-track" aria-hidden="true">
              <span
                className="bar-fill"
                style={{ width: `${Math.round((progress.share ?? (progress.stage === 'preparing' ? 0.05 : 0.15)) * 100)}%` }}
              />
            </div>
            <p className="muted small">Najlepiej działa zdjęcie samej tabeli z bliska, prosto i bez odblasków.</p>
          </div>
        )}
      </Sheet>
    </>
  );
}

/**
 * A label that gives the values of a whole portion and not its weight (catering, ready meals): the values are
 * kept as if for 100 g, with a portion of exactly 100 g, so that adding one portion adds what the label says.
 */
export const WHOLE_PORTION = { name: 'cała porcja', grams: 100 };
export const PORTION_NOTE =
  'Etykieta podaje wartości dla całej porcji, bez jej wagi. Wpisałem je w pola „na 100 g” i dodałem porcję „cała porcja” = 100 g, więc 1 porcja to dokładnie to, co na etykiecie.';

/** "kcal, białko i tłuszcz" — what a reading found, for the notice on the check screen. */
export function foundList(reading: LabelReading): { found: string; missing: string } {
  const names: [keyof LabelReading['values'], string][] = [
    ['kcal', 'kcal'],
    ['protein', 'białko'],
    ['fat', 'tłuszcz'],
    ['carbs', 'węglowodany'],
    ['sugar', 'cukry'],
    ['fiber', 'błonnik'],
    ['salt', 'sól'],
  ];
  const join = (list: string[]) => (list.length <= 1 ? list.join('') : `${list.slice(0, -1).join(', ')} i ${list.at(-1)}`);
  const found = names.filter(([k]) => reading.values[k] !== undefined).map(([, n]) => n);
  const missing = names
    .slice(0, 4)
    .filter(([k]) => reading.values[k] === undefined)
    .map(([, n]) => n);
  return { found: join(found), missing: join(missing) };
}
