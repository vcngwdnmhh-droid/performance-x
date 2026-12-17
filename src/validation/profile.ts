import { z } from 'zod';

/**
 * Catalogues are stable IDs + German labels. IDs are persisted and must never
 * be renamed; labels may change freely. New entries can be appended at any time.
 */
export const TRAINING_GOALS = [
  { id: 'strength', label: 'Allgemeiner Kraftaufbau' },
  { id: 'hypertrophy', label: 'Muskelaufbau' },
  { id: 'shoulders', label: 'Schulterkraft' },
  { id: 'push', label: 'Druckkraft' },
  { id: 'pull', label: 'Zugkraft' },
  { id: 'back', label: 'Rückenmuskulatur' },
  { id: 'core', label: 'Rumpfstabilität' },
  { id: 'tension', label: 'Körperspannung' },
  { id: 'endurance', label: 'Ausdauer' },
  { id: 'mobility', label: 'Beweglichkeit' },
  { id: 'coordination', label: 'Koordination' },
  { id: 'balance', label: 'Gleichgewicht' },
  { id: 'skills', label: 'Calisthenics-Skills' },
  { id: 'routine', label: 'Langfristige Trainingsroutine' },
  { id: 'recovery', label: 'Regeneration' },
] as const;

export const EQUIPMENT = [
  { id: 'none', label: 'Keine Ausrüstung' },
  { id: 'pullup-bar', label: 'Klimmzugstange' },
  { id: 'dip-bars', label: 'Dip-Barren' },
  { id: 'rings', label: 'Turnringe' },
  { id: 'parallettes', label: 'Parallettes' },
  { id: 'bands', label: 'Widerstandsbänder' },
  { id: 'dumbbells', label: 'Kurzhanteln' },
  { id: 'kettlebell', label: 'Kettlebell' },
  { id: 'bench', label: 'Bank' },
  { id: 'mat', label: 'Trainingsmatte' },
  { id: 'jump-rope', label: 'Springseil' },
  // V2/V3 additions – appended, never renamed.
  { id: 'furniture', label: 'Stuhl / Stufe / stabiles Möbel' },
  { id: 'low-bar', label: 'Niedrige Stange (Reck)' },
  { id: 'pole', label: 'Senkrechte Stange / Sprossenwand' },
  { id: 'barbell', label: 'Langhantel' },
] as const;

export const ACTIVITIES = [
  { id: 'jogging', label: 'Jogging' },
  { id: 'mtb', label: 'Mountainbike' },
  { id: 'cycling', label: 'Radfahren' },
  { id: 'swimming', label: 'Schwimmen' },
  { id: 'hiking', label: 'Wandern' },
  { id: 'football', label: 'Fußball' },
] as const;

export const WORKLOAD_LEVELS = [
  { id: 'low', label: 'Gering', hint: 'Überwiegend sitzend' },
  { id: 'medium', label: 'Mittel', hint: 'Teils körperlich' },
  { id: 'high', label: 'Hoch', hint: 'Körperlich anstrengend' },
] as const;

export const GOAL_PRIORITIES = [
  { id: 'high', label: 'Hoch' },
  { id: 'medium', label: 'Mittel' },
  { id: 'low', label: 'Niedrig' },
] as const;

type Ids<T extends readonly { id: string }[]> = T[number]['id'];
const ids = <T extends readonly { id: string }[]>(list: T) =>
  list.map((e) => e.id) as [Ids<T>, ...Ids<T>[]];

export const goalIdSchema = z.enum(ids(TRAINING_GOALS));
export const equipmentIdSchema = z.enum(ids(EQUIPMENT));
export const activityIdSchema = z.enum(ids(ACTIVITIES));
export const workloadSchema = z.enum(ids(WORKLOAD_LEVELS));
export const prioritySchema = z.enum(ids(GOAL_PRIORITIES));

const trimmed = (max: number) => z.string().trim().max(max);

/**
 * Self-reported starting values. These are NOT personal records – records are
 * only derived from documented workouts or confirmed tests (from V2/V4).
 */
export const baselineSchema = z.object({
  pushUps: z.number().int().min(0).max(500).nullable(),
  pullUps: z.number().int().min(0).max(200).nullable(),
  plankSeconds: z.number().int().min(0).max(3600).nullable(),
});

/** Fields the user enters (onboarding, profile editor, private import file). */
export const profileInputSchema = z.object({
  name: trimmed(40).min(1, 'Bitte gib einen Namen an.'),
  /** Age as entered; together with ageRecordedAt the current age is estimated. */
  age: z.number().int().min(10).max(99).nullable(),
  occupation: trimmed(60),
  workload: workloadSchema,
  sessionMinutes: z.number().int().min(5).max(180),
  sessionsPerWeek: z.number().int().min(1).max(7),
  equipment: z.array(equipmentIdSchema).max(EQUIPMENT.length),
  activities: z.array(activityIdSchema).max(ACTIVITIES.length),
  baseline: baselineSchema,
  goals: z
    .array(z.object({ id: goalIdSchema, priority: prioritySchema }))
    .max(TRAINING_GOALS.length)
    .refine((g) => new Set(g.map((x) => x.id)).size === g.length, 'Ziele doppelt vorhanden.'),
});

export const PRIMARY_PROFILE_ID = 'primary';

export const profileSchema = profileInputSchema.extend({
  id: z.string().min(1),
  ageRecordedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  schemaVersion: z.literal(1),
});

export type ProfileInput = z.infer<typeof profileInputSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type GoalId = z.infer<typeof goalIdSchema>;
export type EquipmentId = z.infer<typeof equipmentIdSchema>;
export type ActivityId = z.infer<typeof activityIdSchema>;
export type Priority = z.infer<typeof prioritySchema>;

/** Neutral starting draft. Contains no personal data on purpose. */
export function emptyProfileInput(): ProfileInput {
  return {
    name: '',
    age: null,
    occupation: '',
    workload: 'medium',
    sessionMinutes: 30,
    sessionsPerWeek: 3,
    equipment: [],
    activities: [],
    baseline: { pushUps: null, pullUps: null, plankSeconds: null },
    goals: [],
  };
}

/**
 * Optional private import file (see docs/profile.example.json). Accepts either
 * a bare profile input or `{ "format": "performance-x-profile", "profile": {...} }`.
 */
export const profileImportFileSchema = z.union([
  z.object({ format: z.literal('performance-x-profile'), version: z.literal(1), profile: profileInputSchema }),
  profileInputSchema,
]);

export function parseProfileImport(raw: unknown): ProfileInput {
  const parsed = profileImportFileSchema.parse(raw);
  return 'format' in parsed ? parsed.profile : parsed;
}

export const labelOf = <T extends readonly { id: string; label: string }[]>(list: T, id: string) =>
  list.find((e) => e.id === id)?.label ?? id;
