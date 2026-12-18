import { z } from 'zod';

/**
 * V7 – Nutrition Center. No food diary, no calorie targets, no pantry
 * (ADR-040): nothing here stores what was eaten.
 */

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const id = z.string().min(1).max(80);
const iso = z.iso.datetime();

type Ids<T extends readonly { id: string }[]> = T[number]['id'];
const ids = <T extends readonly { id: string }[]>(list: T) => list.map((e) => e.id) as [Ids<T>, ...Ids<T>[]];

/** The 14 allergens that must be declared in the EU. IDs are persisted – never rename. */
export const ALLERGENS = [
  { id: 'gluten', label: 'Gluten (Getreide)', off: 'en:gluten' },
  { id: 'milk', label: 'Milch / Laktose', off: 'en:milk' },
  { id: 'eggs', label: 'Eier', off: 'en:eggs' },
  { id: 'nuts', label: 'Schalenfrüchte (Nüsse)', off: 'en:nuts' },
  { id: 'peanuts', label: 'Erdnüsse', off: 'en:peanuts' },
  { id: 'soy', label: 'Soja', off: 'en:soybeans' },
  { id: 'fish', label: 'Fisch', off: 'en:fish' },
  { id: 'crustaceans', label: 'Krebstiere', off: 'en:crustaceans' },
  { id: 'molluscs', label: 'Weichtiere', off: 'en:molluscs' },
  { id: 'sesame', label: 'Sesam', off: 'en:sesame-seeds' },
  { id: 'celery', label: 'Sellerie', off: 'en:celery' },
  { id: 'mustard', label: 'Senf', off: 'en:mustard' },
  { id: 'lupin', label: 'Lupinen', off: 'en:lupin' },
  { id: 'sulphites', label: 'Schwefeldioxid / Sulfite', off: 'en:sulphur-dioxide-and-sulphites' },
] as const;
export const allergenIdSchema = z.enum(ids(ALLERGENS));
export type AllergenId = z.infer<typeof allergenIdSchema>;
export const allergenLabel = (a: AllergenId) => ALLERGENS.find((x) => x.id === a)?.label ?? a;

export const OCCASIONS = [
  { id: 'breakfast', label: 'Frühstück' },
  { id: 'lunch', label: 'Mittagessen' },
  { id: 'dinner', label: 'Abendessen' },
  { id: 'snack', label: 'Zwischenmahlzeit' },
  { id: 'work', label: 'Werkstatt & Arbeit' },
  { id: 'school', label: 'Schultag' },
  { id: 'prep', label: 'Meal Prep' },
  { id: 'pre', label: 'Vor dem Training' },
  { id: 'post', label: 'Nach dem Training' },
] as const;
export const occasionSchema = z.enum(ids(OCCASIONS));
export type Occasion = z.infer<typeof occasionSchema>;

export const MEAL_SLOTS = [
  { id: 'breakfast', label: 'Frühstück' },
  { id: 'lunch', label: 'Mittag' },
  { id: 'snack', label: 'Zwischendurch' },
  { id: 'dinner', label: 'Abend' },
] as const;
export const mealSlotSchema = z.enum(ids(MEAL_SLOTS));
export type MealSlot = z.infer<typeof mealSlotSchema>;

/** What a recipe contains at most: meat > fish > vegetarian > vegan. */
export const RECIPE_DIETS = [
  { id: 'vegan', label: 'Vegan' },
  { id: 'vegetarian', label: 'Vegetarisch' },
  { id: 'fish', label: 'Mit Fisch' },
  { id: 'meat', label: 'Mit Fleisch' },
] as const;
export const recipeDietSchema = z.enum(ids(RECIPE_DIETS));
export type RecipeDiet = z.infer<typeof recipeDietSchema>;

export const TOOLS = [
  { id: 'cold', label: 'Ohne Kochen' },
  { id: 'pan', label: 'Pfanne' },
  { id: 'pot', label: 'Topf' },
  { id: 'oven', label: 'Backofen' },
] as const;
export const toolSchema = z.enum(ids(TOOLS));
export type Tool = z.infer<typeof toolSchema>;

export const UNITS = ['', 'g', 'ml', 'EL', 'TL', 'Stück', 'Scheiben', 'Dose', 'Zehe', 'Bund', 'Prise', 'Handvoll', 'Packung'] as const;
export const unitSchema = z.enum(UNITS);
export type Unit = z.infer<typeof unitSchema>;

/* ───────────── Products ───────────── */

const per100 = z.number().min(0).max(100).nullable();
/** Label values per 100 g or 100 ml. Missing values stay null – never 0. */
export const nutritionFactsSchema = z.object({
  energyKcal: z.number().min(0).max(950).nullable(),
  fat: per100,
  saturatedFat: per100,
  carbs: per100,
  sugars: per100,
  fiber: per100,
  protein: per100,
  salt: per100,
});
export type NutritionFacts = z.infer<typeof nutritionFactsSchema>;
export const NUTRIENTS: readonly { id: keyof NutritionFacts; label: string; unit: string }[] = [
  { id: 'energyKcal', label: 'Energie', unit: 'kcal' },
  { id: 'fat', label: 'Fett', unit: 'g' },
  { id: 'saturatedFat', label: 'davon gesättigte Fettsäuren', unit: 'g' },
  { id: 'carbs', label: 'Kohlenhydrate', unit: 'g' },
  { id: 'sugars', label: 'davon Zucker', unit: 'g' },
  { id: 'fiber', label: 'Ballaststoffe', unit: 'g' },
  { id: 'protein', label: 'Eiweiß', unit: 'g' },
  { id: 'salt', label: 'Salz', unit: 'g' },
];
export const emptyNutrition = (): NutritionFacts => ({ energyKcal: null, fat: null, saturatedFat: null, carbs: null, sugars: null, fiber: null, protein: null, salt: null });

