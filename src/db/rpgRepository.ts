import { db } from './database';
import { characterSchema, rpgProfileSchema, skillConfirmationSchema, xpTransactionSchema, type CharacterLook, type RpgProfile, type XpTransaction } from '@/validation/rpg';

/** Persistence for the RPG system (V5). Every write is validated. */

/** Applies reconciled ledger writes atomically (see modules/rpg/xp.ts → reconcile). */
export async function applyXpWrites(writes: readonly XpTransaction[]): Promise<void> {
  if (!writes.length) return;
  const valid = writes.map((w) => xpTransactionSchema.parse(w));
  await db.transaction('rw', db.xpTransactions, async () => {
    await db.xpTransactions.bulkPut(valid);
  });
}

export function newRpgProfile(look: CharacterLook, now = new Date()): RpgProfile {
  const iso = now.toISOString();
  return rpgProfileSchema.parse({ id: 'primary', character: look, titleId: null, seenLevel: 1, createdAt: iso, updatedAt: iso, schemaVersion: 1 });
}

async function update(fn: (p: RpgProfile) => RpgProfile, fallback: RpgProfile, now: Date): Promise<RpgProfile> {
  return db.transaction('rw', db.rpgProfile, async () => {
    const cur = (await db.rpgProfile.get('primary')) ?? fallback;
    const next = rpgProfileSchema.parse({ ...fn(cur), updatedAt: now.toISOString() });
    await db.rpgProfile.put(next);
    return next;
  });
}

export async function saveCharacter(look: CharacterLook, fallback: RpgProfile, now = new Date()): Promise<RpgProfile> {
  const c = characterSchema.parse(look);
  return update((p) => ({ ...p, character: c }), fallback, now);
}

export async function setTitle(titleId: string | null, fallback: RpgProfile, now = new Date()): Promise<RpgProfile> {
  return update((p) => ({ ...p, titleId }), fallback, now);
}

/** Marks a level as celebrated; never lowers the value (corrections must not re-trigger celebrations). */
export async function markLevelSeen(level: number, fallback: RpgProfile, now = new Date()): Promise<RpgProfile> {
  return update((p) => ({ ...p, seenLevel: Math.max(p.seenLevel, level) }), fallback, now);
}

export async function confirmSkill(id: string, note = '', now = new Date()): Promise<void> {
  await db.skillConfirmations.put(skillConfirmationSchema.parse({ id, confirmedAt: now.toISOString(), note, schemaVersion: 1 }));
}

export async function unconfirmSkill(id: string): Promise<void> {
  await db.skillConfirmations.delete(id);
}
