import { dayKey } from '@/core/dates';
import { MUSCLES, type Exercise, type MuscleId, type Session } from '@/validation/training';
import { summarize } from '@/modules/training/session';

/**
 * Statistics over completed sessions (V4). Pure functions with explicit `now`.
 * Rule: a value nobody recorded is `null` ("nicht erfasst"), never 0. Counts of
 * documented things (sessions, sets) are real zeros.
 */

export type Period = '7' | '30' | '90' | '365' | 'all' | 'custom';
export const PERIODS: readonly { id: Period; label: string }[] = [
  { id: '7', label: '7 Tage' },
  { id: '30', label: '30 Tage' },
  { id: '90', label: '90 Tage' },
  { id: '365', label: '1 Jahr' },
  { id: 'all', label: 'Gesamt' },
  { id: 'custom', label: 'Zeitraum' },
];

/** Inclusive range of local day keys; `from` null = since the first session. */
export interface Range {
  from: string | null;
  to: string;
}

const DAY = 86_400_000;
const atNoon = (key: string) => new Date(`${key}T12:00:00`);
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);

export function rangeFor(period: Period, now: Date, custom?: { from: string; to: string }): Range {
  const to = dayKey(now);
  if (period === 'all') return { from: null, to };
  if (period === 'custom') {
    if (!custom || !custom.from || !custom.to) return { from: to, to };
    return custom.from <= custom.to ? { from: custom.from, to: custom.to } : { from: custom.to, to: custom.from };
  }
  return { from: dayKey(addDays(now, -(Number(period) - 1))), to };
}

export const inRange = (s: Session, r: Range) => s.status === 'completed' && s.date <= r.to && (r.from === null || s.date >= r.from);

export function sessionsIn(sessions: readonly Session[], r: Range): Session[] {
  return sessions.filter((s) => inRange(s, r)).sort((a, b) => (a.startedAt < b.startedAt ? -1 : 1));
}

/** Number of days covered by the range (for "all": from the first session). */
export function rangeDays(r: Range, sessions: readonly Session[]): number {
  const from = r.from ?? [...sessions].map((s) => s.date).sort()[0] ?? r.to;
  return Math.max(1, Math.round((atNoon(r.to).getTime() - atNoon(from).getTime()) / DAY) + 1);
}

export interface Overview {
  sessions: number;
  activeDays: number;
  minutes: number | null;
  perWeek: number | null;
  sets: number;
  reps: number | null;
  holdSec: number | null;
  volumeKg: number | null;
  distanceKm: number | null;
  avgRpe: number | null;
  logged: number;
}

const sumOrNull = (vals: (number | null)[]) => {
  const v = vals.filter((x): x is number => x !== null);
  return v.length ? v.reduce((a, b) => a + b, 0) : null;
};

export function overview(sessions: readonly Session[], r: Range): Overview {
  const list = sessionsIn(sessions, r);
  const sums = list.map((s) => summarize(s, new Date(s.endedAt ?? s.startedAt).getTime()));
  const rpes = list.flatMap((s) => s.items.flatMap((i) => i.sets.filter((x) => x.done && x.rpe !== null).map((x) => x.rpe!)));
  const days = rangeDays(r, list);
  const dist = sumOrNull(sums.map((x) => x.distanceKm));
  return {
    sessions: list.length,
    activeDays: new Set(list.map((s) => s.date)).size,
    minutes: sumOrNull(sums.map((x) => x.durationMin)),
    // Frequency is only meaningful once at least a week is covered.
    perWeek: list.length && days >= 7 ? Math.round((list.length / days) * 7 * 10) / 10 : null,
    sets: sums.reduce((n, x) => n + x.setsDone, 0),
    reps: sumOrNull(sums.map((x) => x.totalReps)),
    holdSec: sumOrNull(sums.map((x) => x.totalHoldSec)),
    volumeKg: sumOrNull(sums.map((x) => x.volumeKg)),
    distanceKm: dist === null ? null : Math.round(dist * 100) / 100,
    avgRpe: rpes.length ? Math.round((rpes.reduce((a, b) => a + b, 0) / rpes.length) * 10) / 10 : null,
    logged: list.filter((s) => s.logged).length,
  };
}

