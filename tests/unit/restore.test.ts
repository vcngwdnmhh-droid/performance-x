import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import { createBackup, deleteAllData } from '@/db/backup';
import { analyzeBackup, applyBackup, BackupError } from '@/db/restore';
import { saveProfile } from '@/db/profileRepository';
import { updateSettings } from '@/db/settingsRepository';
import { addMedia, saveCustomExercise, saveSession } from '@/db/trainingRepository';
import { saveGoal } from '@/db/performanceRepository';
import { emptyProfileInput } from '@/validation/profile';
import * as S from '@/modules/training/session';
import { buildIndex } from '@/modules/exercises/library';
import type { Goal } from '@/validation/performance';
import type { CustomExercise } from '@/validation/training';

const NOW = new Date('2026-12-18T10:00:00');
const index = buildIndex();

async function seed() {
  await saveProfile({ ...emptyProfileInput(), name: 'Original', age: 17 }, NOW);
  await updateSettings({ accent: 'cyan' });
  let s = S.startEmpty('standard', 'Einheit A', { now: NOW, date: '2026-12-17', planned: false, checkin: null });
  const item = S.itemFromExercise(index.get('push-up')!, { block: 'main', sets: 1, reps: [8, 12], seconds: null, restSec: 60, group: null });
  s = { ...s, items: [item] };
  s = S.finish(S.completeSet(s, item.id, item.sets[0]!.id, { reps: 12 }, NOW), new Date(NOW.getTime() + 1_800_000));
  await saveSession(s);
  const goal: Goal = { id: 'g1', title: 'Ziel', kind: 'custom', exerciseId: null, testId: null, target: null, deadline: null, milestones: [], status: 'active', doneAt: null, note: '', history: [], createdAt: NOW.toISOString(), updatedAt: NOW.toISOString(), schemaVersion: 1 };
  await saveGoal(goal, null, NOW);
  await db.meta.put({ key: 'activePlanId', value: 'plan-x' });
  await db.meta.put({ key: 'onboardingDraft', value: '{}' });
  return s;
}

beforeEach(async () => {
  await deleteAllData();
});

describe('backup restore', () => {
  it('round-trips a full backup after everything was deleted', async () => {
    const s = await seed();
    const file = JSON.parse(JSON.stringify(await createBackup(NOW)));
    await deleteAllData();
    const a = analyzeBackup(file);
    expect(a.tables.find((t) => t.name === 'sessions')!.rows).toHaveLength(1);
    expect(a.tables.every((t) => t.invalid === 0)).toBe(true);
    const r = await applyBackup(a, 'replace');
    expect(r.added).toBeGreaterThan(3);
    expect((await db.profiles.get('primary'))?.name).toBe('Original');
    expect((await db.settings.get('app'))?.accent).toBe('cyan');
    expect((await db.sessions.get(s.id))?.items[0]!.sets[0]!.reps).toBe(12);
    expect((await db.goals.get('g1'))?.title).toBe('Ziel');
    expect((await db.meta.get('activePlanId'))?.value).toBe('plan-x');
    // An unfinished onboarding draft is never restored.
    expect(await db.meta.get('onboardingDraft')).toBeUndefined();
  });

  it('rejects foreign, broken and newer files', () => {
    expect(() => analyzeBackup({ hello: 1 })).toThrow(BackupError);
    expect(() => analyzeBackup({ format: 'performance-x-backup', backupVersion: 1, dbSchemaVersion: 99, tables: {} })).toThrow(/neueren App-Version/);
    expect(() => analyzeBackup({ format: 'performance-x-backup', backupVersion: 1, tables: {} })).toThrow(/unvollständig/);
  });

  it('skips invalid rows and reports them', () => {
    const a = analyzeBackup({ format: 'performance-x-backup', backupVersion: 1, dbSchemaVersion: 1, tables: { profiles: [{ id: 'primary', name: '' }], sessions: [{ id: 'x' }], hacked: [1] } });
    expect(a.tables.find((t) => t.name === 'profiles')).toMatchObject({ rows: [], invalid: 1 });
    expect(a.tables.find((t) => t.name === 'sessions')!.invalid).toBe(1);
    expect(a.unknownTables).toEqual(['hacked']);
  });

  it('merge adds only missing rows and keeps this device profile', async () => {
    await seed();
    const file = JSON.parse(JSON.stringify(await createBackup(NOW)));
    await deleteAllData();
    await saveProfile({ ...emptyProfileInput(), name: 'Neues Gerät' }, NOW);
    const first = await applyBackup(analyzeBackup(file), 'merge');
    expect((await db.profiles.get('primary'))?.name).toBe('Neues Gerät');
    expect(await db.sessions.count()).toBe(1);
    const again = await applyBackup(analyzeBackup(file), 'merge');
    expect(again.added).toBe(0);
    expect(again.skippedExisting).toBeGreaterThanOrEqual(first.added);
    expect(await db.sessions.count()).toBe(1);
  });

  it('replace keeps photos of restored own exercises only', async () => {
    const iso = NOW.toISOString();
    const ex: CustomExercise = { ...index.get('push-up')!, id: 'custom-a', name: 'Eigene A', custom: true, mediaIds: [], archived: false, createdAt: iso, updatedAt: iso, schemaVersion: 1, sources: ['Eigene Übung'], family: 'custom', easier: [], harder: [] } as CustomExercise;
    await saveCustomExercise(ex);
    await addMedia('custom-a', new File(['x'], 'a.png', { type: 'image/png' }));
    await addMedia('custom-gone', new File(['y'], 'b.png', { type: 'image/png' }));
    const file = JSON.parse(JSON.stringify(await createBackup(NOW)));
    await applyBackup(analyzeBackup(file), 'replace');
    const media = await db.media.toArray();
    expect(media.map((m) => m.exerciseId)).toEqual(['custom-a']);
  });

  it('never restores a second running session in merge mode', async () => {
    const active = S.startEmpty('standard', 'Läuft', { now: NOW, date: '2026-12-18', planned: false, checkin: null });
    await saveSession(active);
    const file = JSON.parse(JSON.stringify(await createBackup(NOW)));
    await deleteAllData();
    await saveSession(S.startEmpty('standard', 'Hier läuft schon was', { now: NOW, date: '2026-12-18', planned: false, checkin: null }));
    await applyBackup(analyzeBackup(file), 'merge');
    expect(await db.sessions.where('status').equals('active').count()).toBe(1);
  });
});
