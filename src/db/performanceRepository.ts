import { db } from './database';
import { createId } from '@/core/ids';
import {
  goalSchema,
  manualRecordSchema,
  MAX_TRACK_POINTS,
  STAT_CARD_IDS,
  statsLayoutSchema,
  trackPointSchema,
  trackSchema,
  type Goal,
  type ManualRecord,
  type StatsLayout,
  type Track,
  type TrackPoint,
} from '@/validation/performance';

/** Persistence for the Performance Center (V4). Every write is validated. */

/* ───────────── Goals ───────────── */

export async function saveGoal(goal: Goal, historyText: string | null, now = new Date()): Promise<Goal> {
  const iso = now.toISOString();
  const history = historyText ? [...goal.history, { at: iso, text: historyText }].slice(-200) : goal.history;
  const data = goalSchema.parse({ ...goal, history, updatedAt: iso });
  await db.goals.put(data);
  return data;
}

export async function deleteGoal(id: string): Promise<void> {
  await db.goals.delete(id);
}

/* ───────────── Manual records ───────────── */

export async function addManualRecord(r: Omit<ManualRecord, 'id' | 'createdAt' | 'schemaVersion'>, now = new Date()): Promise<ManualRecord> {
  const data = manualRecordSchema.parse({ ...r, id: createId('mrec'), createdAt: now.toISOString(), schemaVersion: 1 });
  await db.manualRecords.put(data);
  return data;
}

export async function deleteManualRecord(id: string): Promise<void> {
  await db.manualRecords.delete(id);
}

/* ───────────── Tracks ───────────── */

/** Starts a GPS recording. Only one can run at a time; a stale one is finished first. */
export async function startTrack(name: string, sessionId: string | null, now = new Date()): Promise<Track> {
  const iso = now.toISOString();
  const data = trackSchema.parse({ id: createId('trk'), name, source: 'gps', sessionId, startedAt: iso, points: [], recording: true, createdAt: iso, updatedAt: iso, schemaVersion: 1 });
  await db.transaction('rw', db.tracks, async () => {
    const running = await db.tracks.filter((t) => t.recording).toArray();
    for (const t of running) await db.tracks.put({ ...t, recording: false, updatedAt: iso });
    await db.tracks.put(data);
  });
  return data;
}

/** Appends validated points (atomic read-modify-write). Returns false when the track is full or gone. */
export async function appendTrackPoints(id: string, points: TrackPoint[], now = new Date()): Promise<boolean> {
  const valid = points.filter((p) => trackPointSchema.safeParse(p).success);
  return db.transaction('rw', db.tracks, async () => {
    const t = await db.tracks.get(id);
    if (!t || !t.recording) return false;
    const room = MAX_TRACK_POINTS - t.points.length;
    if (room <= 0) return false;
    const pts = [...t.points, ...valid.slice(0, room)];
    const startedAt = t.points.length === 0 && pts[0]?.t != null ? new Date(pts[0].t).toISOString() : t.startedAt;
    await db.tracks.put({ ...t, points: pts, startedAt, updatedAt: now.toISOString() });
    return pts.length < MAX_TRACK_POINTS;
  });
}

/** Ends a recording. Tracks with fewer than 2 points are discarded (nothing measurable). */
export async function finishTrack(id: string, now = new Date()): Promise<Track | null> {
  return db.transaction('rw', db.tracks, async () => {
    const t = await db.tracks.get(id);
    if (!t) return null;
    if (t.points.length < 2) {
      await db.tracks.delete(id);
      return null;
    }
    const data = trackSchema.parse({ ...t, recording: false, updatedAt: now.toISOString() });
    await db.tracks.put(data);
    return data;
  });
}

export async function importTrack(name: string, points: TrackPoint[], now = new Date()): Promise<Track> {
  const iso = now.toISOString();
  const first = points.find((p) => p.t !== null)?.t;
  const data = trackSchema.parse({ id: createId('trk'), name, source: 'gpx', sessionId: null, startedAt: first != null ? new Date(first).toISOString() : iso, points, recording: false, createdAt: iso, updatedAt: iso, schemaVersion: 1 });
  await db.tracks.put(data);
  return data;
}

export async function renameTrack(id: string, name: string, now = new Date()): Promise<void> {
  const t = await db.tracks.get(id);
  if (!t) return;
  await db.tracks.put(trackSchema.parse({ ...t, name, updatedAt: now.toISOString() }));
}

export async function deleteTrack(id: string): Promise<void> {
  await db.tracks.delete(id);
}

/* ───────────── Statistics layout ───────────── */

const LAYOUT_KEY = 'statsLayout';

export const DEFAULT_STATS_LAYOUT: StatsLayout = { order: [...STAT_CARD_IDS], hidden: [], schemaVersion: 1 };

/** Tolerant read: unknown/invalid data falls back to the default; new cards are appended. */
export function normalizeStatsLayout(raw: unknown): StatsLayout {
  const r = statsLayoutSchema.safeParse(raw);
  if (!r.success) return DEFAULT_STATS_LAYOUT;
  const order = [...new Set(r.data.order)];
  for (const id of STAT_CARD_IDS) if (!order.includes(id)) order.push(id);
  return { order, hidden: [...new Set(r.data.hidden)], schemaVersion: 1 };
}

export async function saveStatsLayout(layout: StatsLayout): Promise<void> {
  const data = statsLayoutSchema.parse(layout);
  await db.meta.put({ key: LAYOUT_KEY, value: JSON.stringify(data) });
}

export async function readStatsLayout(): Promise<StatsLayout> {
  const raw = (await db.meta.get(LAYOUT_KEY))?.value;
  if (!raw) return DEFAULT_STATS_LAYOUT;
  try {
    return normalizeStatsLayout(JSON.parse(raw));
  } catch {
    return DEFAULT_STATS_LAYOUT;
  }
}
