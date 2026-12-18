import type { HealthCategory, HealthMetric } from '@/validation/health';

/**
 * Health aggregation (ADR-035/036). Pure and DOM-free so it runs in the Web
 * Worker and in unit tests. Raw samples go in, daily values, sleep nights and
 * workouts come out. Nothing is stored here.
 */

export interface LocalTime {
  /** "YYYY-MM-DD HH:MM" as shown on the device that recorded it. */
  local: string;
  date: string;
  hour: number;
  /** Absolute time (epoch ms) for durations/overlaps. */
  ms: number;
}

/** Parses Apple's "2024-01-01 08:00:00 +0100" and ISO "2024-01-01T08:00:00+01:00"/"…Z". */
export function parseHealthDate(s: string): LocalTime | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?\s*(Z|[+-]\d{2}:?\d{2})?$/.exec(s.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi, se, tz] = m;
  let offsetMin = 0;
  if (tz && tz !== 'Z') {
    const sign = tz.startsWith('-') ? -1 : 1;
    const digits = tz.slice(1).replace(':', '');
    offsetMin = sign * (Number(digits.slice(0, 2)) * 60 + Number(digits.slice(2, 4)));
  }
  const utc = Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(se ?? 0)) - offsetMin * 60_000;
  if (!Number.isFinite(utc)) return null;
  return { local: `${y}-${mo}-${d} ${h}:${mi}`, date: `${y}-${mo}-${d}`, hour: Number(h), ms: utc };
}

/** Local wall-clock helpers based on an existing local time (keeps the recording time zone). */
function shiftLocal(base: LocalTime, deltaMs: number): LocalTime {
  // Interpret the local string as UTC to do calendar arithmetic without the device time zone.
  const [d, t] = base.local.split(' ') as [string, string];
  const asUtc = Date.parse(`${d}T${t}:00Z`) + deltaMs;
  const x = new Date(asUtc);
  const p = (n: number) => String(n).padStart(2, '0');
  const date = `${x.getUTCFullYear()}-${p(x.getUTCMonth() + 1)}-${p(x.getUTCDate())}`;
  return { local: `${date} ${p(x.getUTCHours())}:${p(x.getUTCMinutes())}`, date, hour: x.getUTCHours(), ms: base.ms + deltaMs };
}

export type SleepKind = 'inBed' | 'asleep' | 'core' | 'deep' | 'rem' | 'awake';

export interface SleepSample {
  start: LocalTime;
  end: LocalTime;
  kind: SleepKind;
  source: string;
}

export interface WorkoutSample {
  type: string;
  start: LocalTime;
  end: LocalTime;
  durationMin: number;
  distanceKm: number | null;
  source: string;
  routePath: string | null;
}

export interface DayValue {
  metric: HealthMetric;
  date: string;
  value: number;
  min: number | null;
  max: number | null;
  count: number;
  sources: string[];
}

export interface NightValue {
  date: string;
  start: string;
  end: string;
  asleepMin: number;
  inBedMin: number | null;
  awakeMin: number | null;
  stages: { core: number; deep: number; rem: number } | null;
  source: string;
}

export interface AggregateResult {
  days: DayValue[];
  nights: NightValue[];
  workouts: (WorkoutSample & { key: string; label: string })[];
  /** Samples seen per category (for the preview). */
  counts: Record<HealthCategory, number>;
  from: string | null;
  to: string | null;
  sources: string[];
  ignored: number;
}

const isWatch = (source: string) => /watch/i.test(source);

/** Source priority: Apple Watch before iPhone before others (ADR-035). */
const sourceRank = (s: string) => (isWatch(s) ? 0 : /iphone/i.test(s) ? 1 : 2);

export class HealthAggregator {
  private hourly = new Map<string, number>(); // metric|date|hour|source → sum
  private hr = new Map<string, { sum: number; n: number; min: number; max: number; sources: Set<string> }>();
  private daily = new Map<string, { values: number[]; source: string }[]>(); // metric|date → per source
  private sleep: SleepSample[] = [];
  private workouts: WorkoutSample[] = [];
  private sourceSet = new Set<string>();
  counts: Record<HealthCategory, number> = { sleep: 0, restingHr: 0, hrv: 0, heartRate: 0, steps: 0, distance: 0, workouts: 0 };
  ignored = 0;
  private minDate: string | null = null;
  private maxDate: string | null = null;

  private seen(date: string, source: string) {
    this.sourceSet.add(source);
    if (!this.minDate || date < this.minDate) this.minDate = date;
    if (!this.maxDate || date > this.maxDate) this.maxDate = date;
  }

