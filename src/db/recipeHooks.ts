import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './database';
import { BUILTIN_RECIPES } from '@/modules/nutrition/catalog';
import type { Recipe } from '@/validation/nutrition';

/** Own recipes first, then the built-in cookbook. Separate file so the dashboard bundle stays free of the catalogue. */
export function useRecipes(): Recipe[] | undefined {
  const own = useLiveQuery(() => db.recipes.orderBy('updatedAt').reverse().toArray(), []);
  return useMemo(() => (own ? [...own, ...BUILTIN_RECIPES] : undefined), [own]);
}
