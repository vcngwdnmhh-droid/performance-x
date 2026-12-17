import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './database';
import { readStatsLayout } from './performanceRepository';
import type { Goal, ManualRecord, StatsLayout, Track } from '@/validation/performance';

/** All hooks return `undefined` while loading. */

export function useGoals(): Goal[] | undefined {
  return useLiveQuery(() => db.goals.orderBy('updatedAt').reverse().toArray(), []);
}

export function useManualRecords(): ManualRecord[] | undefined {
  return useLiveQuery(() => db.manualRecords.orderBy('date').reverse().toArray(), []);
}

/** Track summaries without the (possibly large) point arrays, newest first. */
export function useTrackList(): (Omit<Track, 'points'> & { pointCount: number })[] | undefined {
  return useLiveQuery(async () => {
    const all = await db.tracks.orderBy('startedAt').reverse().toArray();
    return all.map(({ points, ...rest }) => ({ ...rest, pointCount: points.length }));
  }, []);
}

/** Full tracks (for statistics); only used on pages that need distances. */
export function useTracks(): Track[] | undefined {
  return useLiveQuery(() => db.tracks.toArray(), []);
}

export function useTrack(id: string | undefined): Track | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.tracks.get(id)) ?? null) : null), [id]);
}

export function useRecordingTrack(): Track | null | undefined {
  return useLiveQuery(async () => (await db.tracks.filter((t) => t.recording).first()) ?? null, []);
}

export function useStatsLayout(): StatsLayout | undefined {
  return useLiveQuery(() => readStatsLayout(), []);
}
