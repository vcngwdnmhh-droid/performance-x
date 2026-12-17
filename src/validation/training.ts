import { z } from 'zod';
import { equipmentIdSchema } from './profile';

/* ───────────────────────── Catalogues (stable IDs) ───────────────────────── */

export const MUSCLES = [
  { id: 'chest', label: 'Brust' },
  { id: 'front-delts', label: 'Vordere Schulter' },
  { id: 'side-delts', label: 'Seitliche Schulter' },
  { id: 'rear-delts', label: 'Hintere Schulter' },
  { id: 'serratus', label: 'Sägemuskel' },
  { id: 'lats', label: 'Breiter Rückenmuskel' },
  { id: 'upper-back', label: 'Oberer Rücken (Trapez, Rautenmuskel)' },
  { id: 'lower-back', label: 'Unterer Rücken' },
  { id: 'biceps', label: 'Bizeps' },
  { id: 'triceps', label: 'Trizeps' },
  { id: 'forearms', label: 'Unterarme / Griff' },
  { id: 'abs', label: 'Gerader Bauchmuskel' },
  { id: 'obliques', label: 'Seitliche Bauchmuskeln' },
  { id: 'deep-core', label: 'Tiefe Rumpfmuskulatur' },
  { id: 'hip-flexors', label: 'Hüftbeuger' },
  { id: 'glutes', label: 'Gesäß' },
  { id: 'glute-med', label: 'Seitliches Gesäß (Abduktoren)' },
  { id: 'quads', label: 'Vordere Oberschenkel' },
  { id: 'hamstrings', label: 'Hintere Oberschenkel' },
  { id: 'adductors', label: 'Innere Oberschenkel (Adduktoren)' },
  { id: 'calves', label: 'Waden' },
  { id: 'shins', label: 'Schienbeinmuskel' },
  { id: 'cardio', label: 'Herz-Kreislauf' },
] as const;

export const CATEGORIES = [
  { id: 'chest', label: 'Brust' },
  { id: 'shoulders', label: 'Schultern' },
  { id: 'back', label: 'Rücken' },
  { id: 'biceps', label: 'Bizeps' },
  { id: 'triceps', label: 'Trizeps' },
  { id: 'forearms', label: 'Unterarme' },
  { id: 'grip', label: 'Griffkraft' },
  { id: 'abs', label: 'Bauch' },
  { id: 'core', label: 'Rumpf' },
  { id: 'legs', label: 'Beine' },
  { id: 'glutes', label: 'Gesäß' },
  { id: 'calves', label: 'Waden' },
  { id: 'mobility', label: 'Beweglichkeit' },
  { id: 'balance', label: 'Gleichgewicht' },
  { id: 'endurance', label: 'Ausdauer' },
  { id: 'skills', label: 'Calisthenics-Skills' },
] as const;

export const PATTERNS = [
  { id: 'horizontal-push', label: 'Horizontales Drücken' },
  { id: 'vertical-push', label: 'Vertikales Drücken' },
  { id: 'horizontal-pull', label: 'Horizontales Ziehen' },
  { id: 'vertical-pull', label: 'Vertikales Ziehen' },
  { id: 'squat', label: 'Kniebeuge' },
  { id: 'hinge', label: 'Hüftbeugung (Hinge)' },
  { id: 'lunge', label: 'Ausfallschritt / einbeinig' },
  { id: 'anti-extension', label: 'Rumpf: Anti-Extension' },
  { id: 'anti-rotation', label: 'Rumpf: Anti-Rotation / Lateral' },
  { id: 'flexion', label: 'Rumpf: Beugung' },
  { id: 'rotation', label: 'Rumpf: Rotation' },
  { id: 'isolation', label: 'Isolationsübung' },
  { id: 'carry', label: 'Tragen / Halten' },
  { id: 'hang', label: 'Hängen' },
  { id: 'locomotion', label: 'Fortbewegung / Kondition' },
  { id: 'plyometric', label: 'Sprung / Plyometrie' },
  { id: 'mobility', label: 'Mobilität / Dehnung' },
  { id: 'balance', label: 'Gleichgewicht' },
  { id: 'skill-static', label: 'Statischer Skill' },
  { id: 'skill-dynamic', label: 'Dynamischer Skill' },
] as const;

