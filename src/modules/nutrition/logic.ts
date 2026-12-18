import type { AllergenId, FoodPrefs, MealPlan, Occasion, Recipe, RecipeDiet, ShoppingItem, Tool, Unit } from '@/validation/nutrition';

/** Pure rules of the Nutrition Center. */

/* ───────────── Allergens ───────────── */

/** Removed before matching: words that contain an allergen word without (or with another) allergen. */
const MISLEADING =
  /kokos(?:nuss)?milch|kokosjoghurt|reis(?:milch|drink)|mandel(?:milch|drink|butter)|hafer(?:milch|drink)|soja(?:milch|drink|joghurt|quark|sahne)|erdnussbutter|nussbutter|cashewbutter|kakaobutter|kokosnuss|muskatnuss|buchweizen(?:mehl|nudeln)?|butternut(?:kürbis)?|maismehl|reismehl|kichererbsenmehl|kartoffelmehl|glasnudeln|reisnudeln|buttersalat|glutenfreie?[rsnm]?\s+\S+/g;

const RULES: readonly [AllergenId, RegExp][] = [
  ['gluten', /weizen|dinkel|roggen|gerste|hafer|grünkern|mehl|brot|brötchen|baguette|toast|nudel|pasta|spaghetti|penne|spätzle|couscous|bulgur|seitan|wrap|tortilla|zwieback|müsli|grieß|keks|gnocchi/],
  ['milk', /milch|butter|käse|quark|joghurt|jogurt|skyr|sahne|schmand|crème|creme fraiche|feta|mozzarella|parmesan|gouda|ricotta|molke|whey|kefir|mascarpone|emmentaler/],
  ['eggs', /(?:^|[^\p{L}])(?:ei|eier|eigelb|eiklar|vollei|rührei)(?![\p{L}])|mayonnaise/u],
  ['nuts', /mandel|haselnuss|haselnüsse|walnuss|walnüsse|cashew|pistazie|paranuss|pekan|macadamia|(?:^|[^\p{L}])nuss|(?:^|[^\p{L}])nüsse|marzipan/u],
  ['peanuts', /erdnuss|erdnüsse/],
  ['soy', /soja|tofu|edamame|miso|tempeh/],
  ['fish', /fisch|lachs|forelle|kabeljau|sardine|sardelle|hering|makrele/],
  ['crustaceans', /garnele|krabbe|shrimp|krebs|hummer|scampi/],
  ['molluscs', /muschel|tintenfisch|calamari|auster/],
  ['sesame', /sesam|tahin|hummus/],
  ['celery', /sellerie|gemüsebrühe/],
  ['mustard', /senf/],
  ['lupin', /lupine/],
  ['sulphites', /sulfit|schwefeldioxid|geschwefelt/],
];

/**
 * Suggests allergens from an ingredient text. A keyword hint only – it can miss
 * things (e.g. processed products), therefore the UI always says "Etikett prüfen".
 */
export function detectAllergens(text: string): AllergenId[] {
  const t = text.toLowerCase();
  const found = new Set<AllergenId>();
  if (/soja/.test(t)) found.add('soy');
  if (/mandel|cashew|(?:^|[^\p{L}])nussbutter/u.test(t)) found.add('nuts');
  if (/erdnuss|erdnüsse/.test(t)) found.add('peanuts');
  // Ordinary soy sauce is brewed with wheat; "Tamari" usually is not.
  if (/hafer(?:milch|drink)|soja(?:soße|sosse|sauce)/.test(t) && !/glutenfrei/.test(t)) found.add('gluten');
  const rest = t.replace(MISLEADING, ' ');
  for (const [id, re] of RULES) if (re.test(rest)) found.add(id);
  return [...found];
}

export const recipeAllergens = (r: Pick<Recipe, 'ingredients'>): AllergenId[] => [...new Set(r.ingredients.flatMap((i) => detectAllergens(i.name)))];

/* ───────────── Preferences ───────────── */

