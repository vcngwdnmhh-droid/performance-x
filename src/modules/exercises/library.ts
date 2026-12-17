import type { EquipmentId } from '@/validation/profile';
import type { CategoryId, Exercise, MuscleId } from '@/validation/training';
import { BUILTIN_EXERCISES } from './data';

/**
 * Equipment that practically every home has (a chair, a step, a wall).
 * It counts as available unless the user marks it missing for a session.
 * Documented in docs/DECISIONS.md (ADR-012).
 */
export const ALWAYS_AVAILABLE: readonly EquipmentId[] = ['none', 'furniture'];

export function availableEquipment(profileEquipment: readonly EquipmentId[], missing: readonly EquipmentId[] = []): EquipmentId[] {
  const set = new Set<EquipmentId>([...ALWAYS_AVAILABLE, ...profileEquipment]);
  for (const m of missing) set.delete(m);
  set.add('none');
  return [...set];
}

/** True when all required items and at least one of the alternatives are available. */
export function isAvailable(ex: Pick<Exercise, 'requires' | 'requiresAny'>, equipment: readonly EquipmentId[]): boolean {
  const have = new Set(equipment);
  if (!ex.requires.every((r) => r === 'none' || have.has(r))) return false;
  if (ex.requiresAny.length === 0) return true;
  return ex.requiresAny.some((r) => r === 'none' || have.has(r));
}

/** Library = built-in + user-created exercises. Archived custom exercises stay resolvable. */
export function buildIndex(custom: readonly Exercise[] = []): Map<string, Exercise> {
  const map = new Map<string, Exercise>();
  for (const ex of BUILTIN_EXERCISES) map.set(ex.id, ex);
  for (const ex of custom) map.set(ex.id, ex);
  return map;
}

export interface ExerciseFilter {
  query: string;
  category: CategoryId | null;
  muscle: MuscleId | null;
  difficulty: number | null;
  /** Only exercises doable with this equipment; null = no restriction. */
  equipment: readonly EquipmentId[] | null;
  measure: 'reps' | 'time' | null;
  onlyCustom: boolean;
}

export const emptyFilter = (): ExerciseFilter => ({
  query: '',
  category: null,
  muscle: null,
  difficulty: null,
  equipment: null,
  measure: null,
  onlyCustom: false,
});

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss');

export function filterExercises(list: readonly Exercise[], f: ExerciseFilter): Exercise[] {
  const terms = normalize(f.query.trim()).split(/\s+/).filter(Boolean);
  return list.filter((ex) => {
    if (f.category && ex.category !== f.category) return false;
    if (f.muscle && !ex.primary.includes(f.muscle) && !ex.secondary.includes(f.muscle)) return false;
    if (f.difficulty !== null && ex.difficulty !== f.difficulty) return false;
    if (f.measure && ex.measure !== f.measure) return false;
    if (f.onlyCustom && !ex.custom) return false;
    if (f.equipment && !isAvailable(ex, f.equipment)) return false;
    if (terms.length) {
      const hay = normalize(`${ex.name} ${ex.nameEn} ${ex.family}`);
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });
}

/**
 * Alternatives for an exercise (replacement during a session, missing equipment).
 * Same movement pattern first, then overlapping primary muscles; similar difficulty.
 */
export function findAlternatives(ex: Exercise, all: Iterable<Exercise>, equipment: readonly EquipmentId[], limit = 6): Exercise[] {
  const scored: { ex: Exercise; score: number; diff: number }[] = [];
  for (const cand of all) {
    if (cand.id === ex.id || !isAvailable(cand, equipment)) continue;
    if (cand.measure !== ex.measure && cand.pattern !== ex.pattern) continue;
    const overlap = cand.primary.filter((m) => ex.primary.includes(m)).length;
    const samePattern = cand.pattern === ex.pattern;
    if (!samePattern && overlap === 0) continue;
    const diff = Math.abs(cand.difficulty - ex.difficulty);
    const score = (samePattern ? 10 : 0) + overlap * 3 + (cand.family === ex.family ? 2 : 0) - diff * 2 + (cand.measure === ex.measure ? 1 : 0);
    scored.push({ ex: cand, score, diff });
  }
  // Prefer similar difficulty; widen step by step only if nothing closer exists.
  for (const maxDiff of [1, 2, 4]) {
    const close = scored.filter((s) => s.diff <= maxDiff);
    if (close.length) {
      return close
        .sort((a, b) => b.score - a.score || a.ex.difficulty - b.ex.difficulty || a.ex.name.localeCompare(b.ex.name, 'de'))
        .slice(0, limit)
        .map((s) => s.ex);
    }
  }
  return [];
}

/** Easier/harder variants that exist and are doable with the given equipment. */
export function progressionOf(ex: Exercise, index: Map<string, Exercise>, equipment: readonly EquipmentId[]) {
  const pick = (ids: string[]) => ids.map((id) => index.get(id)).filter((e): e is Exercise => !!e && isAvailable(e, equipment));
  return { easier: pick(ex.easier), harder: pick(ex.harder) };
}
