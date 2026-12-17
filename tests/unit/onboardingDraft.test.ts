import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import { deleteAllData } from '@/db/backup';
import { clearOnboardingDraft, readOnboardingDraft, saveOnboardingDraft } from '@/db/onboardingDraft';
import { emptyProfileInput } from '@/validation/profile';
import { isIosBrowserTab } from '@/core/platform';

beforeEach(async () => {
  await deleteAllData();
});

describe('onboarding draft', () => {
  it('saves and restores an unfinished setup, also with an empty name', async () => {
    await saveOnboardingDraft(2, { ...emptyProfileInput(), name: '', age: 17, equipment: ['pullup-bar'] });
    const d = await readOnboardingDraft();
    expect(d).toMatchObject({ step: 2, draft: { name: '', age: 17, equipment: ['pullup-bar'] } });
    await clearOnboardingDraft();
    expect(await readOnboardingDraft()).toBeNull();
  });

  it('ignores corrupt or invalid drafts instead of crashing', async () => {
    await db.meta.put({ key: 'onboardingDraft', value: '{kaputt' });
    expect(await readOnboardingDraft()).toBeNull();
    await db.meta.put({ key: 'onboardingDraft', value: JSON.stringify({ schemaVersion: 1, step: 1, draft: { age: 5 }, savedAt: new Date().toISOString() }) });
    expect(await readOnboardingDraft()).toBeNull();
  });
});

describe('iOS storage hint detection', () => {
  const base = { userAgent: '', platform: 'Win32', maxTouchPoints: 0, standalone: undefined, displayModeStandalone: false };
  it('flags Safari tabs on iPhone/iPad, not installed apps or other devices', () => {
    expect(isIosBrowserTab({ ...base, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' })).toBe(true);
    expect(isIosBrowserTab({ ...base, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', standalone: true })).toBe(false);
    expect(isIosBrowserTab({ ...base, platform: 'MacIntel', maxTouchPoints: 5 })).toBe(true); // iPadOS desktop mode
    expect(isIosBrowserTab({ ...base, userAgent: 'Mozilla/5.0 (Windows NT 10.0)' })).toBe(false);
  });
});
