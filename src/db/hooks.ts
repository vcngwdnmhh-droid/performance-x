import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './database';
import { PRIMARY_PROFILE_ID, type Profile } from '@/validation/profile';
import { SETTINGS_ID, coerceSettings, type Settings } from '@/validation/settings';

/** `undefined` while loading, `null` when no profile exists yet. */
export function useProfile(): Profile | null | undefined {
  return useLiveQuery(async () => (await db.profiles.get(PRIMARY_PROFILE_ID)) ?? null, []);
}

/** Always returns valid settings (defaults until the record loads). */
export function useSettings(): Settings {
  const stored = useLiveQuery(() => db.settings.get(SETTINGS_ID), []);
  return coerceSettings(stored);
}
