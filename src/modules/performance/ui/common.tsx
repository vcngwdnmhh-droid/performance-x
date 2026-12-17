/** Shared bits of the Performance Center UI. */

export const Loading = () => <div className="h-40 animate-pulse rounded-3xl bg-surface/60" aria-busy="true" aria-label="Lädt" />;

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string | undefined }) {
  return (
    <div className="min-w-0 rounded-xl bg-bg/40 p-3">
      <dt className="text-[0.7rem] text-faint">{label}</dt>
      <dd className="px-display mt-1 text-2xl break-words">{value}</dd>
      {sub && <dd className="text-xs text-muted">{sub}</dd>}
    </div>
  );
}

/** Minutes → "45 min" / "3 h 05 min"; null → "–" (not recorded). */
export function fmtMin(min: number | null): string {
  if (min === null) return '–';
  if (min < 1) return '< 1 min';
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
}

/** Seconds of holding → "45 s" / "12:30 min"; null → "–". */
export function fmtHold(sec: number | null): string {
  if (sec === null) return '–';
  if (sec < 60) return `${sec} s`;
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} min`;
}

export const fmtDay = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString('de-DE');
