import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './database';
import { FOOD_PREFS_ID, type FoodPrefs, type MealPlan, type Product, type ShoppingItem } from '@/validation/nutrition';

/** All hooks return `undefined` while loading. */

export function useRecipeFavorites(): ReadonlySet<string> | undefined {
  const rows = useLiveQuery(() => db.recipeFavorites.toArray(), []);
  return useMemo(() => (rows ? new Set(rows.map((r) => r.recipeId)) : undefined), [rows]);
}

/** null = nothing entered yet. */
export function useFoodPrefs(): FoodPrefs | null | undefined {
  return useLiveQuery(async () => (await db.foodPrefs.get(FOOD_PREFS_ID)) ?? null, []);
}

export function useMeals(from: string, to: string): MealPlan[] | undefined {
  return useLiveQuery(() => db.mealPlans.where('date').between(from, to, true, true).sortBy('date'), [from, to]);
}

export function useProducts(): Product[] | undefined {
  return useLiveQuery(() => db.products.orderBy('updatedAt').reverse().toArray(), []);
}

export function useProduct(id: string): Product | null | undefined {
  return useLiveQuery(async () => (await db.products.get(id)) ?? null, [id]);
}

export function useShopping(): ShoppingItem[] | undefined {
  return useLiveQuery(() => db.shoppingItems.orderBy('createdAt').toArray(), []);
}