/** Training modes of the training engine (master prompt §13). */
export const TRAINING_MODES = [
  { id: 'standard', label: 'Standard', hint: 'Sätze nacheinander mit Satzpausen' },
  { id: 'circuit', label: 'Zirkel', hint: 'Alle Übungen im Wechsel, Pause nach jeder Runde' },
  { id: 'superset', label: 'Supersatz', hint: 'Übungspaare ohne Pause dazwischen' },
  { id: 'isometric', label: 'Isometrisch', hint: 'Haltepositionen mit Countdown' },
  { id: 'hiit', label: 'HIIT', hint: 'Intervalle: Belastung und Pause nach Zeit' },
  { id: 'skill', label: 'Skill', hint: 'Technik vor Ermüdung, lange Pausen' },
  { id: 'free', label: 'Frei', hint: 'Übungen spontan hinzufügen' },
  { id: 'quick', label: 'Quick', hint: 'Kurze Einheit für wenig Zeit' },
  { id: 'mobility', label: 'Mobility', hint: 'Dehnung und Beweglichkeit nach Zeit' },
  { id: 'outdoor', label: 'Outdoor', hint: 'Lauf, Rad, MTB – Dauer und Strecke' },
] as const;

export const DIFFICULTY_LABELS = ['', 'Einsteiger', 'Leicht', 'Mittel', 'Fortgeschritten', 'Experte'] as const;

type Ids<T extends readonly { id: string }[]> = T[number]['id'];
const enumOf = <T extends readonly { id: string }[]>(list: T) =>
  z.enum(list.map((e) => e.id) as [Ids<T>, ...Ids<T>[]]);

export const muscleIdSchema = enumOf(MUSCLES);
export const categoryIdSchema = enumOf(CATEGORIES);
export const patternIdSchema = enumOf(PATTERNS);
export const trainingModeSchema = enumOf(TRAINING_MODES);

export type MuscleId = z.infer<typeof muscleIdSchema>;
export type CategoryId = z.infer<typeof categoryIdSchema>;
export type PatternId = z.infer<typeof patternIdSchema>;
export type TrainingMode = z.infer<typeof trainingModeSchema>;

/* ───────────────────────── Exercises ───────────────────────── */

const text = (max: number) => z.string().trim().min(1).max(max);
const idString = z.string().regex(/^[a-z0-9][a-z0-9-_]{1,80}$/, 'Ungültige ID');

export const exerciseSchema = z.object({
  id: idString,
  name: text(80),
  nameEn: z.string().trim().max(80).default(''),
  description: text(600),
  difficulty: z.number().int().min(1).max(5),
  category: categoryIdSchema,
  pattern: patternIdSchema,
  primary: z.array(muscleIdSchema).min(1).max(6),
  secondary: z.array(muscleIdSchema).max(8),
  /** All of these are required. Empty = no equipment. */
  requires: z.array(equipmentIdSchema).max(4),
  /** At least one of these is required (alternatives, e.g. dumbbell OR kettlebell). */
  requiresAny: z.array(equipmentIdSchema).max(4).default([]),
  measure: z.enum(['reps', 'time']),
  perSide: z.boolean().default(false),
  steps: z.array(text(400)).min(2).max(12),
  mistakes: z.array(text(300)).min(1).max(10),
  safety: z.array(text(300)).min(1).max(10),
  easier: z.array(idString).max(4),
  harder: z.array(idString).max(4),
  /** Progression chain (family) and position within it. */
  family: z.string().max(60),
  level: z.number().int().min(1).max(50),
  sources: z.array(text(300)).min(1).max(6),
  custom: z.boolean().default(false),
});

export type Exercise = z.infer<typeof exerciseSchema>;

/** User-created exercise as stored in IndexedDB. */
export const customExerciseSchema = exerciseSchema.extend({
  custom: z.literal(true),
  mediaIds: z.array(z.string().min(1)).max(10).default([]),
  /** Soft delete: keeps history readable (stable references). */
  archived: z.boolean().default(false),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  schemaVersion: z.literal(1),
});
export type CustomExercise = z.infer<typeof customExerciseSchema>;

