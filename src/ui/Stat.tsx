/** A number with its unit and a short label under it, as in the progress summaries. */
export function Stat({ value, unit, label }: { value: string | number; unit?: string; label: string }) {
  return (
    <div>
      <div className="stat-value">
        {value} {unit && <small>{unit}</small>}
      </div>
      <div className="stat-label">{label}</div>
    </div>
  );
}