/* ───────────── Time series ───────────── */

export interface Bucket {
  key: string;
  label: string;
  from: string;
  to: string;
}

const SHORT = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'numeric' });
const MONTH = new Intl.DateTimeFormat('de-DE', { month: 'short', year: '2-digit' });

/** Daily buckets up to 31 days, weekly (Mon–Sun) up to ~4 months, monthly beyond. */
export function buckets(r: Range, sessions: readonly Session[]): Bucket[] {
  const fromKey = r.from ?? [...sessions].filter((s) => s.status === 'completed').map((s) => s.date).sort()[0] ?? r.to;
  const start = atNoon(fromKey);
  const end = atNoon(r.to);
  const days = Math.round((end.getTime() - start.getTime()) / DAY) + 1;
  const out: Bucket[] = [];
  if (days <= 31) {
    for (let d = start; d <= end; d = addDays(d, 1)) out.push({ key: dayKey(d), label: SHORT.format(d), from: dayKey(d), to: dayKey(d) });
  } else if (days <= 126) {
    let d = addDays(start, -((start.getDay() + 6) % 7));
    while (d <= end) {
      const e = addDays(d, 6);
      out.push({ key: dayKey(d), label: SHORT.format(d), from: dayKey(d), to: dayKey(e) });
      d = addDays(d, 7);
    }
  } else {
    let d = new Date(start.getFullYear(), start.getMonth(), 1, 12);
    while (d <= end) {
      const e = new Date(d.getFullYear(), d.getMonth() + 1, 0, 12);
      out.push({ key: dayKey(d), label: MONTH.format(d), from: dayKey(d), to: dayKey(e) });
      d = new Date(d.getFullYear(), d.getMonth() + 1, 1, 12);
    }
  }
  return out;
}

export type SeriesMetric = 'sessions' | 'minutes' | 'sets';
export interface SeriesPoint {
  label: string;
  value: number | null;
}

export function series(sessions: readonly Session[], r: Range, metric: SeriesMetric): SeriesPoint[] {
  const list = sessionsIn(sessions, r);
  return buckets(r, list).map((b) => {
    const inB = list.filter((s) => s.date >= b.from && s.date <= b.to);
    if (metric === 'sessions') return { label: b.label, value: inB.length };
    const sums = inB.map((s) => summarize(s, new Date(s.endedAt ?? s.startedAt).getTime()));
    if (metric === 'sets') return { label: b.label, value: sums.reduce((n, x) => n + x.setsDone, 0) };
    // No training in a bucket = 0 minutes trained (documented), not missing data.
    return { label: b.label, value: inB.length ? (sumOrNull(sums.map((x) => x.durationMin)) ?? null) : 0 };
  });
}

/**
 * Session load (sRPE): average RPE × minutes, summed per bucket. Sessions
 * without RPE contribute nothing; a bucket with training but no RPE at all is
 * `null` (unknown) rather than 0.
 */
export function loadSeries(sessions: readonly Session[], r: Range): SeriesPoint[] {
  const list = sessionsIn(sessions, r);
  return buckets(r, list).map((b) => {
    const inB = list.filter((s) => s.date >= b.from && s.date <= b.to);
    const known = inB
      .map((s) => summarize(s, new Date(s.endedAt ?? s.startedAt).getTime()))
      .filter((x) => x.avgRpe !== null && x.durationMin !== null)
      .map((x) => x.avgRpe! * x.durationMin!);
    return { label: b.label, value: inB.length === 0 ? 0 : known.length ? Math.round(known.reduce((a, c) => a + c, 0)) : null };
  });
}

/* ───────────── Distributions ───────────── */

export interface MuscleShare {
  id: MuscleId;
  label: string;
  sets: number;
}