  addQuantity(metric: HealthMetric, start: LocalTime, value: number, source: string) {
    if (!Number.isFinite(value) || value < 0) {
      this.ignored++;
      return;
    }
    this.seen(start.date, source);
    this.counts[metric]++;
    if (metric === 'steps' || metric === 'distance') {
      const k = `${metric}|${start.date}|${start.hour}|${source}`;
      this.hourly.set(k, (this.hourly.get(k) ?? 0) + value);
    } else if (metric === 'heartRate') {
      const h = this.hr.get(start.date) ?? { sum: 0, n: 0, min: Infinity, max: 0, sources: new Set<string>() };
      h.sum += value;
      h.n++;
      h.min = Math.min(h.min, value);
      h.max = Math.max(h.max, value);
      h.sources.add(source);
      this.hr.set(start.date, h);
    } else {
      const k = `${metric}|${start.date}`;
      const list = this.daily.get(k) ?? [];
      const entry = list.find((x) => x.source === source);
      if (entry) entry.values.push(value);
      else list.push({ values: [value], source });
      this.daily.set(k, list);
    }
  }

  addSleep(s: SleepSample) {
    if (s.end.ms <= s.start.ms || s.end.ms - s.start.ms > 24 * 3_600_000) {
      this.ignored++;
      return;
    }
    this.seen(s.end.date, s.source);
    this.counts.sleep++;
    this.sleep.push(s);
  }

  addWorkout(w: WorkoutSample) {
    if (w.end.ms < w.start.ms) {
      this.ignored++;
      return;
    }
    this.seen(w.start.date, w.source);
    this.counts.workouts++;
    this.workouts.push(w);
  }

  ignore() {
    this.ignored++;
  }

  result(): AggregateResult {
    const days: DayValue[] = [];
    // Sums: per hour the highest-value source counts (Watch and iPhone overlap).
    const perHour = new Map<string, { value: number; source: string }>();
    for (const [k, v] of this.hourly) {
      const [metric, date, hour, source] = k.split('|') as [HealthMetric, string, string, string];
      const hk = `${metric}|${date}|${hour}`;
      const cur = perHour.get(hk);
      if (!cur || v > cur.value || (v === cur.value && sourceRank(source) < sourceRank(cur.source))) perHour.set(hk, { value: v, source });
    }
    const sums = new Map<string, { value: number; sources: Set<string>; n: number }>();
    for (const [hk, v] of perHour) {
      const [metric, date] = hk.split('|') as [HealthMetric, string];
      const k = `${metric}|${date}`;
      const s = sums.get(k) ?? { value: 0, sources: new Set<string>(), n: 0 };
      s.value += v.value;
      s.sources.add(v.source);
      s.n++;
      sums.set(k, s);
    }
    for (const [k, s] of sums) {
      const [metric, date] = k.split('|') as [HealthMetric, string];
      days.push({ metric, date, value: metric === 'distance' ? Math.round(s.value * 100) / 100 : Math.round(s.value), min: null, max: null, count: s.n, sources: [...s.sources].slice(0, 10) });
    }
    for (const [date, h] of this.hr) days.push({ metric: 'heartRate', date, value: Math.round(h.sum / h.n), min: Math.round(h.min), max: Math.round(h.max), count: h.n, sources: [...h.sources].slice(0, 10) });
    for (const [k, list] of this.daily) {
      const [metric, date] = k.split('|') as [HealthMetric, string];
      const best = [...list].sort((a, b) => sourceRank(a.source) - sourceRank(b.source))[0]!;
      const avg = best.values.reduce((a, b) => a + b, 0) / best.values.length;
      days.push({ metric, date, value: Math.round(avg * 10) / 10, min: Math.round(Math.min(...best.values) * 10) / 10, max: Math.round(Math.max(...best.values) * 10) / 10, count: best.values.length, sources: [best.source] });
    }
    return {
      days: days.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.metric < b.metric ? -1 : 1)),
      nights: buildNights(this.sleep),
      workouts: this.workouts.map((w) => ({ ...w, key: `${w.type}|${w.start.local}|${w.source}`.slice(0, 200), label: workoutLabel(w.type) })),
      counts: this.counts,
      from: this.minDate,
      to: this.maxDate,
      sources: [...this.sourceSet].slice(0, 30),
      ignored: this.ignored,
    };
  }
}

/* ───────────── Sleep nights (ADR-036) ───────────── */

const NIGHT_GAP_MS = 3 * 3_600_000;
const asleepKinds: SleepKind[] = ['asleep', 'core', 'deep', 'rem'];

function mergeMinutes(list: { s: number; e: number }[]): number {
  const sorted = [...list].sort((a, b) => a.s - b.s);
  let total = 0;
  let cur: { s: number; e: number } | null = null;
  for (const x of sorted) {
    if (!cur || x.s > cur.e) {
      if (cur) total += cur.e - cur.s;
      cur = { ...x };
    } else cur.e = Math.max(cur.e, x.e);
  }
  if (cur) total += cur.e - cur.s;
  return Math.round(total / 60_000);
}

