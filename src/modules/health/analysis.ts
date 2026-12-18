import { dayKey } from '@/core/dates';
import type { DiaryEntry, HealthDay, HealthMetric, SleepNight } from '@/validation/health';
import type { Session } from '@/validation/training';
import { summarize } from '@/modules/training/session';

/**
 * Health analysis (ADR-036/037/039). Pure functions with explicit `now`.
 * Coarse statements only, never diagnoses or pseudo-precise scores; missing
 * data stays null.
 */

const addDays = (key: string, n: number) => {
  const d = new Date(`${key}T12:00:00`);
  return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12));
};

export const median = (v: readonly number[]): number | null => {
  if (!v.length) return null;
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

/* ───────────── Sleep Lab ───────────── */

/** Recommended sleep hours by age (AASM consensus). Unknown age → teen range (app is built for a teenager). */
export function sleepRecommendation(age: number | null): { min: number; max: number; label: string } {
  if (age !== null && age < 13) return { min: 9, max: 12, label: '9–12 Stunden (6–12 Jahre)' };
  if (age === null || age < 18) return { min: 8, max: 10, label: '8–10 Stunden (13–17 Jahre)' };
  return { min: 7, max: 9, label: '7–9 Stunden (Erwachsene)' };
}

/** Minutes since 18:00 – keeps bedtimes around midnight comparable. */
const eveningMinutes = (local: string) => {
  const [h, m] = local.slice(11, 16).split(':').map(Number) as [number, number];
  return (((h - 18 + 24) % 24) * 60 + m) % 1440;
};
const clock = (eveningMin: number) => {
  const t = Math.round(eveningMin + 18 * 60) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

export interface SleepStats {
  nights: number;
  avgAsleepMin: number | null;
  avgBedtime: string | null;
  avgWake: string | null;
  /** Spread of bedtimes in minutes (standard deviation), null with < 3 nights. */
  bedtimeSpreadMin: number | null;
  regularity: string | null;
  inRecommendation: number;
  withStages: number;
}

export function sleepStats(nights: readonly SleepNight[], from: string, to: string, rec: { min: number; max: number }): SleepStats {
  const list = nights.filter((n) => n.date >= from && n.date <= to);
  if (!list.length) return { nights: 0, avgAsleepMin: null, avgBedtime: null, avgWake: null, bedtimeSpreadMin: null, regularity: null, inRecommendation: 0, withStages: 0 };
  const beds = list.map((n) => eveningMinutes(n.start));
  const wakes = list.map((n) => eveningMinutes(n.end));
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const sd = list.length >= 3 ? Math.sqrt(mean(beds.map((b) => (b - mean(beds)) ** 2))) : null;
  return {
    nights: list.length,
    avgAsleepMin: Math.round(mean(list.map((n) => n.asleepMin))),
    avgBedtime: clock(mean(beds)),
    avgWake: clock(mean(wakes)),
    bedtimeSpreadMin: sd === null ? null : Math.round(sd),
    regularity: sd === null ? null : sd <= 30 ? 'sehr regelmäßig' : sd <= 60 ? 'eher regelmäßig' : 'unregelmäßig',
    inRecommendation: list.filter((n) => n.asleepMin >= rec.min * 60 && n.asleepMin <= rec.max * 60).length,
    withStages: list.filter((n) => n.stages).length,
  };
}

export const fmtHm = (min: number | null) => (min === null ? '–' : `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, '0')} min`);

/* ───────────── Recovery (ADR-037) ───────────── */

export type SignalState = 'good' | 'neutral' | 'bad';
export interface Signal {
  label: string;
  state: SignalState;
  text: string;
}
export type RecoveryStatus = 'gut erholt' | 'normal' | 'eher erschöpft' | 'zu wenig Daten';

export interface Recovery {
  status: RecoveryStatus;
  signals: Signal[];
  advice: string;
}

function valuesBefore(days: readonly HealthDay[], metric: HealthMetric, date: string, window = 28) {
  const from = addDays(date, -window);
  return days.filter((d) => d.metric === metric && d.date >= from && d.date < date).map((d) => d.value);
}

function latest(days: readonly HealthDay[], metric: HealthMetric, today: string, maxAge = 1) {
  return days.filter((d) => d.metric === metric && d.date <= today && d.date >= addDays(today, -maxAge)).sort((a, b) => (a.date < b.date ? 1 : -1))[0] ?? null;
}

export function recovery(input: { days: readonly HealthDay[]; nights: readonly SleepNight[]; diary: readonly DiaryEntry[]; sessions: readonly Session[]; age: number | null; now: Date }): Recovery {
  const today = dayKey(input.now);
  const signals: Signal[] = [];
  const rec = sleepRecommendation(input.age);

  const rhr = latest(input.days, 'restingHr', today);
  if (rhr) {
    const base = median(valuesBefore(input.days, 'restingHr', rhr.date));
    const n = valuesBefore(input.days, 'restingHr', rhr.date).length;
    if (base !== null && n >= 7) {
      const diff = rhr.value - base;
      signals.push({ label: 'Ruhepuls', state: diff >= 5 ? 'bad' : diff <= -2 ? 'good' : 'neutral', text: `${Math.round(rhr.value)} bpm, dein üblicher Wert ${Math.round(base)} bpm${diff >= 5 ? ' – etwas erhöht' : ''}` });
    }
  }
  const hrv = latest(input.days, 'hrv', today);
  if (hrv) {
    const prev = valuesBefore(input.days, 'hrv', hrv.date);
    const base = median(prev);
    if (base !== null && prev.length >= 7) {
      const r = hrv.value / base;
      signals.push({ label: 'HRV', state: r <= 0.85 ? 'bad' : r >= 1.05 ? 'good' : 'neutral', text: `${Math.round(hrv.value)} ms, üblich ${Math.round(base)} ms${r <= 0.85 ? ' – niedriger als sonst' : ''}` });
    }
  }
  const night = input.nights.find((x) => x.date === today) ?? input.nights.find((x) => x.date === addDays(today, -1));
  if (night) {
    const h = night.asleepMin / 60;
    signals.push({ label: 'Schlaf', state: h < rec.min - 1 ? 'bad' : h >= rec.min ? 'good' : 'neutral', text: `${fmtHm(night.asleepMin)} geschlafen (Empfehlung ${rec.label})` });
  }
  const done = input.sessions.filter((s) => s.status === 'completed');
  const minutes = (from: string, to: string) => done.filter((s) => s.date >= from && s.date <= to).reduce((n, s) => n + (summarize(s, new Date(s.endedAt ?? s.startedAt).getTime()).durationMin ?? 0), 0);
  const last7 = minutes(addDays(today, -6), today);
  const prevWeeks = done.filter((s) => s.date >= addDays(today, -34) && s.date <= addDays(today, -7)).length;
  if (prevWeeks >= 2) {
    const avgWeek = minutes(addDays(today, -34), addDays(today, -7)) / 4;
    if (avgWeek > 0) {
      const r = last7 / avgWeek;
      signals.push({ label: 'Trainingsumfang', state: r > 1.5 ? 'bad' : 'neutral', text: `${last7} min in 7 Tagen, sonst ca. ${Math.round(avgWeek)} min${r > 1.5 ? ' – deutlich mehr als üblich' : ''}` });
    }
  }
  const diary = input.diary.find((d) => d.date === today) ?? input.diary.find((d) => d.date === addDays(today, -1));
  let sick = false;
  if (diary) {
    if (diary.sick) {
      sick = true;
      signals.push({ label: 'Tagebuch', state: 'bad', text: 'Krank eingetragen' });
    } else if (diary.soreness !== null && diary.soreness >= 4) signals.push({ label: 'Muskelkater', state: 'bad', text: 'Stark (laut Tagebuch)' });
    if (!diary.sick && diary.energy !== null) signals.push({ label: 'Energie', state: diary.energy >= 4 ? 'good' : diary.energy <= 2 ? 'bad' : 'neutral', text: `${diary.energy} von 5 (laut Tagebuch)` });
  }

  const bad = signals.filter((s) => s.state === 'bad').length;
  const good = signals.filter((s) => s.state === 'good').length;
  const status: RecoveryStatus = sick || bad >= 2 ? 'eher erschöpft' : signals.length < 2 ? 'zu wenig Daten' : good >= 2 && bad === 0 ? 'gut erholt' : 'normal';
  const advice =
    status === 'eher erschöpft'
      ? sick
        ? 'Bei Krankheit hat Erholung Vorrang – kein Training. Trag im Kalender eine Pause ein; deine Serie bleibt erhalten. Bei anhaltenden Beschwerden ärztlich abklären lassen.'
        : 'Heute eher locker: Mobility, Spaziergang oder Ruhetag. Gute Nachtruhe hilft am meisten.'
      : status === 'gut erholt'
        ? 'Gute Voraussetzungen – trainiere wie geplant und achte auf saubere Technik.'
        : status === 'normal'
          ? 'Trainiere wie geplant und hör auf deinen Körper.'
          : 'Für eine Einschätzung fehlen Daten (z. B. Ruhepuls über 7 Tage, Schlaf oder Tagebuch).';
  return { status, signals, advice };
}

/* ───────────── Analysis lab (ADR-039) ───────────── */

export const LAB_METRICS = [
  { id: 'sleep', label: 'Schlafdauer', unit: 'h' },
  { id: 'restingHr', label: 'Ruhepuls', unit: 'bpm' },
  { id: 'hrv', label: 'HRV', unit: 'ms' },
  { id: 'heartRate', label: 'Herzfrequenz Ø', unit: 'bpm' },
  { id: 'steps', label: 'Schritte', unit: '' },
  { id: 'distance', label: 'Geh-/Laufdistanz', unit: 'km' },
  { id: 'training', label: 'Trainingsminuten', unit: 'min' },
  { id: 'energy', label: 'Energie (Tagebuch)', unit: '/5' },
  { id: 'mood', label: 'Stimmung (Tagebuch)', unit: '/5' },
  { id: 'stress', label: 'Stress (Tagebuch)', unit: '/5' },
] as const;
export type LabMetric = (typeof LAB_METRICS)[number]['id'];

/** One value per day (null = not recorded) for the last `days` days. */
export function labSeries(metric: LabMetric, input: { days: readonly HealthDay[]; nights: readonly SleepNight[]; diary: readonly DiaryEntry[]; sessions: readonly Session[] }, now: Date, days: number): { date: string; value: number | null }[] {
  const today = dayKey(now);
  const out: { date: string; value: number | null }[] = [];
  const byKey = new Map(input.days.map((d) => [d.key, d.value]));
  const nights = new Map(input.nights.map((n) => [n.date, n.asleepMin]));
  const diary = new Map(input.diary.map((d) => [d.date, d]));
  const done = input.sessions.filter((s) => s.status === 'completed');
  const trainedDays = new Set(done.map((s) => s.date));
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    let value: number | null;
    if (metric === 'sleep') value = nights.has(date) ? Math.round((nights.get(date)! / 60) * 10) / 10 : null;
    else if (metric === 'training') value = trainedDays.has(date) ? done.filter((s) => s.date === date).reduce((n, s) => n + (summarize(s, new Date(s.endedAt ?? s.startedAt).getTime()).durationMin ?? 0), 0) : done.length ? 0 : null;
    else if (metric === 'energy' || metric === 'mood' || metric === 'stress') value = diary.get(date)?.[metric] ?? null;
    else value = byKey.get(`${metric}:${date}`) ?? null;
    out.push({ date, value });
  }
  return out;
}
