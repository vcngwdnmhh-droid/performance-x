import { useMemo } from 'react';
import type { Exercise } from '@/validation/training';
import { buildIndex } from '@/modules/exercises/library';
import { BUILTIN_EXERCISES } from '@/modules/exercises/data';
import { useCustomExercises } from './trainingHooks';

/** Exercise index: built-in + custom (including archived, so history stays readable). */
export function useExerciseIndex(): Map<string, Exercise> | undefined {
  const custom = useCustomExercises();
  return useMemo(() => (custom ? buildIndex(custom) : undefined), [custom]);
}

/** Listable exercises: built-in + non-archived custom. */
export function useExerciseList(): Exercise[] | undefined {
  const custom = useCustomExercises();
  return useMemo(() => (custom ? [...BUILTIN_EXERCISES, ...custom.filter((c) => !c.archived)] : undefined), [custom]);
}
