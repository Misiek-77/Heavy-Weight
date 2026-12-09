import { useState } from 'react';
import { parseNumber } from '../domain/number';

interface NumberFieldProps {
  value: number;
  onChange(value: number): void;
  label: string;
  /** Whole numbers only (repetitions). */
  integer?: boolean;
}

const display = (value: number) => (value === 0 ? '' : String(value).replace('.', ','));

function parse(text: string, integer: boolean): number | null {
  if (text.trim() === '') return 0;
  const n = parseNumber(text);
  return n !== null && integer && !Number.isInteger(n) ? null : n;
}

/** Numeric input that accepts "62,5" and "62.5" and only reports valid, non-negative values. */
export function NumberField({ value, onChange, label, integer = false }: NumberFieldProps) {
  const [text, setText] = useState(() => display(value));
  // Follow changes made elsewhere, without clobbering what the person is typing (e.g. "62,"). Done while drawing,
  // the way React recommends for state that follows a prop, so the field never shows the old value for a frame.
  const [followed, setFollowed] = useState({ value, integer });
  if (followed.value !== value || followed.integer !== integer) {
    setFollowed({ value, integer });
    if (parse(text, integer) !== value) setText(display(value));
  }
  const parsed = parse(text, integer);

  return (
    <input
      className="num"
      type="text"
      inputMode={integer ? 'numeric' : 'decimal'}
      autoComplete="off"
      aria-label={label}
      aria-invalid={parsed === null}
      placeholder="0"
      value={text}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        setText(e.target.value);
        const next = parse(e.target.value, integer);
        if (next !== null && next !== value) onChange(next);
      }}
      onBlur={() => setText(display(value))}
    />
  );
}
