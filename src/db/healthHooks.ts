import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './database';
import type { DiaryEntry, HealthDay, HealthImport, HealthMetric, HealthWorkout, SleepNight } from '@/validation/health';

/** All hooks return `undefined` while loading. */

export function useHealthDays(metric: HealthMetric | null = null): HealthDay[] | undefined {
  return useLiveQuery(() => (metric ? db.healthDays.where('metric').equals(metric).sortBy('date') : db.healthDays.orderBy('date').toArray()), [metric]);
}

export function useSleepNights(): SleepNight[] | undefined {
  return useLiveQuery(() => db.sleepNights.orderBy('date').toArray(), []);
}

export function useHealthWorkouts(): HealthWorkout[] | undefined {
  return useLiveQuery(() => db.healthWorkouts.orderBy('date').reverse().toArray(), []);
}

export function useHealthImports(): HealthImport[] | undefined {
  return useLiveQuery(() => db.healthImports.orderBy('importedAt').reverse().toArray(), []);
}

export function useDiary(): DiaryEntry[] | undefined {
  return useLiveQuery(() => db.diary.orderBy('date').toArray(), []);
}
