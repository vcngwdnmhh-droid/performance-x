import { db } from './database';
import { createId } from '@/core/ids';
import {
  diaryEntrySchema,
  healthDaySchema,
  healthImportSchema,
  healthWorkoutSchema,
  shortcutFileSchema,
  sleepNightSchema,
  type DiaryEntry,
  type HealthCategory,
  type HealthImport,
  type HealthMetric,
  type SleepNight,
} from '@/validation/health';
import { trackSchema } from '@/validation/performance';
import { HealthAggregator, parseHealthDate, type SleepKind } from '@/modules/health/aggregate';
import type { ImportOutput } from '@/modules/health/importRun';

/** Persistence for the Health Center (V6). Every write is validated (Zod). */

const METRIC_CATEGORY: Record<HealthMetric, HealthCategory> = { steps: 'steps', distance: 'distance', restingHr: 'restingHr', hrv: 'hrv', heartRate: 'heartRate' };

export interface CommitResult {
  importId: string;
  days: number;
  nights: number;
  workouts: number;
  routes: number;
  keptManual: number;
}

/**
 * Writes the confirmed categories of an import in one transaction (ADR-035).
 * Re-importing replaces imported values with the same key; manual entries are
 * never overwritten.
 */
export async function commitHealthImport(out: ImportOutput, categories: readonly HealthCategory[], meta: { origin: 'apple' | 'shortcut'; fileName: string }, now = new Date()): Promise<CommitResult> {
  const iso = now.toISOString();
  const importId = createId('himp');
  const cats = new Set(categories);
  const days = out.days
    .filter((d) => cats.has(METRIC_CATEGORY[d.metric]))
    .map((d) => healthDaySchema.parse({ key: `${d.metric}:${d.date}`, ...d, origin: meta.origin, importId, updatedAt: iso, schemaVersion: 1 }));
  const nights = cats.has('sleep') ? out.nights.map((n) => sleepNightSchema.parse({ ...n, quality: null, note: '', origin: meta.origin, importId, updatedAt: iso, schemaVersion: 1 })) : [];
  const routeByPath = new Map(out.routes.map((r) => [r.path, r.points]));
  const workouts = cats.has('workouts') ? out.workouts : [];
  let keptDays = 0;
  let keptNights = 0;
  let routes = 0;
  await db.transaction('rw', [db.healthDays, db.sleepNights, db.healthWorkouts, db.healthImports, db.tracks], async () => {
    for (const d of days) {
      const cur = await db.healthDays.get(d.key);
      if (cur?.origin === 'manual') keptDays++;
      else await db.healthDays.put(d);
    }
    for (const n of nights) {
      const cur = await db.sleepNights.get(n.date);
      if (cur?.origin === 'manual') keptNights++;
      else await db.sleepNights.put(n);
    }
    for (const w of workouts) {
      const cur = await db.healthWorkouts.get(w.key);
      let routeTrackId = cur?.routeTrackId ?? null;
      const pts = w.routePath ? routeByPath.get(w.routePath) : undefined;
      if (pts && pts.length >= 2) {
        routeTrackId = routeTrackId ?? createId('trk');
        await db.tracks.put(trackSchema.parse({ id: routeTrackId, name: `${w.label} ${w.start.local.slice(0, 10).split('-').reverse().join('.')}`, source: 'health', sessionId: null, startedAt: new Date(w.start.ms).toISOString(), points: pts, recording: false, createdAt: iso, updatedAt: iso, schemaVersion: 1 }));
        routes++;
      }
      await db.healthWorkouts.put(healthWorkoutSchema.parse({ key: w.key, type: w.type, label: w.label, date: w.start.date, start: w.start.local, end: w.end.local, durationMin: w.durationMin, distanceKm: w.distanceKm, source: w.source, routeTrackId, origin: meta.origin, importId, updatedAt: iso, schemaVersion: 1 }));
    }
    const counts: Record<string, number> = {};
    for (const c of cats) counts[c] = c === 'sleep' ? nights.length : c === 'workouts' ? workouts.length : days.filter((d) => METRIC_CATEGORY[d.metric] === c).length;
    await db.healthImports.put(healthImportSchema.parse({ id: importId, origin: meta.origin, fileName: meta.fileName.slice(0, 200), importedAt: iso, categories: [...cats], counts, from: out.from, to: out.to, schemaVersion: 1 } satisfies HealthImport));
  });
  return { importId, days: days.length - keptDays, nights: nights.length - keptNights, workouts: workouts.length, routes, keptManual: keptDays + keptNights };
}

