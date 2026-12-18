import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import { createBackup, deleteAllData } from '@/db/backup';
import { analyzeBackup, applyBackup } from '@/db/restore';
import { addToShopping, cacheProduct, clearCooking, clearShopping, copyWeek, deleteRecipe, findProductByBarcode, loadCooking, saveCooking, saveFoodPrefs, saveMeal, saveOwnProduct, savePrep, saveRecipe, setProductFavorite, toggleRecipeFavorite, updateShoppingItem } from '@/db/nutritionRepository';
import { BUILTIN_RECIPES } from '@/modules/nutrition/catalog';
import { mapOffProduct } from '@/modules/nutrition/off';
import { emptyNutrition } from '@/validation/nutrition';

const NOW = new Date('2026-12-18T10:00:00Z');
const LATER = new Date('2026-12-19T10:00:00Z');
const soup = BUILTIN_RECIPES.find((r) => r.id === 'rb_linsensuppe')!;
const off = (name: string) => mapOffProduct({ status: 1, product: { product_name: name } }, '96385074', NOW);
const own = { barcode: '96385074', name: 'Eigenes', brand: '', quantity: '', ingredients: '', allergens: null, traces: [], nutrition: emptyNutrition(), note: '' };

beforeEach(async () => {
  await deleteAllData();
});

describe('products', () => {
  it('keeps favourite and note when refreshed and prefers own entries', async () => {
    const p = await cacheProduct(off('Alt'));
    await setProductFavorite(p.id, true);
    await cacheProduct(off('Neu'));
    expect(await db.products.get(p.id)).toMatchObject({ name: 'Neu', favorite: true });
    expect((await findProductByBarcode('96385074'))?.source).toBe('off');
    // Correcting a looked-up product creates an own copy and leaves the source entry alone.
    const id = await saveOwnProduct(own, p.id, NOW);
    expect(id).not.toBe(p.id);
    expect(await findProductByBarcode('96385074')).toMatchObject({ id, source: 'own', allergens: null });
    expect(await db.products.count()).toBe(2);
    expect(await saveOwnProduct({ ...own, name: 'Geändert' }, id, LATER)).toBe(id);
    expect(await db.products.count()).toBe(2);
  });
});

describe('recipes', () => {
  it('copies built-in recipes, updates own ones and unlinks plans on delete', async () => {
    const id = await saveRecipe({ ...soup, title: 'Meine Suppe' }, null, NOW);
    expect(await db.recipes.get(id)).toMatchObject({ title: 'Meine Suppe', origin: 'own' });
    expect(id).not.toBe(soup.id);
    await saveRecipe({ ...soup, title: 'Suppe 2' }, id, LATER);
    expect(await db.recipes.get(id)).toMatchObject({ title: 'Suppe 2', createdAt: NOW.toISOString() });
    expect(await toggleRecipeFavorite(id)).toBe(true);
    const meal = await saveMeal({ date: '2026-12-21', slot: 'lunch', title: 'Suppe 2', recipeId: id, servings: 2, note: '' }, null, NOW);
    await deleteRecipe(id);
    expect(await db.mealPlans.get(meal)).toMatchObject({ title: 'Suppe 2', recipeId: null });
    expect(await db.recipeFavorites.count()).toBe(0);
  });

  it('rejects invalid recipes', async () => {
    await expect(saveRecipe({ ...soup, title: ' ' }, null)).rejects.toThrow();
    await expect(saveRecipe({ ...soup, steps: [] }, null)).rejects.toThrow();
    expect(await db.recipes.count()).toBe(0);
  });
});

