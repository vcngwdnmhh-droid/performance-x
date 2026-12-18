import { z } from 'zod';

/** V4 – Performance Center. Every persisted structure has a schemaVersion. */

const text = (max: number) => z.string().trim().min(1).max(max);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/* ───────────── Goals ───────────── */

export const GOAL_KINDS = [
  { id: 'exercise-reps', label: 'Wiederholungen einer Übung (bester Satz)' },
  { id: 'exercise-hold', label: 'Haltezeit einer Übung (bester Satz)' },
  { id: 'frequency', label: 'Einheiten pro Woche (Durchschnitt der letzten 4 Wochen)' },
  { id: 'test', label: 'Ergebnis eines Leistungstests' },
  { id: 'custom', label: 'Eigenes Ziel (selbst abhaken)' },
] as const;
export type GoalKind = (typeof GOAL_KINDS)[number]['id'];

export const milestoneSchema = z.object({
  id: z.string().min(1),
  label: text(80),
  /** Value at which the milestone counts as reached; null for custom goals (checked by hand). */
  value: z.number().min(0).max(100000).nullable(),
  reachedAt: z.iso.datetime().nullable(),
});
export type Milestone = z.infer<typeof milestoneSchema>;

export const goalSchema = z
  .object({
    id: z.string().min(1),
    title: text(100),
    kind: z.enum(['exercise-reps', 'exercise-hold', 'frequency', 'test', 'custom']),
    exerciseId: z.string().min(1).nullable(),
    testId: z.string().min(1).nullable(),
    target: z.number().positive().max(100000).nullable(),
    deadline: day.nullable(),
    milestones: z.array(milestoneSchema).max(10),
    status: z.enum(['active', 'done', 'archived']),
    doneAt: z.iso.datetime().nullable(),
    note: z.string().max(500),
    history: z.array(z.object({ at: z.iso.datetime(), text: text(200) })).max(200),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
    schemaVersion: z.literal(1),
  })
  .superRefine((g, ctx) => {
    if ((g.kind === 'exercise-reps' || g.kind === 'exercise-hold') && !g.exerciseId) ctx.addIssue({ code: 'custom', path: ['exerciseId'], message: 'Übung fehlt' });
    if (g.kind === 'test' && !g.testId) ctx.addIssue({ code: 'custom', path: ['testId'], message: 'Test fehlt' });
    if (g.kind !== 'custom' && g.target === null) ctx.addIssue({ code: 'custom', path: ['target'], message: 'Zielwert fehlt' });
  });
export type Goal = z.infer<typeof goalSchema>;

/* ───────────── Manual records ───────────── */

export const RECORD_UNITS = [
  { id: 'reps', label: 'Wdh.' },
  { id: 's', label: 'Sekunden' },
  { id: 'kg', label: 'kg Zusatzgewicht' },
  { id: 'km', label: 'km' },
  { id: 'min', label: 'Minuten' },
] as const;
export type RecordUnit = (typeof RECORD_UNITS)[number]['id'];

export const manualRecordSchema = z.object({
  id: z.string().min(1),
  exerciseId: z.string().min(1).nullable(),
  label: text(80),
  value: z.number().positive().max(100000),
  unit: z.enum(['reps', 's', 'kg', 'km', 'min']),
  date: day,
  note: z.string().max(300),
  createdAt: z.iso.datetime(),
  schemaVersion: z.literal(1),
});
export type ManualRecord = z.infer<typeof manualRecordSchema>;

/* ───────────── GPS tracks ───────────── */

export const trackPointSchema = z.object({
  /** Epoch ms; null for GPX points without time. */
  t: z.number().int().nonnegative().nullable(),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  ele: z.number().min(-500).max(9000).nullable(),
  /** Horizontal accuracy in metres (GPS only). */
  acc: z.number().nonnegative().max(100000).nullable(),
});
export type TrackPoint = z.infer<typeof trackPointSchema>;

export const MAX_TRACK_POINTS = 50_000;

export const trackSchema = z.object({
  id: z.string().min(1),
  name: text(100),
  /** 'health' = route of an Apple-Health workout (V6). */
  source: z.enum(['gps', 'gpx', 'health']),
  sessionId: z.string().min(1).nullable(),
  /** ISO time of the first point, or of the import when the GPX has no times. */
  startedAt: z.iso.datetime(),
  points: z.array(trackPointSchema).max(MAX_TRACK_POINTS),
  /** GPS recording still running (only one at a time). */
  recording: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  schemaVersion: z.literal(1),
});
export type Track = z.infer<typeof trackSchema>;

/* ───────────── Statistics layout ───────────── */

export const STAT_CARDS = [
  { id: 'overview', label: 'Übersicht' },
  { id: 'trend', label: 'Verlauf' },
  { id: 'muscles', label: 'Muskelgruppen' },
  { id: 'skills', label: 'Skills' },
  { id: 'outdoor', label: 'Outdoor & Ausdauer' },
  { id: 'load', label: 'Belastung' },
  { id: 'heatmap', label: 'Trainingstage (12 Monate)' },
  { id: 'records', label: 'Neueste Rekorde' },
  { id: 'goals', label: 'Ziele' },
  { id: 'xp', label: 'XP' },
] as const;
export type StatCardId = (typeof STAT_CARDS)[number]['id'];
export const STAT_CARD_IDS = STAT_CARDS.map((c) => c.id) as readonly StatCardId[];

export const statsLayoutSchema = z.object({
  order: z.array(z.enum(STAT_CARD_IDS as [StatCardId, ...StatCardId[]])).max(30),
  hidden: z.array(z.enum(STAT_CARD_IDS as [StatCardId, ...StatCardId[]])).max(30),
  schemaVersion: z.literal(1),
});
export type StatsLayout = z.infer<typeof statsLayoutSchema>;
