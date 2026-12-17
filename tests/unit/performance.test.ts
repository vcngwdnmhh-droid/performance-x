import { describe, expect, it } from 'vitest';
import { buildIndex } from '@/modules/exercises/library';
import * as S from '@/modules/training/session';
import { buckets, heatmap, loadSeries, muscleDistribution, outdoorStats, overview, rangeFor, series } from '@/modules/performance/stats';
import { bestValue, computeRecords, formatRecord, recentRecords } from '@/modules/performance/records';
import { daysLeft, goalProgress, recentFrequency } from '@/modules/performance/goals';
import { buildWrapped, shiftPeriod, wrapPeriod } from '@/modules/performance/wrapped';
import { downsample, elevationProfile, GpxError, haversineKm, parseGpx, projectTrack, trackStats } from '@/modules/performance/gps';
import { csvCell, sessionsCsv, setsCsv } from '@/modules/performance/exportData';
import { normalizeStatsLayout } from '@/db/performanceRepository';
import { goalSchema, type Goal, type TrackPoint } from '@/validation/performance';
import { sessionSchema, type Session } from '@/validation/training';

const NOW = new Date('2026-12-17T18:00:00'); // Thursday
const index = buildIndex();
let n = 0;
const ids = (p: string) => `${p}-${++n}`;

interface SetSpec {
  reps?: number;
  seconds?: number;
  kg?: number;
  rpe?: number;
  km?: number;
}

/** Builds a valid completed session on `date` (local) with the given sets per exercise. */
function session(date: string, minutes: number, exercises: Record<string, SetSpec[]>, o: { mode?: Session['mode']; logged?: boolean } = {}): Session {
  const start = new Date(`${date}T10:00:00`);
  let s = S.startEmpty(o.mode ?? 'standard', `Einheit ${date}`, { now: start, date, planned: false, checkin: null, ids });
  for (const [id, sets] of Object.entries(exercises)) {
    const ex = index.get(id);
    if (!ex) throw new Error(`missing ${id}`);
    const item = S.itemFromExercise(ex, { block: 'main', sets: sets.length, reps: [5, 10], seconds: 30, restSec: 60, group: null }, ids);
    s = { ...s, items: [...s.items, item] };
    sets.forEach((v, i) => {
      s = S.completeSet(s, item.id, item.sets[i]!.id, { reps: v.reps ?? null, seconds: v.seconds ?? null, weightKg: v.kg ?? null, rpe: v.rpe ?? null, distanceKm: v.km ?? null }, start);
    });
  }
  s = S.finish(s, new Date(start.getTime() + minutes * 60_000));
  return sessionSchema.parse({ ...s, logged: o.logged ?? false });
}

const A = session('2026-12-01', 40, { 'push-up': [{ reps: 10, rpe: 7 }, { reps: 12, rpe: 8 }], plank: [{ seconds: 40 }] });
const B = session('2026-12-08', 50, { 'push-up': [{ reps: 14 }], plank: [{ seconds: 35 }], 'pull-up': [{ reps: 3, kg: 5 }] });
const C = session('2026-12-15', 30, { 'push-up': [{ reps: 13 }], 'pull-up': [{ reps: 4, kg: 5 }] }, { logged: true });
const ALL = [A, B, C];

