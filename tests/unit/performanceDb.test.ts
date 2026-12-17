import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import { deleteAllData, createBackup } from '@/db/backup';
import { addManualRecord, appendTrackPoints, finishTrack, importTrack, readStatsLayout, saveGoal, saveStatsLayout, startTrack } from '@/db/performanceRepository';
import { MAX_TRACK_POINTS, type Goal } from '@/validation/performance';

const NOW = new Date('2026-12-17T18:00:00Z');
const pt = (i: number) => ({ t: NOW.getTime() + i * 5000, lat: 50 + i * 0.0001, lon: 8, ele: null, acc: 5 });

beforeEach(async () => {
  await deleteAllData();
});

describe('performance repository', () => {
  it('records a GPS track, appends points atomically and finishes it', async () => {
    const t = await startTrack('Lauf', null, NOW);
    expect(t.recording).toBe(true);
    expect(await appendTrackPoints(t.id, [pt(0), pt(1)], NOW)).toBe(true);
    // Invalid points are dropped, valid ones kept.
    await appendTrackPoints(t.id, [{ ...pt(2), lat: 500 }, pt(3)], NOW);
    expect((await db.tracks.get(t.id))!.points).toHaveLength(3);
    const done = await finishTrack(t.id, NOW);
    expect(done?.recording).toBe(false);
    expect(await appendTrackPoints(t.id, [pt(4)], NOW)).toBe(false);
  });

  it('discards recordings with fewer than two points and keeps only one recording', async () => {
    const a = await startTrack('A', null, NOW);
    const b = await startTrack('B', null, NOW);
    expect((await db.tracks.get(a.id))!.recording).toBe(false);
    expect((await db.tracks.get(b.id))!.recording).toBe(true);
    await appendTrackPoints(b.id, [pt(0)], NOW);
    expect(await finishTrack(b.id, NOW)).toBeNull();
    expect(await db.tracks.get(b.id)).toBeUndefined();
  });

  it('stops appending at the point limit', async () => {
    const t = await startTrack('Lang', null, NOW);
    const many = Array.from({ length: MAX_TRACK_POINTS }, (_, i) => pt(i));
    expect(await appendTrackPoints(t.id, many, NOW)).toBe(false);
    expect((await db.tracks.get(t.id))!.points).toHaveLength(MAX_TRACK_POINTS);
  });

  it('imports GPX tracks with the time of the first point', async () => {
    const t = await importTrack('Import', [pt(0), pt(1)], NOW);
    expect(t.source).toBe('gpx');
    expect(t.startedAt).toBe(new Date(pt(0).t).toISOString());
  });

  it('validates goals and keeps a history', async () => {
    const goal: Goal = { id: 'g1', title: '20 Liegestütze', kind: 'exercise-reps', exerciseId: 'push-up', testId: null, target: 20, deadline: null, milestones: [], status: 'active', doneAt: null, note: '', history: [], createdAt: NOW.toISOString(), updatedAt: NOW.toISOString(), schemaVersion: 1 };
    const saved = await saveGoal(goal, 'Ziel angelegt', NOW);
    expect(saved.history).toEqual([{ at: NOW.toISOString(), text: 'Ziel angelegt' }]);
    await expect(saveGoal({ ...goal, target: null }, null, NOW)).rejects.toThrow();
    await expect(addManualRecord({ exerciseId: null, label: 'x', value: -1, unit: 'reps', date: '2026-12-01', note: '' }, NOW)).rejects.toThrow();
  });

  it('stores the statistics layout tolerantly', async () => {
    expect((await readStatsLayout()).order[0]).toBe('overview');
    await saveStatsLayout({ order: ['heatmap', 'overview'], hidden: ['xp'], schemaVersion: 1 });
    const l = await readStatsLayout();
    expect(l.order[0]).toBe('heatmap');
    expect(l.hidden).toEqual(['xp']);
    await db.meta.put({ key: 'statsLayout', value: '{kaputt' });
    expect((await readStatsLayout()).order[0]).toBe('overview');
  });

  it('includes V4 tables in the JSON backup', async () => {
    await importTrack('Import', [pt(0), pt(1)], NOW);
    const b = await createBackup(NOW);
    expect(b.dbSchemaVersion).toBe(4);
    expect(Object.keys(b.tables)).toEqual(expect.arrayContaining(['goals', 'manualRecords', 'tracks']));
    expect(b.tables.tracks).toHaveLength(1);
  });
});