/** Completed sets per primary muscle (one set counts once for each primary muscle). */
export function muscleDistribution(sessions: readonly Session[], r: Range, index: Map<string, Exercise>): MuscleShare[] {
  const counts = new Map<MuscleId, number>();
  for (const s of sessionsIn(sessions, r))
    for (const it of s.items) {
      const ex = index.get(it.exerciseId);
      if (!ex) continue;
      const done = it.sets.filter((x) => x.done).length;
      if (!done) continue;
      for (const m of ex.primary) counts.set(m, (counts.get(m) ?? 0) + done);
    }
  return MUSCLES.filter((m) => counts.has(m.id))
    .map((m) => ({ id: m.id, label: m.label, sets: counts.get(m.id)! }))
    .sort((a, b) => b.sets - a.sets);
}

export interface ExerciseShare {
  exerciseId: string;
  name: string;
  sets: number;
  bestReps: number | null;
  bestHoldSec: number | null;
}

/** Exercises of one category (e.g. skills) with sets and best values in the range. */
export function exercisesByCategory(sessions: readonly Session[], r: Range, index: Map<string, Exercise>, category: Exercise['category']): ExerciseShare[] {
  const map = new Map<string, ExerciseShare>();
  for (const s of sessionsIn(sessions, r))
    for (const it of s.items) {
      if (index.get(it.exerciseId)?.category !== category) continue;
      const done = it.sets.filter((x) => x.done);
      if (!done.length) continue;
      const e = map.get(it.exerciseId) ?? { exerciseId: it.exerciseId, name: it.exerciseName, sets: 0, bestReps: null, bestHoldSec: null };
      e.sets += done.length;
      for (const x of done) {
        if (x.reps !== null) e.bestReps = Math.max(e.bestReps ?? 0, x.reps);
        if (x.seconds !== null) e.bestHoldSec = Math.max(e.bestHoldSec ?? 0, x.seconds);
      }
      map.set(it.exerciseId, e);
    }
  return [...map.values()].sort((a, b) => b.sets - a.sets);
}

export interface OutdoorStats {
  sessions: number;
  minutes: number | null;
  distanceKm: number | null;
}

/** Outdoor/endurance: sessions in outdoor mode or containing endurance exercises; distance from sets plus GPS/GPX tracks. */
export function outdoorStats(sessions: readonly Session[], r: Range, index: Map<string, Exercise>, trackKm: { date: string; km: number; sessionId: string | null }[]): OutdoorStats {
  const list = sessionsIn(sessions, r).filter((s) => s.mode === 'outdoor' || s.items.some((i) => index.get(i.exerciseId)?.category === 'endurance' && i.sets.some((x) => x.done)));
  const sums = list.map((s) => summarize(s, new Date(s.endedAt ?? s.startedAt).getTime()));
  const setKm = sumOrNull(sums.map((x) => x.distanceKm));
  const withSetKm = new Set(list.filter((_, i) => sums[i]!.distanceKm !== null).map((s) => s.id));
  // Avoid double counting: a track linked to a session that already has distances in its sets is ignored.
  const tracks = trackKm.filter((t) => t.date <= r.to && (r.from === null || t.date >= r.from) && !(t.sessionId && withSetKm.has(t.sessionId)));
  const km = setKm === null && !tracks.length ? null : (setKm ?? 0) + tracks.reduce((n, t) => n + t.km, 0);
  return { sessions: list.length, minutes: sumOrNull(sums.map((x) => x.durationMin)), distanceKm: km === null ? null : Math.round(km * 100) / 100 };
}

/* ───────────── Heatmap ───────────── */

export interface HeatDay {
  date: string;
  count: number;
  future: boolean;
}

/** 53 full weeks (Mon–Sun) ending with the current week. */
export function heatmap(sessions: readonly Session[], now: Date): HeatDay[][] {
  const counts = new Map<string, number>();
  for (const s of sessions) if (s.status === 'completed') counts.set(s.date, (counts.get(s.date) ?? 0) + 1);
  const today = dayKey(now);
  const monday = addDays(now, -((now.getDay() + 6) % 7));
  const first = addDays(monday, -52 * 7);
  const weeks: HeatDay[][] = [];
  for (let w = 0; w < 53; w++) {
    const week: HeatDay[] = [];
    for (let d = 0; d < 7; d++) {
      const key = dayKey(addDays(first, w * 7 + d));
      week.push({ date: key, count: counts.get(key) ?? 0, future: key > today });
    }
    weeks.push(week);
  }
  return weeks;
}