describe('statistics', () => {
  it('builds ranges for all periods', () => {
    expect(rangeFor('7', NOW)).toEqual({ from: '2026-12-11', to: '2026-12-17' });
    expect(rangeFor('all', NOW)).toEqual({ from: null, to: '2026-12-17' });
    expect(rangeFor('custom', NOW, { from: '2026-12-10', to: '2026-12-01' })).toEqual({ from: '2026-12-01', to: '2026-12-10' });
  });

  it('summarises real data and keeps missing values null', () => {
    const o = overview(ALL, rangeFor('30', NOW));
    expect(o.sessions).toBe(3);
    expect(o.minutes).toBe(120);
    expect(o.sets).toBe(8);
    expect(o.reps).toBe(10 + 12 + 14 + 3 + 13 + 4);
    expect(o.holdSec).toBe(75);
    expect(o.volumeKg).toBe(35);
    expect(o.distanceKm).toBeNull();
    expect(o.avgRpe).toBe(7.5);
    expect(o.logged).toBe(1);
    expect(o.perWeek).toBe(0.7);
    const empty = overview([], rangeFor('7', NOW));
    expect(empty).toMatchObject({ sessions: 0, minutes: null, reps: null, holdSec: null, perWeek: null, avgRpe: null });
  });

  it('chooses daily, weekly and monthly buckets', () => {
    expect(buckets(rangeFor('7', NOW), [])).toHaveLength(7);
    const weekly = buckets(rangeFor('90', NOW), []);
    expect(weekly.length).toBeGreaterThanOrEqual(13);
    expect(new Date(`${weekly[0]!.from}T12:00:00`).getDay()).toBe(1);
    expect(buckets(rangeFor('365', NOW), [])).toHaveLength(13);
  });

  it('series and load: no RPE → null, no training → 0', () => {
    const r = rangeFor('30', NOW);
    const s = series(ALL, r, 'sessions');
    expect(s.reduce((a, p) => a + (p.value ?? 0), 0)).toBe(3);
    const load = loadSeries(ALL, r);
    const byLabel = (d: string) => load[buckets(r, ALL).findIndex((b) => b.from === d)]!.value;
    expect(byLabel('2026-12-01')).toBe(300); // 7.5 × 40
    expect(byLabel('2026-12-08')).toBeNull(); // trained, but no RPE
    expect(byLabel('2026-12-02')).toBe(0);
  });

  it('distributes sets on primary muscles', () => {
    const m = muscleDistribution(ALL, rangeFor('all', NOW), index);
    expect(m[0]!.sets).toBeGreaterThan(0);
    expect(m.find((x) => x.id === 'chest')?.sets).toBe(4);
  });

  it('outdoor distance: sets plus tracks, unknown stays null', () => {
    const run = session('2026-12-10', 30, { 'jogging-easy': [{ seconds: 1800, km: 5 }] }, { mode: 'outdoor' });
    const r = rangeFor('30', NOW);
    expect(outdoorStats(ALL, r, index, []).distanceKm).toBeNull();
    expect(outdoorStats([...ALL, run], r, index, [{ date: '2026-12-12', km: 2.5, sessionId: null }])).toMatchObject({ sessions: 1, distanceKm: 7.5 });
    // A track linked to a session that already has distances is not counted twice.
    expect(outdoorStats([run], r, index, [{ date: '2026-12-10', km: 5, sessionId: run.id }]).distanceKm).toBe(5);
  });

  it('heatmap covers 53 weeks ending this week', () => {
    const h = heatmap(ALL, NOW);
    expect(h).toHaveLength(53);
    const days = h.flat();
    expect(days.find((d) => d.date === '2026-12-08')?.count).toBe(1);
    expect(days.at(-1)!.future).toBe(true); // Sunday after Thursday
  });
});

describe('records', () => {
  const book = computeRecords(ALL);

  it('derives bests per exercise and kind', () => {
    const pu = book.byExercise.get('push-up')!;
    expect(pu.reps?.value).toBe(14);
    expect(pu.reps?.date).toBe('2026-12-08');
    expect(book.byExercise.get('plank')!.hold?.value).toBe(40);
    const w = book.byExercise.get('pull-up')!.weight!;
    expect(w).toMatchObject({ value: 5, reps: 4, date: '2026-12-15', logged: true });
    // Weighted pull-ups are no bodyweight rep record.
    expect(book.byExercise.get('pull-up')!.reps).toBeNull();
  });

  it('lists broken records newest first, without first values', () => {
    const recent = recentRecords(book);
    expect(recent.map((e) => `${e.exerciseId}:${e.kind}:${e.value}`)).toEqual(['pull-up:weight:5', 'push-up:reps:14', 'push-up:reps:12']);
    expect(recent[1]!.previous).toBe(12);
  });

  it('recalculates when a set is corrected', () => {
    const fixed = { ...B, items: B.items.map((i) => (i.exerciseId === 'push-up' ? { ...i, sets: i.sets.map((x) => ({ ...x, reps: 9 })) } : i)) };
    expect(computeRecords([A, fixed, C]).byExercise.get('push-up')!.reps?.value).toBe(13);
  });

  it('merges manual records and formats values', () => {
    const manual = [{ id: 'm', exerciseId: 'push-up', label: 'Alt', value: 20, unit: 'reps' as const, date: '2026-01-01', note: '', createdAt: NOW.toISOString(), schemaVersion: 1 as const }];
    expect(bestValue(book, manual, 'push-up', 'reps')).toEqual({ value: 20, source: 'manual', date: '2026-01-01' });
    expect(bestValue(book, [], 'push-up', 'reps')?.source).toBe('training');
    expect(bestValue(book, [], 'squat', 'reps')).toBeNull();
    expect(formatRecord('hold', 95)).toBe('1:35 min');
    expect(formatRecord('weight', 5, 4)).toBe('+5 kg × 4');
  });
});