/** Parses the Shortcuts exchange format (ADR-038) into the same output as the Apple import. */
export function parseShortcutJson(text: string): ImportOutput {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('Kein gültiges JSON.');
  }
  const r = shortcutFileSchema.safeParse(raw);
  if (!r.success) throw new Error('Das ist keine gültige PERFORMANCE-X-Gesundheitsdatei (Format „performance-x-health“, Version 1).');
  const agg = new HealthAggregator();
  for (const s of r.data.samples) {
    const start = parseHealthDate(s.start);
    const end = parseHealthDate(s.end);
    const source = s.source ?? 'Kurzbefehl';
    if (!start || !end) {
      agg.ignore();
      continue;
    }
    if (s.type === 'sleep') agg.addSleep({ start, end, kind: (s.stage ?? 'asleep') as SleepKind, source });
    else if (s.value === undefined) agg.ignore();
    else agg.addQuantity(s.type, start, s.type === 'distance' && s.unit === 'm' ? s.value / 1000 : s.value, source);
  }
  return { ...agg.result(), routes: [] };
}

/* ───────────── Manual entries ───────────── */

export async function saveManualNight(n: Omit<SleepNight, 'origin' | 'importId' | 'updatedAt' | 'schemaVersion' | 'source'>, now = new Date()): Promise<SleepNight> {
  const data = sleepNightSchema.parse({ ...n, source: 'Manuell', origin: 'manual', importId: null, updatedAt: now.toISOString(), schemaVersion: 1 });
  await db.sleepNights.put(data);
  return data;
}

export async function saveManualValue(metric: 'restingHr' | 'hrv' | 'steps', date: string, value: number, now = new Date()): Promise<void> {
  await db.healthDays.put(healthDaySchema.parse({ key: `${metric}:${date}`, metric, date, value, min: null, max: null, count: 1, sources: ['Manuell'], origin: 'manual', importId: null, updatedAt: now.toISOString(), schemaVersion: 1 }));
}

export async function deleteNight(date: string): Promise<void> {
  await db.sleepNights.delete(date);
}

export async function deleteHealthDay(key: string): Promise<void> {
  await db.healthDays.delete(key);
}

/** Removes everything that one import wrote (manual data stays). */
export async function deleteHealthImport(importId: string): Promise<void> {
  await db.transaction('rw', [db.healthDays, db.sleepNights, db.healthWorkouts, db.healthImports, db.tracks], async () => {
    await db.healthDays.filter((d) => d.importId === importId).delete();
    await db.sleepNights.filter((n) => n.importId === importId).delete();
    const ws = await db.healthWorkouts.filter((w) => w.importId === importId).toArray();
    await db.tracks.bulkDelete(ws.map((w) => w.routeTrackId).filter((x): x is string => !!x));
    await db.healthWorkouts.bulkDelete(ws.map((w) => w.key));
    await db.healthImports.delete(importId);
  });
}

/* ───────────── Diary ───────────── */

export async function saveDiary(entry: Omit<DiaryEntry, 'updatedAt' | 'schemaVersion'>, now = new Date()): Promise<DiaryEntry> {
  const data = diaryEntrySchema.parse({ ...entry, updatedAt: now.toISOString(), schemaVersion: 1 });
  await db.diary.put(data);
  return data;
}

export async function deleteDiary(date: string): Promise<void> {
  await db.diary.delete(date);
}
