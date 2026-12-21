import { beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { db, DB_NAME, PxDatabase } from '@/db/database';
import { getProfile, saveProfile } from '@/db/profileRepository';
import { getSettings, updateSettings } from '@/db/settingsRepository';
import { BACKUP_FORMAT, createBackup, deleteAllData } from '@/db/backup';
import { emptyProfileInput } from '@/validation/profile';

const input = { ...emptyProfileInput(), name: 'Test', age: 17 };

beforeEach(async () => {
  await deleteAllData();
});

describe('database', () => {
  it('uses a channel-specific database name', () => {
    expect(DB_NAME).toBe('performance-x-development');
  });

  it('opens schema v7 with the expected tables', async () => {
    expect(db.verno).toBe(7);
    expect(db.tables.map((t) => t.name).sort()).toEqual([
      'calendarEvents',
      'changeLog',
      'customExercises',
      'diary',
      'foodPrefs',
      'goals',
      'healthDays',
      'healthImports',
      'healthWorkouts',
      'manualRecords',
      'mealPlans',
      'media',
      'meta',
      'plans',
      'products',
      'profiles',
      'recipeFavorites',
      'recipes',
      'rpgProfile',
      'sessions',
      'settings',
      'shoppingItems',
      'skillConfirmations',
      'sleepNights',
      'techniqueResults',
      'templates',
      'testResults',
      'tracks',
      'xpTransactions',
    ]);
  });

  it('migrates a v6 database to v7 without losing recipes', async () => {
    const name = 'px-migration-test-v7';
    const old = new Dexie(name);
    old.version(6).stores({ recipes: 'id, updatedAt', mealPlans: 'id, date, recipeId, prepGroup' });
    await old.open();
    await old.table('recipes').put({ id: 'r1', title: 'Suppe', updatedAt: '2026-12-01T10:00:00.000Z' });
    old.close();
    const v7 = new PxDatabase(name);
    await v7.open();
    expect(v7.verno).toBe(7);
    expect((await v7.recipes.get('r1'))?.title).toBe('Suppe');
    expect(await v7.techniqueResults.count()).toBe(0);
    v7.close();
    await Dexie.delete(name);
  });

  it('migrates a v5 database to v6 without losing health data', async () => {
    const name = 'px-migration-test-v6';
    const old = new Dexie(name);
    old.version(1).stores({ profiles: 'id', settings: 'id', meta: 'key' });
    old.version(2).stores({ customExercises: 'id, archived, updatedAt', media: 'id, exerciseId', templates: 'id, updatedAt', plans: 'id', sessions: 'id, status, date, startedAt, templateId', calendarEvents: 'id, type', testResults: 'id, testId, date', changeLog: 'id, at, targetId' });
    old.version(3).stores({ goals: 'id, status, updatedAt', manualRecords: 'id, exerciseId, date', tracks: 'id, sessionId, startedAt, recording' });
    old.version(4).stores({ xpTransactions: 'sourceKey, kind, date, status', skillConfirmations: 'id', rpgProfile: 'id' });
    old.version(5).stores({ healthDays: 'key, metric, date, [metric+date]', sleepNights: 'date', healthWorkouts: 'key, date', healthImports: 'id, importedAt', diary: 'date' });
    await old.open();
    await old.table('sleepNights').put({ date: '2026-12-01', asleepMin: 480 });
    await old.table('diary').put({ date: '2026-12-01', energy: 4 });
    old.close();
    const v6 = new PxDatabase(name);
    await v6.open();
    expect(v6.verno).toBe(7);
    expect((await v6.sleepNights.get('2026-12-01'))?.asleepMin).toBe(480);
    expect((await v6.diary.get('2026-12-01'))?.energy).toBe(4);
    expect(await v6.mealPlans.count()).toBe(0);
    v6.close();
    await Dexie.delete(name);
  });

  it('migrates a v4 database to v5 without losing RPG data', async () => {
    const name = 'px-migration-test-v5';
    const old = new Dexie(name);
    old.version(1).stores({ profiles: 'id', settings: 'id', meta: 'key' });
    old.version(2).stores({ customExercises: 'id, archived, updatedAt', media: 'id, exerciseId', templates: 'id, updatedAt', plans: 'id', sessions: 'id, status, date, startedAt, templateId', calendarEvents: 'id, type', testResults: 'id, testId, date', changeLog: 'id, at, targetId' });
    old.version(3).stores({ goals: 'id, status, updatedAt', manualRecords: 'id, exerciseId, date', tracks: 'id, sessionId, startedAt, recording' });
    old.version(4).stores({ xpTransactions: 'sourceKey, kind, date, status', skillConfirmations: 'id', rpgProfile: 'id' });
    await old.open();
    await old.table('xpTransactions').put({ sourceKey: 'workout:a', kind: 'workout', date: '2026-12-01', status: 'booked', amount: 50 });
    old.close();
    const v5 = new PxDatabase(name);
    await v5.open();
    expect(v5.verno).toBe(7);
    expect((await v5.xpTransactions.get('workout:a'))?.amount).toBe(50);
    expect(await v5.sleepNights.count()).toBe(0);
    v5.close();
    await Dexie.delete(name);
  });

  it('migrates a v3 database to v4 without losing performance data', async () => {
    const name = 'px-migration-test-v4';
    const old = new Dexie(name);
    old.version(1).stores({ profiles: 'id', settings: 'id', meta: 'key' });
    old.version(2).stores({ customExercises: 'id, archived, updatedAt', media: 'id, exerciseId', templates: 'id, updatedAt', plans: 'id', sessions: 'id, status, date, startedAt, templateId', calendarEvents: 'id, type', testResults: 'id, testId, date', changeLog: 'id, at, targetId' });
    old.version(3).stores({ goals: 'id, status, updatedAt', manualRecords: 'id, exerciseId, date', tracks: 'id, sessionId, startedAt, recording' });
    await old.open();
    await old.table('goals').put({ id: 'g1', status: 'active', updatedAt: '2026-12-01T10:00:00.000Z' });
    old.close();
    const v4 = new PxDatabase(name);
    await v4.open();
    expect(v4.verno).toBe(7);
    expect((await v4.goals.get('g1'))?.status).toBe('active');
    expect(await v4.xpTransactions.count()).toBe(0);
    v4.close();
    await Dexie.delete(name);
  });

  it('migrates a v2 database to v3 without losing training data', async () => {
    const name = 'px-migration-test-v3';
    const v2 = new Dexie(name);
    v2.version(1).stores({ profiles: 'id', settings: 'id', meta: 'key' });
    v2.version(2).stores({
      customExercises: 'id, archived, updatedAt',
      media: 'id, exerciseId',
      templates: 'id, updatedAt',
      plans: 'id',
      sessions: 'id, status, date, startedAt, templateId',
      calendarEvents: 'id, type',
      testResults: 'id, testId, date',
      changeLog: 'id, at, targetId',
    });
    await v2.open();
    await v2.table('sessions').put({ id: 's1', status: 'completed', date: '2026-12-01', startedAt: '2026-12-01T10:00:00.000Z', templateId: null });
    await v2.table('meta').put({ key: 'activePlanId', value: 'p1' });
    v2.close();

    const v3 = new PxDatabase(name);
    await v3.open();
    expect(v3.verno).toBe(7);
    expect((await v3.sessions.get('s1'))?.date).toBe('2026-12-01');
    expect((await v3.meta.get('activePlanId'))?.value).toBe('p1');
    expect(await v3.goals.count()).toBe(0);
    expect(await v3.tracks.count()).toBe(0);
    v3.close();
    await Dexie.delete(name);
  });

  it('migrates a v1 database to the current schema without losing data', async () => {
    const name = 'px-migration-test';
    const v1 = new Dexie(name);
    v1.version(1).stores({ profiles: 'id', settings: 'id', meta: 'key' });
    await v1.open();
    await v1.table('profiles').put({ id: 'primary', name: 'Alt' });
    await v1.table('meta').put({ key: 'x', value: '1' });
    v1.close();

    const v2 = new PxDatabase(name);
    await v2.open();
    expect(v2.verno).toBe(7);
    expect((await v2.profiles.get('primary'))?.name).toBe('Alt');
    expect((await v2.meta.get('x'))?.value).toBe('1');
    expect(await v2.sessions.count()).toBe(0);
    v2.close();
    await Dexie.delete(name);
  });

  it('keeps existing data when an old database is reopened (no destructive upgrade)', async () => {
    await saveProfile(input);
    db.close();
    const reopened = new PxDatabase(DB_NAME);
    await reopened.open();
    expect((await reopened.profiles.toArray()).length).toBe(1);
    reopened.close();
    await db.open();
  });
});

describe('profile repository', () => {
  it('returns undefined before onboarding', async () => {
    expect(await getProfile()).toBeUndefined();
  });

  it('saves, reloads and updates the single profile', async () => {
    const t1 = new Date('2026-01-01T10:00:00Z');
    const created = await saveProfile(input, t1);
    expect(created).toMatchObject({ id: 'primary', name: 'Test', createdAt: t1.toISOString(), ageRecordedAt: t1.toISOString() });

    const t2 = new Date('2026-02-01T10:00:00Z');
    const updated = await saveProfile({ ...input, name: 'Neu' }, t2);
    expect(updated.createdAt).toBe(t1.toISOString());
    expect(updated.updatedAt).toBe(t2.toISOString());
    // age unchanged -> recording date kept
    expect(updated.ageRecordedAt).toBe(t1.toISOString());
    expect((await getProfile())?.name).toBe('Neu');
    expect(await db.profiles.count()).toBe(1);
  });

  it('rejects invalid input without writing', async () => {
    await expect(saveProfile({ ...input, name: '' })).rejects.toThrow();
    expect(await db.profiles.count()).toBe(0);
  });
});

describe('settings repository', () => {
  it('returns defaults when nothing is stored', async () => {
    expect((await getSettings()).coachName).toBe('NEXUS AI');
  });

  it('persists patches', async () => {
    await updateSettings({ theme: 'oled', coachName: 'Coach' });
    const s = await getSettings();
    expect(s.theme).toBe('oled');
    expect(s.coachName).toBe('Coach');
  });

  it('does not lose concurrent patches', async () => {
    await Promise.all([updateSettings({ accent: 'cyan' }), updateSettings({ theme: 'oled' })]);
    const s = await getSettings();
    expect([s.accent, s.theme]).toEqual(['cyan', 'oled']);
  });

  it('rejects invalid patches and keeps the previous value', async () => {
    await updateSettings({ theme: 'midnight' });
    // @ts-expect-error – deliberately invalid
    await expect(updateSettings({ theme: 'neon' })).rejects.toThrow();
    expect((await getSettings()).theme).toBe('midnight');
  });
});

describe('backup & reset', () => {
  it('exports every table in a versioned envelope', async () => {
    await saveProfile(input);
    await updateSettings({ accent: 'cyan' });
    const backup = await createBackup(new Date('2026-03-01T00:00:00Z'));
    expect(backup.format).toBe(BACKUP_FORMAT);
    expect(backup.dbSchemaVersion).toBe(7);
    expect(backup.exportedAt).toBe('2026-03-01T00:00:00.000Z');
    expect(Object.keys(backup.tables).sort()).toEqual(db.tables.map((t) => t.name).sort());
    expect(backup.tables.profiles).toHaveLength(1);
    expect(JSON.parse(JSON.stringify(backup))).toEqual(backup);
  });

  it('deleteAllData removes everything and leaves a usable database', async () => {
    await saveProfile(input);
    await deleteAllData();
    expect(await db.profiles.count()).toBe(0);
    expect(await Dexie.exists(DB_NAME)).toBe(true);
  });
});
