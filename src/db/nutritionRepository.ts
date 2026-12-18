import { db } from './database';
import { createId } from '@/core/ids';
import {
  cookingStateSchema,
  FOOD_PREFS_ID,
  foodPrefsSchema,
  mealPlanSchema,
  productSchema,
  recipeSchema,
  shoppingItemSchema,
  type CookingState,
  type FoodPrefs,
  type MealPlan,
  type MealSlot,
  type Product,
  type Recipe,
  type ShoppingItem,
} from '@/validation/nutrition';
import { addAmounts, addDays, findOpenItem, joinFrom, mergeNeeds, type Need } from '@/modules/nutrition/logic';

/** Persistence for the Nutrition Center (V7). Every write is validated (Zod). */

/* ───────────── Products ───────────── */

/** Own entries win over cached Open Food Facts data. */
export async function findProductByBarcode(barcode: string): Promise<Product | null> {
  const list = await db.products.where('barcode').equals(barcode).toArray();
  return list.find((p) => p.source === 'own') ?? list[0] ?? null;
}

/** Stores a looked-up product; favourite and note of an earlier lookup are kept. */
export async function cacheProduct(p: Product): Promise<Product> {
  return db.transaction('rw', db.products, async () => {
    const cur = await db.products.get(p.id);
    const row = productSchema.parse({ ...p, favorite: cur?.favorite ?? p.favorite, note: cur?.note ?? p.note });
    await db.products.put(row);
    return row;
  });
}

export type ProductInput = Pick<Product, 'barcode' | 'name' | 'brand' | 'quantity' | 'ingredients' | 'allergens' | 'traces' | 'nutrition' | 'note'>;

export async function saveOwnProduct(input: ProductInput, id: string | null, now = new Date()): Promise<string> {
  const iso = now.toISOString();
  const cur = id ? await db.products.get(id) : undefined;
  const row = productSchema.parse({
    ...input,
    id: cur?.source === 'own' ? cur.id : createId('own'),
    source: 'own',
    fetchedAt: cur?.source === 'own' ? cur.fetchedAt : iso,
    sourceUpdatedAt: null,
    favorite: cur?.favorite ?? false,
    updatedAt: iso,
    schemaVersion: 1,
  });
  await db.products.put(row);
  return row.id;
}

export async function setProductFavorite(id: string, favorite: boolean, now = new Date()) {
  await db.products.update(id, { favorite, updatedAt: now.toISOString() });
}

export const deleteProduct = (id: string) => db.products.delete(id);

/* ───────────── Recipes ───────────── */

export type RecipeInput = Omit<Recipe, 'id' | 'origin' | 'createdAt' | 'updatedAt' | 'schemaVersion'>;

/** Creates or updates an own recipe. Built-in recipes are never changed – editing one creates a copy. */
export async function saveRecipe(input: RecipeInput, id: string | null, now = new Date(), origin: 'own' | 'generated' = 'own'): Promise<string> {
  const iso = now.toISOString();
  const cur = id ? await db.recipes.get(id) : undefined;
  const row = recipeSchema.parse({ ...input, id: cur?.id ?? createId('rec'), origin: cur?.origin ?? origin, createdAt: cur?.createdAt ?? iso, updatedAt: iso, schemaVersion: 1 });
  await db.recipes.put(row);
  return row.id;
}

/** Planned meals stay in the plan with their title, only the link is removed. */
export async function deleteRecipe(id: string, now = new Date()) {
  await db.transaction('rw', [db.recipes, db.recipeFavorites, db.mealPlans], async () => {
    await db.recipes.delete(id);
    await db.recipeFavorites.delete(id);
    await db.mealPlans.where('recipeId').equals(id).modify({ recipeId: null, updatedAt: now.toISOString() });
  });
}

export async function toggleRecipeFavorite(recipeId: string, now = new Date()): Promise<boolean> {
  return db.transaction('rw', db.recipeFavorites, async () => {
    if (await db.recipeFavorites.get(recipeId)) {
      await db.recipeFavorites.delete(recipeId);
      return false;
    }
    await db.recipeFavorites.put({ recipeId, createdAt: now.toISOString(), schemaVersion: 1 });
    return true;
  });
}

/* ───────────── Preferences ───────────── */

export async function saveFoodPrefs(input: Pick<FoodPrefs, 'diet' | 'avoid' | 'dislikes'>, now = new Date()) {
  await db.foodPrefs.put(foodPrefsSchema.parse({ ...input, id: FOOD_PREFS_ID, updatedAt: now.toISOString(), schemaVersion: 1 }));
}

/* ───────────── Meal plan ───────────── */

export type MealInput = Pick<MealPlan, 'date' | 'slot' | 'title' | 'recipeId' | 'servings' | 'note'>;

