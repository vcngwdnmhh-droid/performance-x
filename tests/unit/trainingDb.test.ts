import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import { deleteAllData, createBackup } from '@/db/backup';
import * as R from '@/db/trainingRepository';
import { generateStarterPlan } from '@/modules/training/plan';
import { buildIndex } from '@/modules/exercises/library';
import * as S from '@/modules/training/session';
import type { CustomExercise } from '@/validation/training';
import type { Profile } from '@/validation/profile';

const NOW = new Date('2026-12-14T10:00:00Z');
const profile: Profile = {
  id: 'primary', name: 'T', age: 17, occupation: '', workload: 'medium', sessionMinutes: 40, sessionsPerWeek: 3,
  equipment: [], activities: [], baseline: { pushUps: null, pullUps: null, plankSeconds: null }, goals: [],
  ageRecordedAt: null, createdAt: NOW.toISOString(), updatedAt: NOW.toISOString(), schemaVersion: 1,
};

const custom = (over: Partial<CustomExercise> = {}): CustomExercise => ({
  id: 'custom-test', name: 'Eigene Übung', nameEn: '', description: 'Beschreibung', difficulty: 2, category: 'core', pattern: 'anti-extension',
  primary: ['abs'], secondary: [], requires: [], requiresAny: [], measure: 'reps', perSide: false,
  steps: ['Schritt eins', 'Schritt zwei'], mistakes: ['Fehler'], safety: ['Sicherheit'], easier: [], harder: [], family: 'custom', level: 1,
  sources: ['Eigene Übung'], custom: true, mediaIds: [], archived: false, createdAt: NOW.toISOString(), updatedAt: NOW.toISOString(), schemaVersion: 1, ...over,
});

beforeEach(async () => {
  await deleteAllData();
});

describe('training repository', () => {
  it('applies a starter plan and makes it active', async () => {
    const d = generateStarterPlan(profile, NOW);
    await R.applyPlanDraft(d.plan, d.templates);
    expect(await R.getActivePlanId()).toBe(d.plan.id);
    expect(await db.templates.count()).toBe(d.templates.length);
  });

  it('deleting a template turns plan days into rest days', async () => {
    const d = generateStarterPlan(profile, NOW);
    await R.applyPlanDraft(d.plan, d.templates);
    const tpl = d.templates[0]!;
    await R.deleteTemplate(tpl.id);
    const plan = await db.plans.get(d.plan.id);
    expect(plan!.days.includes(tpl.id)).toBe(false);
  });

  it('rejects invalid sessions and stores valid ones', async () => {
    const s = S.startEmpty('free', 'Frei', { now: NOW, date: '2026-12-14', planned: false, checkin: null });
    await R.saveSession(s);
    expect((await R.getActiveSession())?.id).toBe(s.id);
    await expect(R.saveSession({ ...s, name: '' })).rejects.toThrow();
  });

  it('archives referenced custom exercises instead of deleting them', async () => {
    await R.saveCustomExercise(custom());
    let s = S.startEmpty('free', 'Frei', { now: NOW, date: '2026-12-14', planned: false, checkin: null });
    s = S.addExercise(s, buildIndex([custom()]).get('custom-test')!, NOW);
    await R.saveSession(s);
    expect(await R.removeCustomExercise('custom-test')).toBe('archived');
    expect((await db.customExercises.get('custom-test'))?.archived).toBe(true);
    await R.saveCustomExercise(custom({ id: 'custom-free' }));
    expect(await R.removeCustomExercise('custom-free')).toBe('deleted');
  });

  it('records template changes and undoes them', async () => {
    const d = generateStarterPlan(profile, NOW);
    await R.applyPlanDraft(d.plan, d.templates);
    const before = d.templates[0]!;
    const after = { ...before, name: 'Geändert' };
    await R.changeTemplate(before, after, 'Name', 'Test');
    expect((await db.templates.get(before.id))?.name).toBe('Geändert');
    const [entry] = await db.changeLog.toArray();
    expect(await R.undoChange(entry!.id)).toBe(true);
    expect((await db.templates.get(before.id))?.name).toBe(before.name);
    expect(await R.undoChange(entry!.id)).toBe(false);
  });

  it('backup keeps media metadata but not the binary content', async () => {
    await R.saveCustomExercise(custom());
    const file = new File(['abc'], 'bild.png', { type: 'image/png' });
    await R.addMedia('custom-test', file);
    const backup = await createBackup();
    const media = backup.tables.media as Record<string, unknown>[];
    expect(media).toHaveLength(1);
    expect(media[0]).not.toHaveProperty('blob');
    expect(media[0]).toMatchObject({ name: 'bild.png', kind: 'image' });
  });

  it('rejects non-media uploads', async () => {
    await expect(R.addMedia('x', new File(['a'], 'a.txt', { type: 'text/plain' }))).rejects.toThrow();
  });
});