export const barcodeSchema = z.string().regex(/^(\d{8}|\d{13}|\d{14})$/);

export const productSchema = z.object({
  /** `off_<barcode>` for cached Open Food Facts entries, `own_<uuid>` for own products. */
  id,
  barcode: barcodeSchema.nullable(),
  name: z.string().trim().min(1).max(200),
  brand: z.string().max(200),
  quantity: z.string().max(80),
  ingredients: z.string().max(5000),
  /** null = no information; [] only for own products ("keine laut Etikett"). */
  allergens: z.array(allergenIdSchema).max(14).nullable(),
  traces: z.array(allergenIdSchema).max(14),
  nutrition: nutritionFactsSchema,
  source: z.enum(['off', 'own']),
  /** When the data was loaded or entered. */
  fetchedAt: iso,
  /** Last change at the source (Open Food Facts only). */
  sourceUpdatedAt: iso.nullable(),
  favorite: z.boolean(),
  note: z.string().max(500),
  updatedAt: iso,
  schemaVersion: z.literal(1),
});
export type Product = z.infer<typeof productSchema>;

/* ───────────── Recipes ───────────── */

export const recipeIngredientSchema = z.object({
  id,
  name: z.string().trim().min(1).max(100),
  /** null = "nach Geschmack". */
  amount: z.number().min(0.01).max(10_000).nullable(),
  unit: unitSchema,
  /** Possible replacement, free text. */
  alternative: z.string().max(150),
});
export type RecipeIngredient = z.infer<typeof recipeIngredientSchema>;

export const recipeStepSchema = z.object({
  id,
  text: z.string().trim().min(1).max(1000),
  timerMin: z.number().min(0.1).max(600).nullable(),
  ingredientIds: z.array(id).max(40),
});
export type RecipeStep = z.infer<typeof recipeStepSchema>;

export const recipeSchema = z.object({
  id,
  title: z.string().trim().min(1).max(100),
  description: z.string().max(500),
  occasions: z.array(occasionSchema).max(9),
  diet: recipeDietSchema,
  tools: z.array(toolSchema).max(4),
  servings: z.number().int().min(1).max(12),
  prepMin: z.number().int().min(0).max(1440).nullable(),
  cookMin: z.number().int().min(0).max(1440).nullable(),
  ingredients: z.array(recipeIngredientSchema).min(1).max(40),
  steps: z.array(recipeStepSchema).min(1).max(30),
  /** Days in the fridge; null = not stated. */
  keepsDays: z.number().int().min(0).max(14).nullable(),
  freezable: z.boolean(),
  origin: z.enum(['builtin', 'own', 'generated']),
  createdAt: iso,
  updatedAt: iso,
  schemaVersion: z.literal(1),
});
export type Recipe = z.infer<typeof recipeSchema>;

export const recipeFavoriteSchema = z.object({ recipeId: id, createdAt: iso, schemaVersion: z.literal(1) });
export type RecipeFavorite = z.infer<typeof recipeFavoriteSchema>;

/* ───────────── Preferences (all voluntary) ───────────── */

export const FOOD_PREFS_ID = 'primary';
export const DIET_PREFS = [
  { id: 'all', label: 'Alles' },
  { id: 'fish', label: 'Kein Fleisch' },
  { id: 'vegetarian', label: 'Vegetarisch' },
  { id: 'vegan', label: 'Vegan' },
] as const;
export type DietPref = (typeof DIET_PREFS)[number]['id'];
export const foodPrefsSchema = z.object({
  id: z.literal(FOOD_PREFS_ID),
  diet: z.enum(ids(DIET_PREFS)),
  avoid: z.array(allergenIdSchema).max(14),
  dislikes: z.array(z.string().trim().min(1).max(40)).max(40),
  updatedAt: iso,
  schemaVersion: z.literal(1),
});
export type FoodPrefs = z.infer<typeof foodPrefsSchema>;

/* ───────────── Planning & shopping ───────────── */

export const mealPlanSchema = z.object({
  id,
  date: day,
  slot: mealSlotSchema,
  title: z.string().trim().min(1).max(100),
  recipeId: id.nullable(),
  servings: z.number().int().min(1).max(12),
  /** Meal prep: meals cooked together share a group and the cooking day. */
  prepGroup: id.nullable(),
  cookOn: day.nullable(),
  note: z.string().max(300),
  createdAt: iso,
  updatedAt: iso,
  schemaVersion: z.literal(1),
});
export type MealPlan = z.infer<typeof mealPlanSchema>;

export const shoppingItemSchema = z.object({
  id,
  name: z.string().trim().min(1).max(100),
  amount: z.number().min(0.01).max(100_000).nullable(),
  unit: unitSchema,
  /** Recipe titles the item comes from. */
  from: z.string().max(300),
  checked: z.boolean(),
  createdAt: iso,
  updatedAt: iso,
  schemaVersion: z.literal(1),
});
export type ShoppingItem = z.infer<typeof shoppingItemSchema>;

/* ───────────── Cooking state (meta table) ───────────── */

export const cookingStateSchema = z.object({
  recipeId: id,
  servings: z.number().int().min(1).max(12),
  step: z.number().int().min(0).max(30),
  /** Running timers: step id → end (ms since epoch). */
  timers: z.record(z.string().max(80), z.number().int().min(0)),
  schemaVersion: z.literal(1),
});
export type CookingState = z.infer<typeof cookingStateSchema>;