export async function saveMeal(input: MealInput, id: string | null, now = new Date()): Promise<string> {
  const iso = now.toISOString();
  return db.transaction('rw', db.mealPlans, async () => {
    const cur = id ? await db.mealPlans.get(id) : undefined;
    // A different dish no longer belongs to the batch that was cooked together.
    const keep = cur !== undefined && cur.recipeId === input.recipeId;
    const row = mealPlanSchema.parse({
      ...input,
      id: cur?.id ?? createId('meal'),
      prepGroup: keep ? cur.prepGroup : null,
      cookOn: keep ? cur.cookOn : null,
      createdAt: cur?.createdAt ?? iso,
      updatedAt: iso,
      schemaVersion: 1,
    });
    await db.mealPlans.put(row);
    return row.id;
  });
}

export const deleteMeal = (id: string) => db.mealPlans.delete(id);

/** Meal prep: cook once on `cookOn`, eat on several days. */
export async function savePrep(recipe: Recipe, cookOn: string, targets: readonly { date: string; slot: MealSlot }[], servingsEach: number, now = new Date()): Promise<number> {
  const iso = now.toISOString();
  const prepGroup = createId('prep');
  const rows = targets.map((t) =>
    mealPlanSchema.parse({ id: createId('meal'), ...t, title: recipe.title, recipeId: recipe.id, servings: servingsEach, prepGroup, cookOn, note: '', createdAt: iso, updatedAt: iso, schemaVersion: 1 }),
  );
  await db.mealPlans.bulkAdd(rows);
  return rows.length;
}

/** Copies the meals of one week to the next; only days/slots that are still empty are filled. */
export async function copyWeek(fromMonday: string, toMonday: string, now = new Date()): Promise<number> {
  const iso = now.toISOString();
  return db.transaction('rw', db.mealPlans, async () => {
    const source = await db.mealPlans.where('date').between(fromMonday, addDays(fromMonday, 6), true, true).toArray();
    const target = await db.mealPlans.where('date').between(toMonday, addDays(toMonday, 6), true, true).toArray();
    const taken = new Set(target.map((m) => `${m.date}|${m.slot}`));
    const offset = Math.round((Date.parse(toMonday) - Date.parse(fromMonday)) / 86_400_000);
    const groups = new Map<string, string>();
    const rows: MealPlan[] = [];
    for (const m of source) {
      const date = addDays(m.date, offset);
      if (taken.has(`${date}|${m.slot}`)) continue;
      if (m.prepGroup && !groups.has(m.prepGroup)) groups.set(m.prepGroup, createId('prep'));
      rows.push(mealPlanSchema.parse({ ...m, id: createId('meal'), date, cookOn: m.cookOn ? addDays(m.cookOn, offset) : null, prepGroup: m.prepGroup ? groups.get(m.prepGroup) : null, createdAt: iso, updatedAt: iso }));
    }
    await db.mealPlans.bulkAdd(rows);
    return rows.length;
  });
}

/* ───────────── Shopping list ───────────── */

/** Adds needs; equal open items (same name and unit) are added up instead of duplicated. */
export async function addToShopping(needs: readonly Need[], now = new Date()): Promise<{ added: number; merged: number }> {
  const iso = now.toISOString();
  let added = 0;
  let merged = 0;
  await db.transaction('rw', db.shoppingItems, async () => {
    const items = await db.shoppingItems.toArray();
    for (const n of mergeNeeds(needs)) {
      const cur = findOpenItem(items, n);
      if (cur) {
        const next = shoppingItemSchema.parse({ ...cur, amount: addAmounts(cur.amount, n.amount), from: joinFrom(cur.from, n.from), updatedAt: iso });
        await db.shoppingItems.put(next);
        merged++;
      } else {
        await db.shoppingItems.add(shoppingItemSchema.parse({ id: createId('shop'), ...n, checked: false, createdAt: iso, updatedAt: iso, schemaVersion: 1 }));
        added++;
      }
    }
  });
  return { added, merged };
}

export async function updateShoppingItem(item: ShoppingItem, patch: Partial<Pick<ShoppingItem, 'name' | 'amount' | 'unit' | 'checked'>>, now = new Date()) {
  await db.shoppingItems.put(shoppingItemSchema.parse({ ...item, ...patch, updatedAt: now.toISOString() }));
}

export const deleteShoppingItem = (id: string) => db.shoppingItems.delete(id);
export async function clearShopping(onlyChecked: boolean) {
  if (onlyChecked) await db.shoppingItems.filter((i) => i.checked).delete();
  else await db.shoppingItems.clear();
}

/* ───────────── Cooking mode ───────────── */

const COOKING_KEY = 'cooking';

/** Survives reloads and iOS closing the app in the background. */
export async function loadCooking(recipeId: string): Promise<CookingState | null> {
  const row = await db.meta.get(COOKING_KEY);
  if (!row) return null;
  try {
    const s = cookingStateSchema.parse(JSON.parse(row.value));
    return s.recipeId === recipeId ? s : null;
  } catch {
    return null;
  }
}
export async function saveCooking(s: CookingState) {
  await db.meta.put({ key: COOKING_KEY, value: JSON.stringify(cookingStateSchema.parse(s)) });
}
export const clearCooking = () => db.meta.delete(COOKING_KEY);
