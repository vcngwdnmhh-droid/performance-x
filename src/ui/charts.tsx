import { useEffect, useId, useRef } from 'react';

/**
 * Lean SVG charts (ADR-019). Every chart is a <figure> with a visual SVG
 * (aria-hidden) and a screen-reader table with the same numbers. `null`
 * means "nicht erfasst" and is drawn differently from 0.
 */

export interface ChartPoint {
  label: string;
  value: number | null;
}

const fmt = (v: number | null, unit = '') => (v === null ? 'nicht erfasst' : `${v.toLocaleString('de-DE')}${unit ? ` ${unit}` : ''}`);

function SrTable({ caption, rows, unit }: { caption: string; rows: ChartPoint[]; unit?: string }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            <th scope="row">{r.label}</th>
            <td>{fmt(r.value, unit)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Vertical bars; labels are thinned automatically. */
export function BarChart({ data, title, unit, height = 160 }: { data: ChartPoint[]; title: string; unit?: string; height?: number }) {
  const pid = useId().replace(/:/g, '');
  const W = 600;
  const H = height;
  const top = 8;
  const bottom = 22;
  const max = Math.max(1, ...data.map((d) => d.value ?? 0));
  const bw = W / Math.max(1, data.length);
  const every = Math.max(1, Math.ceil(data.length / 8));
  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" aria-hidden="true" preserveAspectRatio="none" style={{ height: H }}>
        <defs>
          <pattern id={`na-${pid}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--px-line-strong)" strokeWidth="2" />
          </pattern>
          <linearGradient id={`g-${pid}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--px-accent-2)" />
            <stop offset="1" stopColor="var(--px-accent)" />
          </linearGradient>
        </defs>
        <line x1="0" x2={W} y1={H - bottom} y2={H - bottom} stroke="var(--px-line-strong)" />
        {data.map((d, i) => {
          const x = i * bw + bw * 0.15;
          const w = bw * 0.7;
          if (d.value === null) return <rect key={i} x={x} y={top} width={w} height={H - bottom - top} fill={`url(#na-${pid})`} rx="3" />;
          const h = ((H - bottom - top) * d.value) / max;
          return <rect key={i} x={x} y={H - bottom - h} width={w} height={Math.max(d.value > 0 ? 2 : 0, h)} fill={`url(#g-${pid})`} rx="3" />;
        })}
        {data.map((d, i) =>
          i % every === 0 ? (
            <text key={`l${i}`} x={i * bw + bw / 2} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--px-faint)">
              {d.label}
            </text>
          ) : null,
        )}
      </svg>
      <figcaption className="mt-1 flex justify-between text-[0.7rem] text-faint">
        <span>
          max. {max.toLocaleString('de-DE')} {unit}
        </span>
        {data.some((d) => d.value === null) && <span>schraffiert = nicht erfasst</span>}
      </figcaption>
      <SrTable caption={title} rows={data} {...(unit ? { unit } : {})} />
    </figure>
  );
}

/** Horizontal bars for distributions (e.g. muscle groups). */
export function HBars({ data, title, unit, limit = 8 }: { data: { label: string; value: number }[]; title: string; unit?: string; limit?: number }) {
  const shown = data.slice(0, limit);
  const max = Math.max(1, ...shown.map((d) => d.value));
  return (
    <figure className="m-0">
      <ul className="flex flex-col gap-2" aria-hidden="true">
        {shown.map((d) => (
          <li key={d.label} className="grid grid-cols-[minmax(0,7rem)_1fr_auto] items-center gap-2 text-sm">
            <span className="truncate text-muted">{d.label}</span>
            <span className="h-2.5 overflow-hidden rounded-full bg-bg/60">
              <span className="block h-full rounded-full bg-gradient-to-r from-accent to-accent-2" style={{ width: `${(d.value / max) * 100}%` }} />
            </span>
            <span className="tabular-nums text-xs">{d.value.toLocaleString('de-DE')}</span>
          </li>
        ))}
      </ul>
      {data.length > limit && <figcaption className="mt-2 text-xs text-faint">+ {data.length - limit} weitere</figcaption>}
      <SrTable caption={title} rows={data} {...(unit ? { unit } : {})} />
    </figure>
  );
}

