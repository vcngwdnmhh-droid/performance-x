import { z } from 'zod';

/** V6 – Health Center. Every persisted structure has a schemaVersion. Only data-minimised categories (ADR-034). */

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** Local wall-clock time as recorded ("YYYY-MM-DD HH:MM"). */
const local = z.string().regex(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
const origin = z.enum(['apple', 'shortcut', 'manual']);

export const HEALTH_METRICS = [
  { id: 'steps', label: 'Schritte', unit: '', kind: 'sum' },
  { id: 'distance', label: 'Geh-/Laufdistanz', unit: 'km', kind: 'sum' },
  { id: 'restingHr', label: 'Ruhepuls', unit: 'bpm', kind: 'value' },
  { id: 'hrv', label: 'HRV (SDNN)', unit: 'ms', kind: 'value' },
  { id: 'heartRate', label: 'Herzfrequenz', unit: 'bpm', kind: 'avg' },
] as const;
export type HealthMetric = (typeof HEALTH_METRICS)[number]['id'];
const metricEnum = z.enum(['steps', 'distance', 'restingHr', 'hrv', 'heartRate']);

export const HEALTH_CATEGORIES = [
  { id: 'sleep', label: 'Schlaf' },
  { id: 'restingHr', label: 'Ruhepuls' },
  { id: 'hrv', label: 'Herzfrequenzvariabilität (HRV)' },
  { id: 'heartRate', label: 'Herzfrequenz (Tageswerte)' },
  { id: 'steps', label: 'Schritte' },
  { id: 'distance', label: 'Geh-/Laufdistanz' },
  { id: 'workouts', label: 'Workouts (mit Routen)' },
] as const;
export type HealthCategory = (typeof HEALTH_CATEGORIES)[number]['id'];

/** Shown in the app: deliberately NOT imported (ADR-034). */
export const NOT_IMPORTED = ['Gewicht, Körperfett, BMI, Größe', 'Kalorien / Energie', 'Geburtsdatum, Geschlecht', 'EKG, Blutdruck, Blutzucker', 'Zyklus, Medikamente, klinische Dokumente'];

export const healthDaySchema = z.object({
  /** `${metric}:${date}` */
  key: z.string().min(12).max(40),
  metric: metricEnum,
  date: day,
  /** Sum (steps, distance), average (heart rate) or the day's value (resting HR, HRV). */
  value: z.number().min(0).max(1_000_000),
  min: z.number().min(0).max(1_000_000).nullable(),
  max: z.number().min(0).max(1_000_000).nullable(),
  count: z.number().int().min(0).max(10_000_000),
  sources: z.array(z.string().max(80)).max(10),
  origin,
  importId: z.string().max(60).nullable(),
  updatedAt: z.iso.datetime(),
  schemaVersion: z.literal(1),
});
export type HealthDay = z.infer<typeof healthDaySchema>;

export const sleepNightSchema = z.object({
  /** Wake-up day (key). */
  date: day,
  start: local,
  end: local,
  asleepMin: z.number().min(0).max(1440),
  inBedMin: z.number().min(0).max(1440).nullable(),
  awakeMin: z.number().min(0).max(1440).nullable(),
  /** Watch estimates; null when the source has no stages. */
  stages: z.object({ core: z.number().min(0).max(1440), deep: z.number().min(0).max(1440), rem: z.number().min(0).max(1440) }).nullable(),
  source: z.string().max(80),
  /** Subjective rating 1–5 (manual), optional. */
  quality: z.number().int().min(1).max(5).nullable(),
  note: z.string().max(300),
  origin,
  importId: z.string().max(60).nullable(),
  updatedAt: z.iso.datetime(),
  schemaVersion: z.literal(1),
});
export type SleepNight = z.infer<typeof sleepNightSchema>;

export const healthWorkoutSchema = z.object({
  key: z.string().min(3).max(200),
  type: z.string().max(80),
  label: z.string().max(80),
  date: day,
  start: local,
  end: local,
  durationMin: z.number().min(0).max(2000),
  distanceKm: z.number().min(0).max(1000).nullable(),
  source: z.string().max(80),
  routeTrackId: z.string().max(80).nullable(),
  origin,
  importId: z.string().max(60).nullable(),
  updatedAt: z.iso.datetime(),
  schemaVersion: z.literal(1),
});
export type HealthWorkout = z.infer<typeof healthWorkoutSchema>;

export const healthImportSchema = z.object({
  id: z.string().min(1).max(60),
  origin: z.enum(['apple', 'shortcut']),
  fileName: z.string().max(200),
  importedAt: z.iso.datetime(),
  categories: z.array(z.enum(['sleep', 'restingHr', 'hrv', 'heartRate', 'steps', 'distance', 'workouts'])).max(7),
  counts: z.record(z.string(), z.number().int().min(0)),
  from: day.nullable(),
  to: day.nullable(),
  schemaVersion: z.literal(1),
});
export type HealthImport = z.infer<typeof healthImportSchema>;

const scale = z.number().int().min(1).max(5).nullable();
export const diaryEntrySchema = z.object({
  date: day,
  energy: scale,
  mood: scale,
  stress: scale,
  soreness: scale,
  sick: z.boolean(),
  symptoms: z.string().max(300),
  note: z.string().max(1000),
  updatedAt: z.iso.datetime(),
  schemaVersion: z.literal(1),
});
export type DiaryEntry = z.infer<typeof diaryEntrySchema>;

/* ───────────── Shortcuts exchange format (ADR-038) ───────────── */

export const SHORTCUT_FORMAT = 'performance-x-health';

export const shortcutSampleSchema = z.object({
  type: z.enum(['steps', 'distance', 'restingHr', 'hrv', 'heartRate', 'sleep']),
  /** ISO 8601 with offset, e.g. 2026-12-17T23:10:00+01:00 */
  start: z.string().min(16).max(40),
  end: z.string().min(16).max(40),
  value: z.number().min(0).max(1_000_000).optional(),
  /** Sleep stage for type "sleep". */
  stage: z.enum(['inBed', 'asleep', 'core', 'deep', 'rem', 'awake']).optional(),
  unit: z.string().max(20).optional(),
  source: z.string().max(80).optional(),
});

export const shortcutFileSchema = z.object({
  format: z.literal(SHORTCUT_FORMAT),
  version: z.literal(1),
  samples: z.array(shortcutSampleSchema).max(500_000),
});
export type ShortcutFile = z.infer<typeof shortcutFileSchema>;
