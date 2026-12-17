import { db } from './database';
import { createId } from '@/core/ids';
import {
  calendarEventSchema,
  changeLogSchema,
  customExerciseSchema,
  mediaSchema,
  planSchema,
  sessionSchema,
  templateSchema,
  testResultSchema,
  type CalendarEvent,
  type CustomExercise,
  type MediaAsset,
  type Plan,
  type Session,
  type TestResult,
  type WorkoutTemplate,
} from '@/validation/training';

/**
 * Persistence for the training engine. Every write is validated with Zod
 * first; invalid data never reaches IndexedDB.
 */

const ACTIVE_PLAN_KEY = 'activePlanId';

/* ───────────── Templates & plans ───────────── */

export async function saveTemplate(tpl: WorkoutTemplate, now = new Date()): Promise<WorkoutTemplate> {
  const data = templateSchema.parse({ ...tpl, updatedAt: now.toISOString() });
  await db.templates.put(data);
  return data;
}

/** Deletes a template; plan days that used it become rest days. History keeps its snapshot. */
export async function deleteTemplate(id: string, now = new Date()): Promise<void> {
  await db.transaction('rw', db.templates, db.plans, db.calendarEvents, async () => {
    await db.templates.delete(id);
    const plans = await db.plans.toArray();
    for (const p of plans) {
      if (p.days.includes(id)) await db.plans.put({ ...p, days: p.days.map((d) => (d === id ? null : d)), updatedAt: now.toISOString() });
    }
    const evs = await db.calendarEvents.toArray();
    await db.calendarEvents.bulkDelete(evs.filter((e) => 'templateId' in e && e.templateId === id).map((e) => e.id));
  });
}

export async function getActivePlanId(): Promise<string | null> {
  return (await db.meta.get(ACTIVE_PLAN_KEY))?.value || null;
}

export async function setActivePlan(planId: string | null): Promise<void> {
  if (planId === null) await db.meta.delete(ACTIVE_PLAN_KEY);
  else await db.meta.put({ key: ACTIVE_PLAN_KEY, value: planId });
}

export async function savePlan(plan: Plan, now = new Date()): Promise<Plan> {
  const data = planSchema.parse({ ...plan, updatedAt: now.toISOString() });
  await db.plans.put(data);
  return data;
}

/** Stores a generated plan with its templates and makes it the active plan. */
export async function applyPlanDraft(plan: Plan, templates: WorkoutTemplate[]): Promise<void> {
  const p = planSchema.parse(plan);
  const ts = templates.map((t) => templateSchema.parse(t));
  await db.transaction('rw', db.plans, db.templates, db.meta, async () => {
    await db.templates.bulkPut(ts);
    await db.plans.put(p);
    await db.meta.put({ key: ACTIVE_PLAN_KEY, value: p.id });
  });
}

export async function deletePlan(id: string): Promise<void> {
  await db.transaction('rw', db.plans, db.meta, async () => {
    await db.plans.delete(id);
    if ((await getActivePlanId()) === id) await db.meta.delete(ACTIVE_PLAN_KEY);
  });
}

/* ───────────── Sessions ───────────── */

export async function saveSession(s: Session): Promise<Session> {
  const data = sessionSchema.parse(s);
  await db.sessions.put(data);
  return data;
}

export async function getActiveSession(): Promise<Session | undefined> {
  return db.sessions.where('status').equals('active').first();
}

export async function deleteSession(id: string): Promise<void> {
  await db.sessions.delete(id);
}

/* ───────────── Calendar & tests ───────────── */

export async function addCalendarEvent(ev: CalendarEvent): Promise<void> {
  await db.calendarEvents.put(calendarEventSchema.parse(ev));
}

export async function removeCalendarEvent(id: string): Promise<void> {
  await db.calendarEvents.delete(id);
}

export async function addTestResult(r: TestResult): Promise<void> {
  await db.testResults.put(testResultSchema.parse(r));
}

export async function deleteTestResult(id: string): Promise<void> {
  await db.testResults.delete(id);
}

/* ───────────── Custom exercises & media ───────────── */

export async function saveCustomExercise(ex: CustomExercise, now = new Date()): Promise<CustomExercise> {
  const data = customExerciseSchema.parse({ ...ex, updatedAt: now.toISOString() });
  await db.customExercises.put(data);
  return data;
}

/**
 * Custom exercises are archived, not hard-deleted, while history or templates
 * reference them (stable IDs). Unreferenced ones are deleted with their media.
 */
export async function removeCustomExercise(id: string, now = new Date()): Promise<'archived' | 'deleted'> {
  return db.transaction('rw', db.customExercises, db.media, db.sessions, db.templates, async () => {
    const usedInSessions = (await db.sessions.filter((s) => s.items.some((i) => i.exerciseId === id)).count()) > 0;
    const usedInTemplates = (await db.templates.filter((t) => t.items.some((i) => i.exerciseId === id)).count()) > 0;
    if (usedInSessions || usedInTemplates) {
      const ex = await db.customExercises.get(id);
      if (ex) await db.customExercises.put({ ...ex, archived: true, updatedAt: now.toISOString() });
      return 'archived';
    }
    await db.media.where('exerciseId').equals(id).delete();
    await db.customExercises.delete(id);
    return 'deleted';
  });
}

export const MAX_MEDIA_BYTES = 50 * 1024 * 1024;

export async function addMedia(exerciseId: string, file: File, now = new Date()): Promise<MediaAsset> {
  const kind = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : null;
  if (!kind) throw new Error('Nur Bilder und Videos sind erlaubt.');
  if (file.size > MAX_MEDIA_BYTES) throw new Error('Datei ist größer als 50 MB.');
  const asset = mediaSchema.parse({
    id: createId('media'),
    exerciseId,
    kind,
    mimeType: file.type.slice(0, 100),
    name: file.name.slice(0, 200),
    size: file.size,
    blob: file,
    createdAt: now.toISOString(),
  });
  await db.media.put(asset);
  return asset;
}

export async function deleteMedia(id: string): Promise<void> {
  await db.media.delete(id);
}

/* ───────────── Change log (Änderungsprotokoll) ───────────── */

/** Applies a template change and records before/after so it can be undone. */
export async function changeTemplate(before: WorkoutTemplate, after: WorkoutTemplate, title: string, reason: string, now = new Date()): Promise<void> {
  const next = templateSchema.parse({ ...after, updatedAt: now.toISOString() });
  const entry = changeLogSchema.parse({ id: createId('chg'), at: now.toISOString(), target: 'template', targetId: before.id, title, reason, before, after: next, undone: false });
  await db.transaction('rw', db.templates, db.changeLog, async () => {
    await db.templates.put(next);
    await db.changeLog.put(entry);
  });
}

export async function undoChange(id: string, now = new Date()): Promise<boolean> {
  return db.transaction('rw', db.templates, db.changeLog, async () => {
    const entry = await db.changeLog.get(id);
    if (!entry || entry.undone || entry.target !== 'template') return false;
    const before = templateSchema.safeParse(entry.before);
    if (!before.success) return false;
    await db.templates.put({ ...before.data, updatedAt: now.toISOString() });
    await db.changeLog.put({ ...entry, undone: true });
    return true;
  });
}