const DIET_RANK: Record<RecipeDiet, number> = { vegan: 0, vegetarian: 1, fish: 2, meat: 3 };
const PREF_RANK: Record<FoodPrefs['diet'], number> = { vegan: 0, vegetarian: 1, fish: 2, all: 3 };
export const dietFits = (diet: RecipeDiet, pref: FoodPrefs['diet']) => DIET_RANK[diet] <= PREF_RANK[pref];

export interface Conflict {
  kind: 'diet' | 'allergen' | 'dislike';
  text: string;
}

export function recipeConflicts(r: Pick<Recipe, 'diet' | 'ingredients'>, prefs: FoodPrefs | null, label: (a: AllergenId) => string = (a) => a): Conflict[] {
  if (!prefs) return [];
  const out: Conflict[] = [];
  const has = new Set(recipeAllergens(r));
  for (const a of prefs.avoid) if (has.has(a)) out.push({ kind: 'allergen', text: `enthält vermutlich ${label(a)}` });
  if (!dietFits(r.diet, prefs.diet)) out.push({ kind: 'diet', text: 'passt nicht zu deiner Ernährungsweise' });
  for (const d of prefs.dislikes) {
    const q = d.toLowerCase();
    if (r.ingredients.some((i) => i.name.toLowerCase().includes(q))) out.push({ kind: 'dislike', text: `mit ${d}` });
  }
  return out;
}

/* ───────────── Recipe search ───────────── */

export interface RecipeFilter {
  query: string;
  occasion: Occasion | null;
  tool: Tool | null;
  maxMin: number | null;
  onlyFavorites: boolean;
  onlyOwn: boolean;
  onlyFitting: boolean;
}
export const emptyFilter = (): RecipeFilter => ({ query: '', occasion: null, tool: null, maxMin: null, onlyFavorites: false, onlyOwn: false, onlyFitting: false });

export const totalMin = (r: Pick<Recipe, 'prepMin' | 'cookMin'>): number | null => (r.prepMin === null && r.cookMin === null ? null : (r.prepMin ?? 0) + (r.cookMin ?? 0));

