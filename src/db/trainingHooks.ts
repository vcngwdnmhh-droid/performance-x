import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './database';
import type { CalendarEvent, ChangeLogEntry, MediaAsset, Plan, Session, TestResult, WorkoutTemplate } from '@/validation/training';

/** All hooks return `undefined` while loading. Exercise-library hooks live in exerciseHooks.ts (keeps the library out of the start bundle). */

export function useCustomExercises() {
  return useLiveQuery(() => db.customExercises.toArray(), []);
}

export function useTemplates(): WorkoutTemplate[] | undefined {
  return useLiveQuery(() => db.templates.orderBy('updatedAt').reverse().toArray(), []);
}

export function useTemplate(id: string | undefined): WorkoutTemplate | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.templates.get(id)) ?? null) : null), [id]);
}

export function usePlans(): Plan[] | undefined {
  return useLiveQuery(() => db.plans.toArray(), []);
}

export function useActivePlan(): Plan | null | undefined {
  return useLiveQuery(async () => {
    const id = (await db.meta.get('activePlanId'))?.value;
    return id ? ((await db.plans.get(id)) ?? null) : null;
  }, []);
}

export function useActiveSession(): Session | null | undefined {
  return useLiveQuery(async () => (await db.sessions.where('status').equals('active').first()) ?? null, []);
}

export function useSession(id: string | undefined): Session | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.sessions.get(id)) ?? null) : null), [id]);
}

/** Completed sessions, newest first. */
export function useCompletedSessions(): Session[] | undefined {
  return useLiveQuery(async () => (await db.sessions.where('status').equals('completed').toArray()).sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1)), []);
}

export function useCalendarEvents(): CalendarEvent[] | undefined {
  return useLiveQuery(() => db.calendarEvents.toArray(), []);
}

export function useTestResults(): TestResult[] | undefined {
  return useLiveQuery(() => db.testResults.toArray(), []);
}

export function useChangeLog(): ChangeLogEntry[] | undefined {
  return useLiveQuery(() => db.changeLog.orderBy('at').reverse().toArray(), []);
}

export function useMedia(exerciseId: string | undefined): MediaAsset[] | undefined {
  return useLiveQuery(async () => (exerciseId ? db.media.where('exerciseId').equals(exerciseId).toArray() : []), [exerciseId]);
}