describe('meal plan', () => {
  it('plans a batch and copies a week without overwriting', async () => {
    await savePrep(soup, '2026-12-20', [{ date: '2026-12-21', slot: 'lunch' }, { date: '2026-12-22', slot: 'lunch' }], 1, NOW);
    const batch = await db.mealPlans.toArray();
    expect(new Set(batch.map((m) => m.prepGroup)).size).toBe(1);
    await saveMeal({ date: '2026-12-28', slot: 'lunch', title: 'Besuch', recipeId: null, servings: 1, note: '' }, null, NOW);
    expect(await copyWeek('2026-12-21', '2026-12-28')).toBe(1);
    const next = await db.mealPlans.where('date').between('2026-12-28', '2027-01-03', true, true).sortBy('date');
    expect(next.map((m) => [m.date, m.title])).toEqual([['2026-12-28', 'Besuch'], ['2026-12-29', soup.title]]);
    expect(next[1]).toMatchObject({ cookOn: '2026-12-27' });
    expect(next[1]!.prepGroup).not.toBe(batch[0]!.prepGroup);
    expect(await copyWeek('2026-12-21', '2026-12-28')).toBe(0);
  });

  it('detaches a changed dish from its batch, but not a moved one', async () => {
    await savePrep(soup, '2026-12-20', [{ date: '2026-12-21', slot: 'lunch' }], 1, NOW);
    const m = (await db.mealPlans.toArray())[0]!;
    await saveMeal({ date: '2026-12-22', slot: 'dinner', title: m.title, recipeId: m.recipeId, servings: 1, note: '' }, m.id);
    expect((await db.mealPlans.get(m.id))?.cookOn).toBe('2026-12-20');
    await saveMeal({ date: '2026-12-22', slot: 'dinner', title: 'Kantine', recipeId: null, servings: 1, note: '' }, m.id);
    expect(await db.mealPlans.get(m.id)).toMatchObject({ cookOn: null, prepGroup: null });
  });
});

describe('shopping list', () => {
  it('merges open items, but not checked ones', async () => {
    const need = { name: 'Reis', amount: 100, unit: 'g' as const, from: 'A' };
    expect(await addToShopping([need])).toEqual({ added: 1, merged: 0 });
    expect(await addToShopping([{ ...need, from: 'B' }])).toEqual({ added: 0, merged: 1 });
    const item = (await db.shoppingItems.toArray())[0]!;
    expect(item).toMatchObject({ amount: 200, from: 'A, B' });
    await updateShoppingItem(item, { checked: true });
    expect(await addToShopping([need])).toEqual({ added: 1, merged: 0 });
    await clearShopping(true);
    expect(await db.shoppingItems.count()).toBe(1);
  });
});

describe('cooking state and backup', () => {
  it('resumes only the same recipe and survives broken data', async () => {
    await saveCooking({ recipeId: 'a', servings: 2, step: 1, timers: { s1: 123 }, schemaVersion: 1 });
    expect((await loadCooking('a'))?.step).toBe(1);
    expect(await loadCooking('b')).toBeNull();
    await db.meta.put({ key: 'cooking', value: '{kaputt' });
    expect(await loadCooking('a')).toBeNull();
    await clearCooking();
    expect(await db.meta.get('cooking')).toBeUndefined();
  });

  it('round-trips all nutrition data through a backup', async () => {
    const id = await saveRecipe({ ...soup, title: 'Meine Suppe' }, null, NOW);
    await toggleRecipeFavorite(id);
    await saveOwnProduct(own, null, NOW);
    await saveFoodPrefs({ diet: 'vegetarian', avoid: ['nuts'], dislikes: ['Rosinen'] }, NOW);
    await saveMeal({ date: '2026-12-21', slot: 'lunch', title: 'Suppe', recipeId: id, servings: 2, note: '' }, null, NOW);
    await addToShopping([{ name: 'Reis', amount: 1, unit: 'Packung', from: '' }]);
    await saveCooking({ recipeId: id, servings: 2, step: 1, timers: {}, schemaVersion: 1 });
    const file = JSON.parse(JSON.stringify(await createBackup(NOW)));
    await deleteAllData();
    const a = analyzeBackup(file);
    expect(a.tables.every((t) => t.invalid === 0)).toBe(true);
    await applyBackup(a, 'replace');
    expect(await Promise.all([db.recipes.count(), db.recipeFavorites.count(), db.products.count(), db.foodPrefs.count(), db.mealPlans.count(), db.shoppingItems.count()])).toEqual([1, 1, 1, 1, 1, 1]);
    // A half-finished cooking session is device state, not user data.
    expect(await loadCooking(id)).toBeNull();
  });
});