export function filterRecipes(list: readonly Recipe[], f: RecipeFilter, favorites: ReadonlySet<string>, prefs: FoodPrefs | null): Recipe[] {
  const words = f.query.toLowerCase().split(/[\s,]+/).filter(Boolean);
  return list.filter((r) => {
    if (f.occasion && !r.occasions.includes(f.occasion)) return false;
    if (f.tool && !r.tools.includes(f.tool)) return false;
    if (f.onlyFavorites && !favorites.has(r.id)) return false;
    if (f.onlyOwn && r.origin === 'builtin') return false;
    const min = totalMin(r);
    // Unknown duration never passes a time filter.
    if (f.maxMin !== null && (min === null || min > f.maxMin)) return false;
    if (f.onlyFitting && recipeConflicts(r, prefs).length) return false;
    if (!words.length) return true;
    const hay = `${r.title} ${r.description} ${r.ingredients.map((i) => i.name).join(' ')}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

/** Manual alternative to the photo scanner: which recipes use what I have? */
export function matchByIngredients(list: readonly Recipe[], input: string): { recipe: Recipe; hits: string[] }[] {
  const words = [...new Set(input.toLowerCase().split(/[,;\n]+/).map((w) => w.trim()).filter((w) => w.length > 1))];
  return list
    .map((recipe) => ({ recipe, hits: words.filter((w) => recipe.title.toLowerCase().includes(w) || recipe.ingredients.some((i) => i.name.toLowerCase().includes(w))) }))
    .filter((m) => m.hits.length > 0)
    .sort((a, b) => b.hits.length - a.hits.length || a.recipe.ingredients.length - b.recipe.ingredients.length);
}

/* ───────────── Amounts ───────────── */

/** Weights are rounded to practical values, countable units to quarters. */
export function scaleAmount(amount: number | null, factor: number, unit: Unit): number | null {
  if (amount === null) return null;
  if (factor === 1) return amount;
  const v = amount * factor;
  if (unit === 'g' || unit === 'ml') return v >= 20 ? Math.round(v / 5) * 5 : Math.max(1, Math.round(v));
  return Math.max(0.25, Math.round(v * 4) / 4);
}

const FRACTIONS: Record<string, string> = { '0.25': '¼', '0.5': '½', '0.75': '¾' };
export function formatAmount(amount: number | null, unit: Unit): string {
  if (amount === null) return unit || 'nach Geschmack';
  const whole = Math.floor(amount);
  const frac = FRACTIONS[String(Math.round((amount - whole) * 100) / 100)];
  const num = frac ? `${whole || ''}${frac}` : String(Math.round(amount * 100) / 100).replace('.', ',');
  return unit ? `${num} ${unit}` : num;
}

/* ───────────── Shopping list ───────────── */

export interface Need {
  name: string;
  amount: number | null;
  unit: Unit;
  from: string;
}

export function needsOf(recipe: Recipe, servings: number, only?: ReadonlySet<string>): Need[] {
  const f = servings / recipe.servings;
  return recipe.ingredients.filter((i) => !only || only.has(i.id)).map((i) => ({ name: i.name, amount: scaleAmount(i.amount, f, i.unit), unit: i.unit, from: recipe.title }));
}

/** "nach Geschmack" stays its own line: adding it to a known amount would hide it. */
const needKey = (n: { name: string; unit: string; amount: number | null }) => `${n.name.trim().toLowerCase()}|${n.unit}|${n.amount === null}`;

export const addAmounts = (a: number | null, b: number | null) => (a === null || b === null ? null : Math.round((a + b) * 100) / 100);
export const joinFrom = (a: string, b: string) => [...new Set([...a.split(', '), ...b.split(', ')].filter(Boolean))].join(', ').slice(0, 300);

/** Adds needs up by name + unit. Never converts units and never guesses a missing amount. */
export function mergeNeeds(needs: readonly Need[]): Need[] {
  const map = new Map<string, Need>();
  for (const n of needs) {
    const cur = map.get(needKey(n));
    if (!cur) map.set(needKey(n), { ...n });
    else {
      cur.amount = addAmounts(cur.amount, n.amount);
      cur.from = joinFrom(cur.from, n.from);
    }
  }
  return [...map.values()];
}

/** Open item of the list that a need can be added to. */
export const findOpenItem = (items: readonly ShoppingItem[], n: Need) => items.find((i) => !i.checked && needKey(i) === needKey(n));

export function planNeeds(plans: readonly MealPlan[], recipes: ReadonlyMap<string, Recipe>): { needs: Need[]; withoutRecipe: string[] } {
  const needs: Need[] = [];
  const withoutRecipe: string[] = [];
  for (const p of plans) {
    const r = p.recipeId ? recipes.get(p.recipeId) : undefined;
    if (r) needs.push(...needsOf(r, p.servings));
    else withoutRecipe.push(p.title);
  }
  return { needs: mergeNeeds(needs), withoutRecipe };
}

/* ───────────── Barcode ───────────── */

/** Returns the normalised barcode (UPC-A → EAN-13) or null if length or check digit is wrong. */
export function normalizeBarcode(raw: string): string | null {
  let c = raw.replace(/[\s-]/g, '');
  if (!/^\d+$/.test(c)) return null;
  if (c.length === 12) c = `0${c}`;
  if (![8, 13, 14].includes(c.length)) return null;
  const digits = [...c].map(Number);
  const check = digits.pop();
  const sum = digits.reverse().reduce((s, d, i) => s + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check ? c : null;
}

/* ───────────── Meal prep ───────────── */

const dayNumber = (k: string) => Math.round(Date.parse(`${k}T12:00:00Z`) / 86_400_000);
export const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from);
export const addDays = (k: string, n: number) => new Date(Date.parse(`${k}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** Would this portion be eaten later than the recipe keeps in the fridge? */
export const tooLate = (recipe: Pick<Recipe, 'keepsDays'>, cookOn: string, date: string) => recipe.keepsDays !== null && daysBetween(cookOn, date) > recipe.keepsDays;