/** Night key: a sleep ending at 07:00 on day D belongs to night D; evening sleep ending 23:30 belongs to D+1. */
export const nightKey = (end: LocalTime) => shiftLocal(end, -18 * 3_600_000 + 24 * 3_600_000).date;

export function buildNights(samples: readonly SleepSample[]): NightValue[] {
  const byNight = new Map<string, SleepSample[]>();
  for (const s of samples) {
    const k = nightKey(s.end);
    byNight.set(k, [...(byNight.get(k) ?? []), s]);
  }
  const out: NightValue[] = [];
  for (const [date, list] of byNight) {
    // Main sleep = the largest cluster (naps separated by > 3 h are dropped).
    const sorted = [...list].sort((a, b) => a.start.ms - b.start.ms);
    const clusters: SleepSample[][] = [];
    let lastEnd = -Infinity;
    for (const s of sorted) {
      if (!clusters.length || s.start.ms - lastEnd > NIGHT_GAP_MS) clusters.push([]);
      clusters.at(-1)!.push(s);
      lastEnd = Math.max(lastEnd, s.end.ms);
    }
    const main = clusters.map((c) => ({ c, span: Math.max(...c.map((x) => x.end.ms)) - Math.min(...c.map((x) => x.start.ms)) })).sort((a, b) => b.span - a.span)[0]!.c;
    // Prefer a source with stages (watch), else the source with the most asleep time.
    const bySource = new Map<string, SleepSample[]>();
    for (const s of main) bySource.set(s.source, [...(bySource.get(s.source) ?? []), s]);
    const ranked = [...bySource.entries()].map(([source, l]) => ({
      source,
      l,
      stages: l.some((x) => x.kind === 'core' || x.kind === 'deep' || x.kind === 'rem'),
      asleep: mergeMinutes(l.filter((x) => asleepKinds.includes(x.kind)).map((x) => ({ s: x.start.ms, e: x.end.ms }))),
    }));
    const pick = ranked.sort((a, b) => Number(b.stages) - Number(a.stages) || b.asleep - a.asleep || sourceRank(a.source) - sourceRank(b.source))[0]!;
    const asleepSamples = pick.l.filter((x) => asleepKinds.includes(x.kind));
    if (!asleepSamples.length) continue; // only "in bed" → no sleep measured
    const inBed = main.filter((x) => x.kind === 'inBed');
    const awake = pick.l.filter((x) => x.kind === 'awake');
    const sum = (k: SleepKind) => mergeMinutes(pick.l.filter((x) => x.kind === k).map((x) => ({ s: x.start.ms, e: x.end.ms })));
    const first = asleepSamples.reduce((a, b) => (b.start.ms < a.start.ms ? b : a));
    const last = asleepSamples.reduce((a, b) => (b.end.ms > a.end.ms ? b : a));
    out.push({
      date,
      start: first.start.local,
      end: last.end.local,
      asleepMin: pick.asleep,
      inBedMin: inBed.length ? mergeMinutes(inBed.map((x) => ({ s: x.start.ms, e: x.end.ms }))) : null,
      awakeMin: awake.length ? sum('awake') : null,
      stages: pick.stages ? { core: sum('core'), deep: sum('deep'), rem: sum('rem') } : null,
      source: pick.source,
    });
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : 1));
}

/* ───────────── Labels ───────────── */

const WORKOUT_LABELS: Record<string, string> = {
  HKWorkoutActivityTypeRunning: 'Laufen',
  HKWorkoutActivityTypeWalking: 'Gehen',
  HKWorkoutActivityTypeCycling: 'Radfahren',
  HKWorkoutActivityTypeHiking: 'Wandern',
  HKWorkoutActivityTypeSwimming: 'Schwimmen',
  HKWorkoutActivityTypeTraditionalStrengthTraining: 'Krafttraining',
  HKWorkoutActivityTypeFunctionalStrengthTraining: 'Funktionelles Krafttraining',
  HKWorkoutActivityTypeHighIntensityIntervalTraining: 'HIIT',
  HKWorkoutActivityTypeYoga: 'Yoga',
  HKWorkoutActivityTypeSoccer: 'Fußball',
  HKWorkoutActivityTypeBasketball: 'Basketball',
  HKWorkoutActivityTypeCoreTraining: 'Rumpftraining',
  HKWorkoutActivityTypeFlexibility: 'Beweglichkeit',
  HKWorkoutActivityTypeCooldown: 'Cooldown',
  HKWorkoutActivityTypeOther: 'Sonstiges',
};
export const workoutLabel = (type: string) => WORKOUT_LABELS[type] ?? type.replace(/^HKWorkoutActivityType/, '').replace(/([a-z])([A-Z])/g, '$1 $2');