export const mediaSchema = z.object({
  id: z.string().min(1),
  exerciseId: z.string().min(1),
  kind: z.enum(['image', 'video']),
  mimeType: z.string().max(100),
  name: z.string().max(200),
  size: z.number().int().min(0),
  blob: z.instanceof(Blob),
  createdAt: z.iso.datetime(),
});
export type MediaAsset = z.infer<typeof mediaSchema>;

/* ───────────────────────── Templates & plans ───────────────────────── */

export const BLOCKS = [
  { id: 'warmup', label: 'Aufwärmen' },
  { id: 'main', label: 'Hauptteil' },
  { id: 'cooldown', label: 'Cooldown' },
] as const;
export const blockSchema = enumOf(BLOCKS);
export type Block = z.infer<typeof blockSchema>;

export const repRangeSchema = z
  .tuple([z.number().int().min(1).max(200), z.number().int().min(1).max(200)])
  .refine(([a, b]) => a <= b, 'Minimum größer als Maximum');

export const templateItemSchema = z.object({
  id: z.string().min(1),
  exerciseId: z.string().min(1),
  block: blockSchema,
  sets: z.number().int().min(1).max(20),
  /** For measure = reps. */
  reps: repRangeSchema.nullable(),
  /** For measure = time (seconds per set). */
  seconds: z.number().int().min(5).max(3600).nullable(),
  restSec: z.number().int().min(0).max(600),
  /** Items with the same group letter are performed alternately (superset/circuit). */
  group: z.string().max(2).nullable(),
  note: z.string().max(300).default(''),
});
export type TemplateItem = z.infer<typeof templateItemSchema>;

export const intervalConfigSchema = z.object({
  workSec: z.number().int().min(5).max(600),
  restSec: z.number().int().min(0).max(600),
  rounds: z.number().int().min(1).max(50),
});
export type IntervalConfig = z.infer<typeof intervalConfigSchema>;

export const templateSchema = z.object({
  id: z.string().min(1),
  name: text(80),
  mode: trainingModeSchema,
  description: z.string().max(500).default(''),
  items: z.array(templateItemSchema).max(60),
  interval: intervalConfigSchema.nullable().default(null),
  source: z.string().max(80),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  schemaVersion: z.literal(1),
});
export type WorkoutTemplate = z.infer<typeof templateSchema>;

/** Weekday index: 0 = Monday … 6 = Sunday. */
export const planSchema = z.object({
  id: z.string().min(1),
  name: text(80),
  /** templateId per weekday, null = rest day. */
  days: z.array(z.string().min(1).nullable()).length(7),
  source: z.string().max(80),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  schemaVersion: z.literal(1),
});
export type Plan = z.infer<typeof planSchema>;

/* ───────────────────────── Sessions ───────────────────────── */

export const setEntrySchema = z.object({
  id: z.string().min(1),
  reps: z.number().int().min(0).max(1000).nullable(),
  seconds: z.number().int().min(0).max(36000).nullable(),
  weightKg: z.number().min(0).max(500).nullable(),
  rpe: z.number().min(1).max(10).nullable(),
  rir: z.number().int().min(0).max(10).nullable(),
  tempo: z.string().max(20).nullable(),
  /** Distance for outdoor items. */
  distanceKm: z.number().min(0).max(1000).nullable(),
  done: z.boolean(),
  completedAt: z.iso.datetime().nullable(),
});
export type SetEntry = z.infer<typeof setEntrySchema>;

export const sessionItemSchema = z.object({
  id: z.string().min(1),
  exerciseId: z.string().min(1),
  /** Snapshot so history stays readable even if the exercise changes. */
  exerciseName: text(80),
  measure: z.enum(['reps', 'time']),
  perSide: z.boolean(),
  block: blockSchema,
  targetReps: repRangeSchema.nullable(),
  targetSeconds: z.number().int().min(1).max(36000).nullable(),
  restSec: z.number().int().min(0).max(600),
  group: z.string().max(2).nullable(),
  sets: z.array(setEntrySchema).max(30),
  status: z.enum(['pending', 'done', 'skipped']),
  replacedFrom: z.string().nullable(),
  note: z.string().max(500),
});
export type SessionItem = z.infer<typeof sessionItemSchema>;

