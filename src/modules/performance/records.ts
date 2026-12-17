import type { Session } from '@/validation/training';
import type { ManualRecord } from '@/validation/performance';

/**
 * Personal records (ADR-022): always derived from completed sessions, so a
 * corrected set changes the records immediately. Manual records are merged
 * in separately and stay marked as such.
 */

export type RecordKind = 'reps' | 'hold' | 'weight';
export const RECORD_KIND_LABEL: Record<RecordKind, string> = { reps: 'Wiederholungen (bester Satz)', hold: 'Haltezeit', weight: 'Zusatzgewicht' };

export interface RecordEvent {
  exerciseId: string;
  exerciseName: string;
  kind: RecordKind;
  value: number;
  /** Reps done with the weight (weight records only). */
  reps: number | null;
  date: string;
  at: string;
  sessionId: string;
  logged: boolean;
  /** First value ever for this exercise/kind – documented, but not "broken". */
  first: boolean;
  previous: number | null;
}

export interface ExerciseRecords {
  exerciseId: string;
  exerciseName: string;
  reps: RecordEvent | null;
  hold: RecordEvent | null;
  weight: RecordEvent | null;
  lastTrained: string;
}

export interface RecordBook {
  byExercise: Map<string, ExerciseRecords>;
  /** Every improvement in chronological order. */
  history: RecordEvent[];
}

export function computeRecords(sessions: readonly Session[]): RecordBook {
  const list = sessions.filter((s) => s.status === 'completed').sort((a, b) => (a.startedAt < b.startedAt ? -1 : a.startedAt > b.startedAt ? 1 : a.id < b.id ? -1 : 1));
  const byExercise = new Map<string, ExerciseRecords>();
  const history: RecordEvent[] = [];
  for (const s of list) {
    for (const it of s.items) {
      for (const x of it.sets) {
        if (!x.done) continue;
        const rec = byExercise.get(it.exerciseId) ?? { exerciseId: it.exerciseId, exerciseName: it.exerciseName, reps: null, hold: null, weight: null, lastTrained: s.date };
        rec.lastTrained = s.date > rec.lastTrained ? s.date : rec.lastTrained;
        const candidates: [RecordKind, number | null, number | null][] = [
          ['reps', it.measure === 'reps' && (x.weightKg === null || x.weightKg === 0) ? x.reps : null, null],
          ['hold', x.seconds, null],
          ['weight', x.weightKg !== null && x.weightKg > 0 && x.reps !== null && x.reps > 0 ? x.weightKg : null, x.reps],
        ];
        for (const [kind, value, reps] of candidates) {
          if (value === null || value <= 0) continue;
          const prev = rec[kind];
          // Weight ties are broken by more reps with the same weight.
          const better = !prev || value > prev.value || (kind === 'weight' && value === prev.value && (reps ?? 0) > (prev.reps ?? 0));
          if (!better) continue;
          const ev: RecordEvent = { exerciseId: it.exerciseId, exerciseName: it.exerciseName, kind, value, reps, date: s.date, at: x.completedAt ?? s.startedAt, sessionId: s.id, logged: s.logged, first: !prev, previous: prev?.value ?? null };
          rec[kind] = ev;
          history.push(ev);
        }
        byExercise.set(it.exerciseId, rec);
      }
    }
  }
  return { byExercise, history };
}

/** Records that were actually broken (not first values), newest first. */
export function recentRecords(book: RecordBook, limit = 5): RecordEvent[] {
  return book.history
    .filter((e) => !e.first)
    .slice()
    .reverse()
    .slice(0, limit);
}

/** Best value for an exercise including manual records of the matching unit. */
export function bestValue(book: RecordBook, manual: readonly ManualRecord[], exerciseId: string, kind: 'reps' | 'hold'): { value: number; source: 'training' | 'manual'; date: string } | null {
  const ev = book.byExercise.get(exerciseId)?.[kind] ?? null;
  const unit = kind === 'reps' ? 'reps' : 's';
  const man = manual.filter((m) => m.exerciseId === exerciseId && m.unit === unit).sort((a, b) => b.value - a.value)[0];
  if (!ev && !man) return null;
  if (man && (!ev || man.value > ev.value)) return { value: man.value, source: 'manual', date: man.date };
  return { value: ev!.value, source: 'training', date: ev!.date };
}

export function formatRecord(kind: RecordKind, value: number, reps: number | null = null): string {
  if (kind === 'hold') return value >= 60 ? `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')} min` : `${value} s`;
  if (kind === 'weight') return `+${value} kg${reps ? ` × ${reps}` : ''}`;
  return `${value} Wdh.`;
}
