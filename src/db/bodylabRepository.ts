import { useLiveQuery } from 'dexie-react-hooks';
import { createId } from '@/core/ids';
import { dayKey } from '@/core/dates';
import { techniqueResultSchema, type TechniqueResult } from '@/validation/bodylab';
import { db } from './database';

/** Stores a confirmed technique analysis – numbers only, never pictures or videos. */
export async function saveTechniqueResult(r: Omit<TechniqueResult, 'id' | 'at' | 'date' | 'schemaVersion'>, now = new Date()): Promise<string> {
  const row = techniqueResultSchema.parse({ ...r, id: createId('tech'), at: now.toISOString(), date: dayKey(now), schemaVersion: 1 });
  await db.techniqueResults.add(row);
  return row.id;
}

export const deleteTechniqueResult = (id: string) => db.techniqueResults.delete(id);

/** Newest first; undefined while loading. */
export function useTechniqueResults(): TechniqueResult[] | undefined {
  return useLiveQuery(async () => (await db.techniqueResults.toArray()).sort((a, b) => (a.at < b.at ? 1 : -1)), []);
}