describe('goals', () => {
  const book = computeRecords(ALL);
  const base = (g: Partial<Goal>): Goal =>
    goalSchema.parse({ id: 'g', title: 'Ziel', kind: 'exercise-reps', exerciseId: 'push-up', testId: null, target: 20, deadline: null, milestones: [], status: 'active', doneAt: null, note: '', history: [], createdAt: NOW.toISOString(), updatedAt: NOW.toISOString(), schemaVersion: 1, ...g });
  const ctx = { book, manual: [], sessions: ALL, tests: [], now: NOW };

  it('rejects incomplete goals', () => {
    expect(() => base({ kind: 'test', testId: null })).toThrow();
    expect(() => base({ target: null })).toThrow();
    expect(base({ kind: 'custom', exerciseId: null, target: null }).kind).toBe('custom');
  });

  it('computes progress and milestones from real data', () => {
    const g = base({ milestones: [{ id: 'm1', label: '12', value: 12, reachedAt: null }, { id: 'm2', label: '18', value: 18, reachedAt: null }] });
    const p = goalProgress(g, ctx);
    expect(p).toMatchObject({ current: 14, percent: 70, reached: false, milestonesReached: ['m1'] });
  });

  it('shows "no data" instead of 0', () => {
    expect(goalProgress(base({ exerciseId: 'squat' }), ctx)).toMatchObject({ current: null, percent: null, reached: false });
    expect(goalProgress(base({ kind: 'frequency', exerciseId: null, target: 3 }), { ...ctx, sessions: [] }).current).toBeNull();
  });

  it('frequency, tests, custom and deadlines', () => {
    expect(recentFrequency(ALL, NOW)).toBe(0.8);
    const t = goalProgress(base({ kind: 'test', exerciseId: null, testId: 'push-ups-clean', target: 15 }), { ...ctx, tests: [{ id: 't', testId: 'push-ups-clean', date: '2026-12-10', value: 16, rested: true, warmedUp: true, note: '', createdAt: NOW.toISOString() }] });
    expect(t).toMatchObject({ current: 16, reached: true, percent: 100 });
    expect(goalProgress(base({ kind: 'custom', exerciseId: null, target: null, status: 'done' }), ctx).percent).toBe(100);
    expect(daysLeft(base({ deadline: '2026-12-24' }), NOW)).toBe(7);
    expect(daysLeft(base({}), NOW)).toBeNull();
  });
});

describe('wrapped', () => {
  it('builds periods and navigates', () => {
    const w = wrapPeriod('week', NOW);
    expect(w.range).toEqual({ from: '2026-12-14', to: '2026-12-20' });
    expect(shiftPeriod(w, -1).range.from).toBe('2026-12-07');
    expect(wrapPeriod('month', NOW).range).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(shiftPeriod(wrapPeriod('month', new Date('2026-01-15T12:00:00')), -1).range.from).toBe('2025-12-01');
    expect(wrapPeriod('year', NOW).range).toEqual({ from: '2026-01-01', to: '2026-12-31' });
  });

  it('summarises only real data and compares only with trained periods', () => {
    const book = computeRecords(ALL);
    const month = buildWrapped(ALL, index, book, wrapPeriod('month', NOW), NOW);
    expect(month.stats.sessions).toBe(3);
    expect(month.longest).toMatchObject({ minutes: 50, date: '2026-12-08' });
    expect(month.topExercises[0]).toEqual({ name: 'Liegestütz', sets: 4 });
    expect(month.records).toHaveLength(3);
    expect(month.previous).toBeNull();
    expect(month.running).toBe(true);
    const week = buildWrapped(ALL, index, book, wrapPeriod('week', NOW), NOW);
    expect(week.stats.sessions).toBe(1);
    expect(week.previous?.sessions).toBe(1);
  });
});