/** Line/area chart over numeric x (e.g. elevation over km). */
export function LineChart({ points, title, xUnit, yUnit, height = 140 }: { points: { x: number; y: number }[]; title: string; xUnit: string; yUnit: string; height?: number }) {
  const pid = useId().replace(/:/g, '');
  if (points.length < 2) return <p className="text-sm text-faint">Zu wenige Messpunkte für ein Diagramm.</p>;
  const W = 600;
  const H = height;
  const pad = 6;
  const minX = points[0]!.x;
  const maxX = points[points.length - 1]!.x || minX + 1;
  const ys = points.map((p) => p.y);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanY = maxY - minY || 1;
  const X = (x: number) => pad + ((x - minX) / (maxX - minX || 1)) * (W - 2 * pad);
  const Y = (y: number) => H - pad - ((y - minY) / spanY) * (H - 2 * pad);
  const line = points.map((p) => `${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
  const area = `${X(minX).toFixed(1)},${H - pad} ${line} ${X(points[points.length - 1]!.x).toFixed(1)},${H - pad}`;
  const sample = points.filter((_, i) => i % Math.max(1, Math.ceil(points.length / 12)) === 0);
  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" aria-hidden="true" preserveAspectRatio="none" style={{ height: H }}>
        <defs>
          <linearGradient id={`a-${pid}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--px-accent)" stopOpacity="0.45" />
            <stop offset="1" stopColor="var(--px-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={area} fill={`url(#a-${pid})`} />
        <polyline points={line} fill="none" stroke="var(--px-accent-2)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className="mt-1 flex justify-between text-[0.7rem] text-faint">
        <span>
          {Math.round(minY)}–{Math.round(maxY)} {yUnit}
        </span>
        <span>
          {maxX.toLocaleString('de-DE', { maximumFractionDigits: 1 })} {xUnit}
        </span>
      </figcaption>
      <SrTable caption={title} rows={sample.map((p) => ({ label: `${p.x.toLocaleString('de-DE', { maximumFractionDigits: 2 })} ${xUnit}`, value: Math.round(p.y) }))} unit={yUnit} />
    </figure>
  );
}

const HEAT = ['bg-bg/60', 'bg-accent/35', 'bg-accent/65', 'bg-accent'];

/** GitHub-style year heatmap: columns = weeks, rows = Mon–Sun. */
export function Heatmap({ weeks, title }: { weeks: { date: string; count: number; future: boolean }[][]; title: string }) {
  const days = weeks.flat().filter((d) => !d.future);
  const active = days.filter((d) => d.count > 0).length;
  const scroller = useRef<HTMLDivElement>(null);
  // Start at the current week (right edge) – the most relevant part on small screens.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [weeks.length]);
  return (
    <figure className="m-0">
      <div ref={scroller} className="overflow-x-auto pb-1" aria-hidden="true">
        <div className="grid w-max grid-flow-col grid-rows-7 gap-[3px]">
          {weeks.flat().map((d) => (
            <span key={d.date} title={`${new Date(`${d.date}T12:00:00`).toLocaleDateString('de-DE')}: ${d.count} Einheit(en)`} className={`size-[11px] rounded-[3px] ${d.future ? 'opacity-0' : HEAT[Math.min(3, d.count)]}`} />
          ))}
        </div>
      </div>
      <figcaption className="mt-2 flex flex-wrap items-center gap-3 text-xs text-faint">
        <span>
          {active} Trainingstage in 12 Monaten
        </span>
        <span className="flex items-center gap-1">
          weniger {HEAT.map((c) => <span key={c} className={`size-[10px] rounded-[2px] ${c}`} />)} mehr
        </span>
      </figcaption>
      <p className="sr-only">
        {title}: {active} Tage mit Training in den letzten 12 Monaten.
      </p>
    </figure>
  );
}

/** Small ring for goal progress; `null` shows an empty ring with a dash. */
export function MiniRing({ percent, label }: { percent: number | null; label: string }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex size-12 shrink-0 items-center justify-center" role="img" aria-label={label}>
      <svg viewBox="0 0 44 44" className="size-12 -rotate-90" aria-hidden="true">
        <circle cx="22" cy="22" r={r} fill="none" stroke="var(--px-line-strong)" strokeWidth="4" />
        {percent !== null && <circle cx="22" cy="22" r={r} fill="none" stroke="var(--px-accent-2)" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(c * percent) / 100} ${c}`} />}
      </svg>
      <span className="absolute text-[0.65rem] font-semibold tabular-nums">{percent === null ? '–' : `${percent}%`}</span>
    </span>
  );
}
