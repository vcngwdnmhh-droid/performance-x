import { db } from './database';
import { SETTINGS_ID, coerceSettings, settingsSchema, type Settings, type SettingsPatch } from '@/validation/settings';

export async function getSettings(): Promise<Settings> {
  return coerceSettings(await db.settings.get(SETTINGS_ID));
}

export async function updateSettings(patch: SettingsPatch, now = new Date()): Promise<Settings> {
  return db.transaction('rw', db.settings, async () => {
    const current = coerceSettings(await db.settings.get(SETTINGS_ID));
    const next = settingsSchema.parse({ ...current, ...patch, updatedAt: now.toISOString() });
    await db.settings.put(next);
    return next;
  });
}
