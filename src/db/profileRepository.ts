import { db } from './database';
import {
  PRIMARY_PROFILE_ID,
  profileInputSchema,
  profileSchema,
  type Profile,
  type ProfileInput,
} from '@/validation/profile';

export async function getProfile(): Promise<Profile | undefined> {
  const raw = await db.profiles.get(PRIMARY_PROFILE_ID);
  if (!raw) return undefined;
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) {
    // Keep the stored record untouched; surface the problem instead of overwriting data.
    console.error('Gespeichertes Profil ist ungültig', parsed.error.issues);
    return raw;
  }
  return parsed.data;
}

/** Creates or updates the single local profile. Input is validated before writing. */
export async function saveProfile(input: ProfileInput, now = new Date()): Promise<Profile> {
  const data = profileInputSchema.parse(input);
  const iso = now.toISOString();
  return db.transaction('rw', db.profiles, async () => {
    const existing = await db.profiles.get(PRIMARY_PROFILE_ID);
    const ageChanged = !existing || existing.age !== data.age;
    const profile: Profile = profileSchema.parse({
      ...data,
      id: PRIMARY_PROFILE_ID,
      ageRecordedAt: data.age === null ? null : ageChanged ? iso : (existing?.ageRecordedAt ?? iso),
      createdAt: existing?.createdAt ?? iso,
      updatedAt: iso,
      schemaVersion: 1,
    });
    await db.profiles.put(profile);
    return profile;
  });
}
