import { MUSCLES, type Exercise, type MuscleId, type Session } from '@/validation/training';

/**
 * Muscle map: documented training only (ADR-048). Says nothing about
 * activation, muscle mass or recovery.
 */
export interface MuscleUse {
  id: MuscleId;
  label: string;
  /** Completed sets of exercises that list the muscle as a main muscle. */
  sets: number;
  /** Completed sets where it only supports. */
  assistSets: number;
  /** Days with at least one set as main muscle. */
  days: number;
  /** Last day as main muscle; null = never documented in the range. */
  last: string | null;
  exercises: { id: string; name: string; sets: number }[];
}

export function muscleUse(sessions: readonly Session[], from: string | null, to: string, index: ReadonlyMap<string, Exercise>): Map<MuscleId, MuscleUse> {
  const out = new Map<MuscleId, MuscleUse & { dates: Set<string>; ex: Map<string, { id: string; name: string; sets: number }> }>();
  for (const m of MUSCLES) out.set(m.id, { id: m.id, label: m.label, sets: 0, assistSets: 0, days: 0, last: null, exercises: [], dates: new Set(), ex: new Map() });
  for (const s of sessions) {
    if (s.status !== 'completed' || s.date > to || (from !== null && s.date < from)) continue;
    for (const it of s.items) {
      const ex = index.get(it.exerciseId);
      const done = it.sets.filter((x) => x.done).length;
      if (!ex || !done) continue;
      for (const id of ex.primary) {
        const u = out.get(id)!;
        u.sets += done;
        u.dates.add(s.date);
        if (u.last === null || s.date > u.last) u.last = s.date;
        const e = u.ex.get(ex.id) ?? { id: ex.id, name: it.exerciseName, sets: 0 };
        e.sets += done;
        u.ex.set(ex.id, e);
      }
      for (const id of ex.secondary) out.get(id)!.assistSets += done;
    }
  }
  return new Map([...out].map(([id, { dates, ex, ...u }]) => [id, { ...u, days: dates.size, exercises: [...ex.values()].sort((a, b) => b.sets - a.sets) }]));
}

/** Five steps relative to the most trained muscle of the range. 0 = nothing documented. */
export const LEVELS = [
  { label: 'nichts eingetragen', color: '#4b5672' },
  { label: 'wenig', color: '#1d4ed8' },
  { label: 'mittel', color: '#0ea5e9' },
  { label: 'viel', color: '#22d3a5' },
  { label: 'am meisten', color: '#facc15' },
] as const;

export function levelOf(sets: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (sets <= 0 || max <= 0) return 0;
  const r = sets / max;
  return r > 0.75 ? 4 : r > 0.5 ? 3 : r > 0.25 ? 2 : 1;
}

export const maxSets = (use: ReadonlyMap<MuscleId, MuscleUse>) => Math.max(0, ...[...use.values()].filter((u) => u.id !== 'cardio').map((u) => u.sets));
