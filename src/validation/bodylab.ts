import { z } from 'zod';

/** V9 – technique lab. Only numbers are stored, never pictures or videos (ADR-051). */
export const TECHNIQUE_EXERCISES = [
  { id: 'push-up', label: 'Liegestütz', kind: 'reps' },
  { id: 'squat', label: 'Kniebeuge', kind: 'reps' },
  { id: 'pull-up', label: 'Klimmzug', kind: 'reps' },
  { id: 'pike-push-up', label: 'Pike Push-up', kind: 'reps' },
  { id: 'lunge', label: 'Ausfallschritt', kind: 'reps' },
  { id: 'plank', label: 'Plank', kind: 'hold' },
] as const;
export const techniqueExerciseSchema = z.enum(['push-up', 'squat', 'pull-up', 'pike-push-up', 'lunge', 'plank']);
export type TechniqueExercise = z.infer<typeof techniqueExerciseSchema>;

const seconds = z.number().min(0).max(3600);
const angle = z.number().min(0).max(180);

export const repSchema = z.object({
  /** Seconds since the start of the recording. */
  start: seconds,
  turn: seconds,
  end: seconds,
  /** Estimated joint angle at the deepest point and at the end. */
  minAngle: angle,
  maxAngle: angle,
  /** Mean visibility of the needed joints, 0–1. */
  quality: z.number().min(0).max(1),
});
export type Rep = z.infer<typeof repSchema>;

export const techniqueResultSchema = z.object({
  id: z.string().min(1).max(80),
  at: z.iso.datetime(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  exercise: techniqueExerciseSchema,
  source: z.enum(['camera', 'video']),
  /** What was detected … */
  autoReps: z.number().int().min(0).max(1000).nullable(),
  autoHoldSec: seconds.nullable(),
  /** … and what the user confirmed or corrected. */
  reps: z.number().int().min(0).max(1000).nullable(),
  holdSec: seconds.nullable(),
  detail: z.array(repSchema).max(1000),
  quality: z.number().min(0).max(1).nullable(),
  note: z.string().max(300),
  schemaVersion: z.literal(1),
});
export type TechniqueResult = z.infer<typeof techniqueResultSchema>;
