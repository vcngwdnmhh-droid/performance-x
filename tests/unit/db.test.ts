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

  it('opens schema v1 with the expected tables', async () => {
    expect(db.verno).toBe(1);
    expect(db.tables.map((t) => t.name).sort()).toEqual(['meta', 'profiles', 'settings']);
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
    expect(backup.dbSchemaVersion).toBe(1);
    expect(backup.exportedAt).toBe('2026-03-01T00:00:00.000Z');
    expect(Object.keys(backup.tables).sort()).toEqual(['meta', 'profiles', 'settings']);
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
