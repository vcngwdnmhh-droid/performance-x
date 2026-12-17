import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './database';
import type { RpgProfile, SkillConfirmation, XpTransaction } from '@/validation/rpg';

/** All hooks return `undefined` while loading. */

export function useXpLedger(): XpTransaction[] | undefined {
  return useLiveQuery(() => db.xpTransactions.orderBy('date').reverse().toArray(), []);
}

/** Sum of booked XP – cheap, used by the dashboard (no exercise data needed). */
export function useTotalXp(): number | undefined {
  return useLiveQuery(async () => {
    let sum = 0;
    await db.xpTransactions.each((t) => {
      sum += t.amount;
    });
    return sum;
  }, []);
}

export function useRpgProfile(): RpgProfile | null | undefined {
  return useLiveQuery(async () => (await db.rpgProfile.get('primary')) ?? null, []);
}

export function useSkillConfirmations(): SkillConfirmation[] | undefined {
  return useLiveQuery(() => db.skillConfirmations.toArray(), []);
}