export const timerSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('rest'), startedAt: z.number(), durationMs: z.number().min(0), itemId: z.string() }),
  z.object({ kind: z.literal('countdown'), startedAt: z.number(), durationMs: z.number().min(0), itemId: z.string() }),
  z.object({ kind: z.literal('hold'), startedAt: z.number(), targetMs: z.number().min(0), itemId: z.string() }),
]);
export type TimerState = z.infer<typeof timerSchema>;

export const ENERGY_LEVELS = [
  { id: 'good', label: 'Gut' },
  { id: 'normal', label: 'Normal' },
  { id: 'low', label: 'Müde' },
] as const;

export const checkinSchema = z.object({
  energy: z.enum(['good', 'normal', 'low']).nullable(),
  soreness: z.enum(['none', 'some', 'strong']).nullable(),
  hardWorkday: z.boolean().nullable(),
  pain: z.boolean().nullable(),
  painNote: z.string().max(300).default(''),
  minutesAvailable: z.number().int().min(5).max(240).nullable(),
  missingEquipment: z.array(equipmentIdSchema).max(20).default([]),
});
export type Checkin = z.infer<typeof checkinSchema>;

export const sessionSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['active', 'completed', 'aborted']),
  mode: trainingModeSchema,
  name: text(80),
  templateId: z.string().nullable(),
  /** Local calendar day (YYYY-MM-DD) the session counts for. */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** True when the session fulfils a planned training of `date`. */
  planned: z.boolean(),
  startedAt: z.iso.datetime(),
  endedAt: z.iso.datetime().nullable(),
  pausedAt: z.number().nullable(),
  pausedMs: z.number().min(0),
  items: z.array(sessionItemSchema).max(60),
  currentItemId: z.string().nullable(),
  timer: timerSchema.nullable(),
  interval: intervalConfigSchema.nullable(),
  notes: z.string().max(2000),
  checkin: checkinSchema.nullable(),
  painReported: z.boolean(),
  /** Manually logged afterwards (Nachtrag). */
  logged: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  schemaVersion: z.literal(1),
});
export type Session = z.infer<typeof sessionSchema>;

/* ───────────────────────── Calendar, tests, change log ───────────────────────── */

export const PAUSE_REASONS = [
  { id: 'sick', label: 'Krankheit' },
  { id: 'vacation', label: 'Urlaub' },
  { id: 'break', label: 'Trainingspause' },
] as const;

export const calendarEventSchema = z.discriminatedUnion('type', [
  z.object({
    id: z.string().min(1),
    type: z.literal('pause'),
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    reason: z.enum(['sick', 'vacation', 'break']),
    note: z.string().max(300).default(''),
    createdAt: z.iso.datetime(),
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal('move'),
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    templateId: z.string().min(1),
    createdAt: z.iso.datetime(),
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal('skip'),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    templateId: z.string().min(1),
    createdAt: z.iso.datetime(),
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal('extra'),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    templateId: z.string().min(1),
    createdAt: z.iso.datetime(),
  }),
]);
export type CalendarEvent = z.infer<typeof calendarEventSchema>;

export const testResultSchema = z.object({
  id: z.string().min(1),
  testId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  value: z.number().min(0).max(100000),
  rested: z.boolean(),
  warmedUp: z.boolean(),
  note: z.string().max(300),
  createdAt: z.iso.datetime(),
});
export type TestResult = z.infer<typeof testResultSchema>;

export const changeLogSchema = z.object({
  id: z.string().min(1),
  at: z.iso.datetime(),
  target: z.enum(['template', 'session']),
  targetId: z.string().min(1),
  title: text(160),
  reason: z.string().max(600),
  before: z.unknown(),
  after: z.unknown(),
  undone: z.boolean(),
});
export type ChangeLogEntry = z.infer<typeof changeLogSchema>;
