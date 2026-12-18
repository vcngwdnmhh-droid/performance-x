import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import { deleteAllData } from '@/db/backup';
import { commitHealthImport, deleteHealthImport, parseShortcutJson, saveDiary, saveManualNight } from '@/db/healthRepository';
import { labSeries, median, recovery, sleepRecommendation, sleepStats } from '@/modules/health/analysis';
import type { ImportOutput } from '@/modules/health/importRun';
import type { DiaryEntry, HealthDay, SleepNight } from '@/validation/health';

const NOW = new Date('2026-12-18T09:00:00');
const iso = NOW.toISOString();

const day = (metric: HealthDay['metric'], date: string, value: number): HealthDay => ({ key: `${metric}:${date}`, metric, date, value, min: null, max: null, count: 1, sources: ['W'], origin: 'apple', importId: null, updatedAt: iso, schemaVersion: 1 });
const night = (date: string, start: string, end: string, asleepMin: number): SleepNight => ({ date, start, end, asleepMin, inBedMin: null, awakeMin: null, stages: null, source: 'W', quality: null, note: '', origin: 'apple', importId: null, updatedAt: iso, schemaVersion: 1 });
const diaryE = (date: string, p: Partial<DiaryEntry>): DiaryEntry => ({ date, energy: null, mood: null, stress: null, soreness: null, sick: false, symptoms: '', note: '', updatedAt: iso, schemaVersion: 1, ...p });
const dates = (n: number) => Array.from({ length: n }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`);

describe('sleep lab', () => {
  it('recommends by age without inventing an age', () => {
    expect(sleepRecommendation(17)).toMatchObject({ min: 8, max: 10 });
    expect(sleepRecommendation(null)).toMatchObject({ min: 8, max: 10 });
    expect(sleepRecommendation(25)).toMatchObject({ min: 7, max: 9 });
  });

  it('computes averages around midnight and a coarse regularity', () => {
    const ns = [night('2026-12-10', '2026-12-09 23:30', '2026-12-10 07:30', 470), night('2026-12-11', '2026-12-11 00:30', '2026-12-11 08:00', 440), night('2026-12-12', '2026-12-11 23:00', '2026-12-12 07:00', 480)];
    const s = sleepStats(ns, '2026-12-01', '2026-12-31', { min: 8, max: 10 });
    expect(s).toMatchObject({ nights: 3, avgAsleepMin: 463, avgBedtime: '23:40', regularity: 'eher regelmäßig', inRecommendation: 1 });
    expect(sleepStats([], '2026-12-01', '2026-12-31', { min: 8, max: 10 })).toMatchObject({ nights: 0, avgAsleepMin: null, regularity: null });
  });
});

describe('recovery', () => {
  const base = { nights: [] as SleepNight[], diary: [] as DiaryEntry[], sessions: [], age: 17, now: NOW };
  it('says "zu wenig Daten" instead of guessing', () => {
    expect(recovery({ ...base, days: [] }).status).toBe('zu wenig Daten');
  });

  it('flags an elevated resting heart rate and short sleep against the personal baseline', () => {
    const days = [...dates(17).map((d) => day('restingHr', d, 58)), day('restingHr', '2026-12-18', 66)];
    const r = recovery({ ...base, days, nights: [night('2026-12-18', '2026-12-18 01:00', '2026-12-18 06:30', 330)] });
    expect(r.status).toBe('eher erschöpft');
    expect(r.signals.map((s) => s.label)).toEqual(['Ruhepuls', 'Schlaf']);
    expect(JSON.stringify(r)).not.toMatch(/%/);
  });

  it('good sleep and normal values give "gut erholt"; illness always "eher erschöpft"', () => {
    const days = [...dates(17).map((d) => day('restingHr', d, 60)), day('restingHr', '2026-12-18', 57)];
    const nights = [night('2026-12-18', '2026-12-17 22:30', '2026-12-18 07:30', 520)];
    expect(recovery({ ...base, days, nights }).status).toBe('gut erholt');
    const sick = recovery({ ...base, days, nights, diary: [diaryE('2026-12-18', { sick: true })] });
    expect(sick.status).toBe('eher erschöpft');
    expect(sick.advice).toMatch(/Pause/);
  });

  it('median works for odd and even lists', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(median([])).toBeNull();
  });
});

describe('analysis lab', () => {
  it('returns one value per day and null for missing data', () => {
    const s = labSeries('restingHr', { days: [day('restingHr', '2026-12-17', 59)], nights: [], diary: [], sessions: [] }, NOW, 3);
    expect(s).toEqual([
      { date: '2026-12-16', value: null },
      { date: '2026-12-17', value: 59 },
      { date: '2026-12-18', value: null },
    ]);
    expect(labSeries('training', { days: [], nights: [], diary: [], sessions: [] }, NOW, 2).every((x) => x.value === null)).toBe(true);
  });
});

describe('health repository', () => {
  beforeEach(async () => {
    await deleteAllData();
  });
  const out = (): ImportOutput => ({
    days: [
      { metric: 'steps', date: '2026-12-10', value: 8000, min: null, max: null, count: 10, sources: ['iPhone'] },
      { metric: 'restingHr', date: '2026-12-10', value: 58, min: 58, max: 58, count: 1, sources: ['Watch'] },
    ],
    nights: [{ date: '2026-12-11', start: '2026-12-10 23:00', end: '2026-12-11 07:00', asleepMin: 450, inBedMin: 480, awakeMin: 10, stages: { core: 200, deep: 80, rem: 170 }, source: 'Watch' }],
    workouts: [],
    routes: [],
    counts: { sleep: 6, restingHr: 1, hrv: 0, heartRate: 0, steps: 10, distance: 0, workouts: 0 },
    from: '2026-12-10',
    to: '2026-12-11',
    sources: ['Watch', 'iPhone'],
    ignored: 0,
  });

  it('stores only the chosen categories and is idempotent on re-import', async () => {
    await commitHealthImport(out(), ['sleep', 'steps'], { origin: 'apple', fileName: 'export.zip' }, NOW);
    expect(await db.healthDays.count()).toBe(1);
    expect(await db.sleepNights.count()).toBe(1);
    await commitHealthImport(out(), ['sleep', 'steps'], { origin: 'apple', fileName: 'export.zip' }, NOW);
    expect(await db.healthDays.count()).toBe(1);
    expect(await db.sleepNights.count()).toBe(1);
    expect(await db.healthImports.count()).toBe(2);
  });

  it('never overwrites manual entries and can remove an import again', async () => {
    await saveManualNight({ date: '2026-12-11', start: '2026-12-10 22:00', end: '2026-12-11 07:00', asleepMin: 520, inBedMin: null, awakeMin: null, stages: null, quality: 4, note: '' }, NOW);
    const r = await commitHealthImport(out(), ['sleep', 'steps', 'restingHr'], { origin: 'apple', fileName: 'export.zip' }, NOW);
    expect(r.keptManual).toBe(1);
    expect((await db.sleepNights.get('2026-12-11'))?.asleepMin).toBe(520);
    await deleteHealthImport(r.importId);
    expect(await db.healthDays.count()).toBe(0);
    expect(await db.sleepNights.count()).toBe(1); // manual night stays
  });

  it('validates diary entries', async () => {
    await saveDiary({ date: '2026-12-18', energy: 4, mood: 3, stress: null, soreness: 2, sick: false, symptoms: '', note: 'ok' }, NOW);
    expect((await db.diary.get('2026-12-18'))?.energy).toBe(4);
    await expect(saveDiary({ date: '2026-12-18', energy: 9, mood: null, stress: null, soreness: null, sick: false, symptoms: '', note: '' }, NOW)).rejects.toThrow();
  });

  it('parses the Shortcuts exchange format and rejects foreign JSON', () => {
    const json = JSON.stringify({
      format: 'performance-x-health',
      version: 1,
      samples: [
        { type: 'steps', start: '2026-12-10T08:00:00+01:00', end: '2026-12-10T09:00:00+01:00', value: 1500, source: 'iPhone' },
        { type: 'sleep', start: '2026-12-10T23:00:00+01:00', end: '2026-12-11T07:00:00+01:00', stage: 'asleep' },
        { type: 'restingHr', start: '2026-12-10T00:00:00+01:00', end: '2026-12-10T23:59:00+01:00', value: 57 },
      ],
    });
    const r = parseShortcutJson(json);
    expect(r.days.find((d) => d.metric === 'steps')!.value).toBe(1500);
    expect(r.nights[0]).toMatchObject({ date: '2026-12-11', asleepMin: 480 });
    expect(() => parseShortcutJson('{"a":1}')).toThrow(/performance-x-health/);
    expect(() => parseShortcutJson('nope')).toThrow(/JSON/);
  });
});
