import { dayKey } from '@/core/dates';
import type { Exercise, Session } from '@/validation/training';
import { summarize } from '@/modules/training/session';
import { muscleDistribution, overview, type Overview, type Range } from './stats';
import type { RecordBook, RecordEvent } from './records';

/** Performance Wrapped: a review of a week, month or year – only real data. */

export type WrapKind = 'week' | 'month' | 'year';
export const WRAP_KINDS: readonly { id: WrapKind; label: string }[] = [
  { id: 'week', label: 'Woche' },
  { id: 'month', label: 'Monat' },
  { id: 'year', label: 'Jahr' },
];

export interface WrapPeriod {
  kind: WrapKind;
  range: Range & { from: string };
  label: string;
  /** Anchor date of the period (used for navigation). */
  anchor: string;
}

const noon = (y: number, m: number, d: number) => new Date(y, m, d, 12);

export function wrapPeriod(kind: WrapKind, anchor: Date): WrapPeriod {
  const y = anchor.getFullYear();
  const m = anchor.getMonth();
  if (kind === 'year') return { kind, range: { from: `${y}-01-01`, to: `${y}-12-31` }, label: `Jahr ${y}`, anchor: dayKey(noon(y, 0, 1)) };
  if (kind === 'month') {
    const from = noon(y, m, 1);
    const to = noon(y, m + 1, 0);
    return { kind, range: { from: dayKey(from), to: dayKey(to) }, label: new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' }).format(from), anchor: dayKey(from) };
  }
  const mon = noon(y, m, anchor.getDate() - ((anchor.getDay() + 6) % 7));
  const sun = noon(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
  const f = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'short' });
  return { kind, range: { from: dayKey(mon), to: dayKey(sun) }, label: `Woche ${f.format(mon)} – ${f.format(sun)}`, anchor: dayKey(mon) };
}

export function shiftPeriod(p: WrapPeriod, dir: -1 | 1): WrapPeriod {
  const a = new Date(`${p.anchor}T12:00:00`);
  if (p.kind === 'year') return wrapPeriod('year', noon(a.getFullYear() + dir, 0, 1));
  if (p.kind === 'month') return wrapPeriod('month', noon(a.getFullYear(), a.getMonth() + dir, 1));
  return wrapPeriod('week', noon(a.getFullYear(), a.getMonth(), a.getDate() + dir * 7));
}

export interface Wrapped {
  period: WrapPeriod;
  stats: Overview;
  longest: { name: string; minutes: number; date: string } | null;
  topExercises: { name: string; sets: number }[];
  topMuscle: { label: string; sets: number } | null;
  records: RecordEvent[];
  /** Previous period for comparison – null when it had no training (no fake comparisons). */
  previous: Overview | null;
  /** The period is not over yet. */
  running: boolean;
}

export function buildWrapped(sessions: readonly Session[], index: Map<string, Exercise>, book: RecordBook, period: WrapPeriod, now: Date): Wrapped {
  const r = period.range;
  const stats = overview(sessions, r);
  const list = sessions.filter((s) => s.status === 'completed' && s.date >= r.from && s.date <= r.to);
  let longest: Wrapped['longest'] = null;
  const perExercise = new Map<string, { name: string; sets: number }>();
  for (const s of list) {
    const min = summarize(s, new Date(s.endedAt ?? s.startedAt).getTime()).durationMin;
    if (min !== null && (!longest || min > longest.minutes)) longest = { name: s.name, minutes: min, date: s.date };
    for (const it of s.items) {
      const done = it.sets.filter((x) => x.done).length;
      if (!done) continue;
      const e = perExercise.get(it.exerciseId) ?? { name: it.exerciseName, sets: 0 };
      e.sets += done;
      perExercise.set(it.exerciseId, e);
    }
  }
  const muscles = muscleDistribution(sessions, r, index);
  const prevPeriod = shiftPeriod(period, -1);
  const prev = overview(sessions, prevPeriod.range);
  return {
    period,
    stats,
    longest,
    topExercises: [...perExercise.values()].sort((a, b) => b.sets - a.sets).slice(0, 3),
    topMuscle: muscles[0] ? { label: muscles[0].label, sets: muscles[0].sets } : null,
    records: book.history.filter((e) => !e.first && e.date >= r.from && e.date <= r.to),
    previous: prev.sessions > 0 ? prev : null,
    running: dayKey(now) <= r.to && dayKey(now) >= r.from,
  };
}
