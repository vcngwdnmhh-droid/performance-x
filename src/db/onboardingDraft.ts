import { z } from 'zod';
import { db } from './database';
import { emptyProfileInput, profileInputSchema, type ProfileInput } from '@/validation/profile';

/**
 * Unfinished onboarding is saved after every change, so iOS closing the app
 * in the background never forces the user to start over. Stored locally in
 * the channel database (meta), removed once the profile is saved.
 */

const KEY = 'onboardingDraft';

const draftFileSchema = z.object({
  schemaVersion: z.literal(1),
  step: z.number().int().min(0).max(20),
  draft: z.record(z.string(), z.unknown()),
  savedAt: z.iso.datetime(),
});

export interface OnboardingDraft {
  step: number;
  draft: ProfileInput;
}

export async function saveOnboardingDraft(step: number, draft: ProfileInput, now = new Date()): Promise<void> {
  const data = draftFileSchema.parse({ schemaVersion: 1, step, draft, savedAt: now.toISOString() });
  await db.meta.put({ key: KEY, value: JSON.stringify(data) });
}

/** Tolerant read: anything invalid is ignored (the user simply starts fresh), never a crash. */
export async function readOnboardingDraft(): Promise<OnboardingDraft | null> {
  const raw = (await db.meta.get(KEY))?.value;
  if (!raw) return null;
  try {
    const file = draftFileSchema.parse(JSON.parse(raw));
    const merged = { ...emptyProfileInput(), ...file.draft } as ProfileInput;
    // The name may still be empty in a draft – validate everything else.
    const check = profileInputSchema.safeParse({ ...merged, name: merged.name?.trim() ? merged.name : 'Entwurf' });
    if (!check.success) return null;
    return { step: file.step, draft: { ...check.data, name: typeof merged.name === 'string' ? merged.name : '' } };
  } catch {
    return null;
  }
}

export async function clearOnboardingDraft(): Promise<void> {
  await db.meta.delete(KEY);
}