describe('gps', () => {
  const p = (t: number | null, lat: number, lon: number, ele: number | null = null, acc: number | null = 5): TrackPoint => ({ t, lat, lon, ele, acc });

  it('measures distance with the haversine formula', () => {
    expect(haversineKm({ lat: 52.52, lon: 13.405 }, { lat: 48.137, lon: 11.575 })).toBeCloseTo(504, 0);
  });

  it('marks gaps, ignores inaccurate points and smooths elevation', () => {
    const t0 = 1_000_000;
    const pts = [p(t0, 50, 8, 100), p(t0 + 10_000, 50.001, 8, 101), p(t0 + 20_000, 50.002, 8, 110), p(t0 + 25_000, 50.5, 8, 110, 500), p(t0 + 90_000, 50.003, 8, 104), p(t0 + 100_000, 50.004, 8, 104)];
    const s = trackStats(pts);
    expect(s.gaps).toHaveLength(1);
    expect(s.gaps[0]!.ms).toBe(70_000);
    expect(s.distanceKm).toBeCloseTo(0.333, 2); // 3 × 111 m, gap and the 500 m-accuracy point excluded
    expect(s.durationMs).toBe(100_000);
    expect(s.movingMs).toBe(30_000);
    expect(s.elevationGainM).toBe(10);
    expect(s.elevationLossM).toBe(6);
    const proj = projectTrack(pts, 300, 200);
    expect(proj.segments).toHaveLength(2);
    expect(proj.gapLines).toHaveLength(1);
    expect(elevationProfile(pts).map((e) => e.ele)).toEqual([100, 101, 110, 104, 104]);
  });

  it('returns null values without times or elevation', () => {
    const s = trackStats([p(null, 50, 8, null, null), p(null, 50.01, 8, null, null)]);
    expect(s).toMatchObject({ durationMs: null, movingMs: null, avgKmh: null, elevationGainM: null, minEle: null });
    expect(s.distanceKm).toBeGreaterThan(1);
  });

  it('uses a larger gap threshold for imported GPX (smart recording)', () => {
    const t0 = 1_000_000;
    const sparse = Array.from({ length: 10 }, (_, i) => p(t0 + i * 60_000, 50 + i * 0.001, 8, null, null));
    expect(trackStats(sparse).gaps).toHaveLength(9);
    const gpx = trackStats(sparse, 300_000);
    expect(gpx.gaps).toHaveLength(0);
    expect(gpx.distanceKm).toBeCloseTo(1.0, 1);
  });

  it('keeps gaps visible when a long track is thinned for drawing', () => {
    const t0 = 1_000_000;
    const long = Array.from({ length: 20_000 }, (_, i) => p(t0 + i * 1000 + (i >= 10_000 ? 120_000 : 0), 50 + i * 0.00001, 8 + (i % 7) * 0.00001));
    const proj = projectTrack(long, 600, 400, { maxPoints: 1000 });
    expect(proj.segments).toHaveLength(2);
    expect(proj.gapLines).toHaveLength(1);
    const drawn = proj.segments.reduce((n, seg) => n + seg.split(' ').length, 0);
    expect(drawn).toBeLessThanOrEqual(1002);
  });

  it('downsamples keeping first and last', () => {
    const d = downsample(Array.from({ length: 10_000 }, (_, i) => i), 100);
    expect(d).toHaveLength(100);
    expect(d[0]).toBe(0);
    expect(d.at(-1)).toBe(9999);
  });

  it('parses valid GPX and rejects untrusted garbage', () => {
    const gpx = `<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Runde</name><trkseg>
      <trkpt lat="50.0" lon="8.0"><ele>100</ele><time>2026-12-01T10:00:00Z</time></trkpt>
      <trkpt lat="50.001" lon="8.0"><ele>102.5</ele><time>2026-12-01T10:00:10Z</time></trkpt>
      <trkpt lat="999" lon="8.0"></trkpt>
      <trkpt lat="50.002" lon="8.0"></trkpt></trkseg></trk></gpx>`;
    const r = parseGpx(gpx);
    expect(r.name).toBe('Runde');
    expect(r.points).toHaveLength(3);
    expect(r.points[0]).toMatchObject({ lat: 50, ele: 100, t: Date.parse('2026-12-01T10:00:00Z') });
    expect(r.points[2]).toMatchObject({ ele: null, t: null });
    expect(() => parseGpx('<html><script>alert(1)</script></html>')).toThrow(GpxError);
    expect(() => parseGpx('kein xml <<<')).toThrow(GpxError);
    expect(() => parseGpx('<gpx></gpx>')).toThrow(/keine Streckenpunkte/);
  });
});

describe('exports', () => {
  it('escapes CSV cells and neutralises formulas', () => {
    expect(csvCell('a;b')).toBe('"a;b"');
    expect(csvCell('Er sagte "hi"')).toBe('"Er sagte ""hi"""');
    expect(csvCell('x"y;')).toBe('"x""y;"');
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('-5')).toBe("'-5");
    expect(csvCell(-5)).toBe('-5');
    expect(csvCell(2.5)).toBe('2,5');
    expect(csvCell(null)).toBe('');
  });

  it('writes one row per set and per session', () => {
    const sets = setsCsv(ALL).trimEnd().split('\r\n');
    expect(sets[0]!.startsWith('\uFEFFDatum;')).toBe(true);
    expect(sets).toHaveLength(1 + 8);
    expect(sets.at(-1)).toContain(';ja;');
    const sess = sessionsCsv(ALL).trimEnd().split('\r\n');
    expect(sess).toHaveLength(4);
    expect(sess[1]).toContain('2026-12-01');
  });
});

describe('stats layout', () => {
  it('falls back to default and appends new cards', () => {
    expect(normalizeStatsLayout('kaputt').order[0]).toBe('overview');
    const l = normalizeStatsLayout({ order: ['heatmap', 'overview'], hidden: ['xp'], schemaVersion: 1 });
    expect(l.order.slice(0, 2)).toEqual(['heatmap', 'overview']);
    expect(l.order).toContain('goals');
    expect(l.hidden).toEqual(['xp']);
  });
});
