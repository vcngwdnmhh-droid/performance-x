import { afterEach, describe, expect, it, vi } from 'vitest';
import { BUILTIN_RECIPES } from '@/modules/nutrition/catalog';
import { generateRecipe, type GeneratorInput } from '@/modules/nutrition/generator';
import { addDays, detectAllergens, dietFits, emptyFilter, filterRecipes, formatAmount, matchByIngredients, mergeNeeds, needsOf, normalizeBarcode, planNeeds, recipeAllergens, recipeConflicts, scaleAmount, tooLate } from '@/modules/nutrition/logic';
import { parseIngredients, parseNutrition } from '@/modules/nutrition/ocrParse';
import { fetchProduct, mapOffHits, mapOffProduct, OffError, RateLimiter } from '@/modules/nutrition/off';
import { mealAnalysisSchema } from '@/modules/nutrition/mealAnalyzer';
import { enhance } from '@/modules/nutrition/scan';
import { ALLERGENS, OCCASIONS, recipeSchema, type FoodPrefs } from '@/validation/nutrition';

const NOW = new Date('2026-12-18T10:00:00Z');
const prefs = (p: Partial<FoodPrefs>): FoodPrefs => ({ id: 'primary', diet: 'all', avoid: [], dislikes: [], updatedAt: NOW.toISOString(), schemaVersion: 1, ...p });
const byId = (id: string) => BUILTIN_RECIPES.find((r) => r.id === id)!;

describe('cookbook', () => {
  it('contains only valid recipes with unique ids and correct ingredient links', () => {
    expect(new Set(BUILTIN_RECIPES.map((r) => r.id)).size).toBe(BUILTIN_RECIPES.length);
    for (const r of BUILTIN_RECIPES) {
      expect(() => recipeSchema.parse(r), r.id).not.toThrow();
      const ids = r.ingredients.map((i) => i.id);
      expect(new Set(ids).size, r.id).toBe(ids.length);
      for (const s of r.steps) for (const i of s.ingredientIds) expect(ids, `${r.id}/${s.id}`).toContain(i);
      const used = new Set(r.steps.flatMap((s) => s.ingredientIds));
      expect(ids.filter((i) => !used.has(i)), `${r.id}: Zutat ohne Schritt`).toEqual([]);
    }
  });

  it('has several recipes for every occasion', () => {
    for (const o of OCCASIONS) expect(BUILTIN_RECIPES.filter((r) => r.occasions.includes(o.id)).length, o.id).toBeGreaterThanOrEqual(4);
  });

  it('labels the diet correctly', () => {
    for (const r of BUILTIN_RECIPES) {
      const names = r.ingredients.map((i) => i.name.toLowerCase()).join(' | ');
      const a = recipeAllergens(r);
      if (r.diet === 'vegan') {
        expect(a, r.id).not.toEqual(expect.arrayContaining(['milk']));
        expect(a, r.id).not.toEqual(expect.arrayContaining(['eggs']));
        expect(names, r.id).not.toMatch(/honig/);
      }
      if (r.diet !== 'meat') expect(names, r.id).not.toMatch(/hähnchen|hack|rind|schwein|schinken|wurst|pute/);
      if (r.diet !== 'fish') expect(a, r.id).not.toContain('fish');
    }
  });

  it('states safe cooking for meat and makes no calorie claims', () => {
    for (const r of BUILTIN_RECIPES) {
      const text = `${r.description} ${r.steps.map((s) => s.text).join(' ')}`;
      if (r.diet === 'meat') expect(text, r.id).toMatch(/nicht mehr rosa/);
      expect(text, r.id).not.toMatch(/kcal|kalorie|abnehm|diät|low.?carb|fettverbrenn/i);
    }
  });
});

describe('allergen hints', () => {
  it.each([
    ['Vollmilch', ['milk']],
    ['Kokosmilch', []],
    ['Mandeldrink', ['nuts']],
    ['Haferdrink', ['gluten']],
    ['Sojajoghurt', ['soy']],
    ['Sojasoße', ['soy', 'gluten']],
    ['Glutenfreie Sojasoße', ['soy']],
    ['Erdnussbutter', ['peanuts']],
    ['Erdnussmus', ['peanuts']],
    ['Eier', ['eggs']],
    ['2 Ei', ['eggs']],
    ['Eisbergsalat', []],
    ['Reis', []],
    ['Reisnudeln', []],
    ['Muskatnuss', []],
    ['Butternut-Kürbis', []],
    ['Walnüsse', ['nuts']],
    ['Nüsse', ['nuts']],
    ['Vollkornbrot', ['gluten']],
    ['Thunfisch', ['fish']],
    ['Hummus', ['sesame']],
    ['Gemüsebrühe', ['celery']],
    ['Glutenfreie Haferflocken', []],
    ['Laktosefreie Milch', ['milk']],
  ] as const)('%s → %j', (name, expected) => {
    expect(detectAllergens(name)).toEqual([...expected]);
  });

  it('warns about diet, allergens and dislikes', () => {
    const r = byId('rb_haehnchen-wrap');
    const c = recipeConflicts(r, prefs({ diet: 'vegetarian', avoid: ['milk'], dislikes: ['Mais'] }));
    expect(c.map((x) => x.kind).sort()).toEqual(['allergen', 'diet', 'dislike']);
    expect(recipeConflicts(r, null)).toEqual([]);
    expect(dietFits('fish', 'fish')).toBe(true);
    expect(dietFits('meat', 'fish')).toBe(false);
  });
});

describe('recipe search', () => {
  it('filters by text, occasion, time, favourites and preferences', () => {
    const none = new Set<string>();
    expect(filterRecipes(BUILTIN_RECIPES, { ...emptyFilter(), query: 'kokos curry' }, none, null).map((r) => r.id)).toEqual(['rb_kichererbsen-curry']);
    expect(filterRecipes(BUILTIN_RECIPES, { ...emptyFilter(), maxMin: 10 }, none, null).every((r) => r.prepMin! + r.cookMin! <= 10)).toBe(true);
    expect(filterRecipes(BUILTIN_RECIPES, { ...emptyFilter(), onlyFavorites: true }, new Set(['rb_linsensuppe']), null)).toHaveLength(1);
    const vegan = filterRecipes(BUILTIN_RECIPES, { ...emptyFilter(), onlyFitting: true }, none, prefs({ diet: 'vegan', avoid: ['gluten'] }));
    expect(vegan.length).toBeGreaterThan(2);
    expect(vegan.every((r) => r.diet === 'vegan' && !recipeAllergens(r).includes('gluten'))).toBe(true);
    // Unknown duration never passes a time filter.
    const unknown = { ...byId('rb_linsensuppe'), prepMin: null, cookMin: null };
    expect(filterRecipes([unknown], { ...emptyFilter(), maxMin: 45 }, none, null)).toEqual([]);
  });

  it('ranks recipes by matching ingredients', () => {
    const m = matchByIngredients(BUILTIN_RECIPES, 'Reis, Brokkoli, Karotte');
    expect(m[0]!.recipe.id).toBe('rb_haehnchen-reis');
    expect(m[0]!.hits).toHaveLength(3);
    expect(matchByIngredients(BUILTIN_RECIPES, 'xyzzy')).toEqual([]);
  });
});

describe('amounts and shopping', () => {
  it('scales and formats practical amounts', () => {
    expect(scaleAmount(70, 2, 'g')).toBe(140);
    expect(scaleAmount(320, 1 / 4, 'g')).toBe(80);
    expect(scaleAmount(1, 1 / 4, 'Stück')).toBe(0.25);
    expect(scaleAmount(null, 3, 'g')).toBeNull();
    expect(formatAmount(1.5, 'Stück')).toBe('1½ Stück');
    expect(formatAmount(0.25, 'Stück')).toBe('¼ Stück');
    expect(formatAmount(null, '')).toBe('nach Geschmack');
  });

  it('adds up same name and unit only and never invents amounts', () => {
    const n = mergeNeeds([
      { name: 'Reis', amount: 100, unit: 'g', from: 'A' },
      { name: 'reis', amount: 50, unit: 'g', from: 'B' },
      { name: 'Reis', amount: 1, unit: 'Packung', from: 'C' },
      { name: 'Reis', amount: null, unit: 'g', from: 'D' },
    ]);
    expect(n).toEqual([
      { name: 'Reis', amount: 150, unit: 'g', from: 'A, B' },
      { name: 'Reis', amount: 1, unit: 'Packung', from: 'C' },
      { name: 'Reis', amount: null, unit: 'g', from: 'D' },
    ]);
  });

  it('collects the needs of a week and reports meals without recipe', () => {
    const r = byId('rb_linsensuppe');
    const base = { slot: 'lunch' as const, prepGroup: null, cookOn: null, note: '', createdAt: NOW.toISOString(), updatedAt: NOW.toISOString(), schemaVersion: 1 as const };
    const res = planNeeds(
      [
        { ...base, id: '1', date: '2026-12-21', title: r.title, recipeId: r.id, servings: 2 },
        { ...base, id: '2', date: '2026-12-22', title: r.title, recipeId: r.id, servings: 2 },
        { ...base, id: '3', date: '2026-12-23', title: 'Kantine', recipeId: null, servings: 1 },
      ],
      new Map([[r.id, r]]),
    );
    expect(res.withoutRecipe).toEqual(['Kantine']);
    const full = needsOf(r, 4).find((n) => n.name === 'Rote Linsen')!;
    expect(Math.abs(res.needs.find((n) => n.name === 'Rote Linsen')!.amount! - full.amount!)).toBeLessThanOrEqual(5);
  });

  it('warns when a prepared portion is too old', () => {
    expect(tooLate({ keepsDays: 2 }, '2026-12-30', '2027-01-01')).toBe(false);
    expect(tooLate({ keepsDays: 2 }, '2026-12-30', '2027-01-02')).toBe(true);
    expect(tooLate({ keepsDays: null }, '2026-12-01', '2026-12-30')).toBe(false);
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
  });
});

describe('barcode', () => {
  it('accepts valid codes and rejects typos', () => {
    expect(normalizeBarcode('3017620422003')).toBe('3017620422003');
    expect(normalizeBarcode('4 006381 333931')).toBe('4006381333931');
    expect(normalizeBarcode('96385074')).toBe('96385074');
    expect(normalizeBarcode('036000291452')).toBe('0036000291452');
    expect(normalizeBarcode('3017620422004')).toBeNull();
    expect(normalizeBarcode('123')).toBeNull();
    expect(normalizeBarcode('abc')).toBeNull();
  });
});

describe('recipe generator', () => {
  const input = (p: Partial<GeneratorInput> = {}): GeneratorInput => ({ occasion: 'dinner', servings: 2, maxMin: 30, noCooking: false, prefs: null, include: '', ...p });

  it('always returns valid recipes within the limits', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const g = generateRecipe(input({ maxMin: seed % 2 ? 20 : 45 }), seed, NOW)!;
      expect(() => recipeSchema.parse(g.recipe)).not.toThrow();
      expect(g.recipe.prepMin! + g.recipe.cookMin!).toBeLessThanOrEqual(seed % 2 ? 20 : 45);
      const ids = new Set(g.recipe.ingredients.map((i) => i.id));
      expect(g.recipe.steps.every((s) => s.ingredientIds.every((i) => ids.has(i)))).toBe(true);
    }
  });

  it('respects diet, allergens and dislikes', () => {
    const p = prefs({ diet: 'vegan', avoid: ['gluten', 'soy'], dislikes: ['Paprika'] });
    for (let seed = 1; seed <= 200; seed++) {
      const r = generateRecipe(input({ prefs: p }), seed, NOW)!.recipe;
      expect(recipeConflicts(r, p), r.title).toEqual([]);
      expect(r.diet).toBe('vegan');
    }
  });

  it('never uses raw meat, fish or eggs without cooking', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = generateRecipe(input({ noCooking: true, maxMin: 20 }), seed, NOW)!.recipe;
      expect(r.ingredients.map((i) => i.name).join(' ')).not.toMatch(/Hähnchen|Hack|Lachs|Eier|Kartoffeln/);
      expect(r.tools).toEqual(['cold']);
    }
  });

  it('is deterministic, uses wishes and admits what it could not use', () => {
    expect(generateRecipe(input(), 7, NOW)).toEqual(generateRecipe(input(), 7, NOW));
    const g = generateRecipe(input({ include: 'Brokkoli, Feta, Ananas' }), 3, NOW)!;
    const names = g.recipe.ingredients.map((i) => i.name);
    expect(names).toContain('Brokkoli');
    expect(names).toContain('Feta');
    expect(g.unused).toEqual(['ananas']);
  });

  it('returns null instead of breaking a rule', () => {
    expect(generateRecipe(input({ maxMin: 5 }), 1, NOW)).toBeNull();
  });
});

describe('label text (OCR)', () => {
  const LABEL = `Zutaten: Weizenmehl, Zucker, Palmöl, HASEL-
NÜSSE 13 %, Magermilchpulver, Emulgator Leci-
thine (Soja).
Kann Spuren von Erdnüssen enthalten.

Durchschnittliche Nährwerte pro 100 g
Energie 2252 kJ / 539 kcal
Fett 30,9 g
davon gesättigte Fettsäuren 10,6 g
Kohlenhydrate 57,5 g
davon Zucker 56,3 g
Eiweiß 6,3 g
Salz O,107 g`;

  it('reads the nutrition table and leaves missing rows empty', () => {
    expect(parseNutrition(LABEL)).toEqual({ energyKcal: 539, fat: 30.9, saturatedFat: 10.6, carbs: 57.5, sugars: 56.3, fiber: null, protein: 6.3, salt: null });
    expect(parseNutrition('Salz O,5 g').salt).toBe(0.5);
    expect(parseNutrition('Fett 309 g').fat).toBeNull();
    expect(parseNutrition('').energyKcal).toBeNull();
  });

  it('extracts the ingredient list and joins hyphenated words', () => {
    const t = parseIngredients(LABEL);
    expect(t).toMatch(/^Weizenmehl, Zucker/);
    expect(t).toContain('Lecithine (Soja)');
    expect(t).not.toMatch(/Nährwert|Energie/);
    expect(parseIngredients('kein Treffer')).toBe('');
  });

  it('stretches the contrast', () => {
    const d = new Uint8ClampedArray([100, 100, 100, 255, 150, 150, 150, 255]);
    enhance(d);
    expect([d[0], d[4], d[3]]).toEqual([0, 255, 255]);
  });
});

describe('Open Food Facts', () => {
  afterEach(() => vi.unstubAllGlobals());
  const raw = {
    status: 1,
    product: {
      product_name: 'Spread',
      product_name_de: 'Aufstrich <b>x</b>',
      brands: 'Marke',
      ingredients_text_de: 'Zucker, _Haselnüsse_',
      allergens_tags: ['en:nuts', 'en:milk', 'en:unknown'],
      traces_tags: ['en:gluten'],
      nutriments: { 'energy-kcal_100g': 539, fat_100g: '30.9', sugars_100g: 560, salt_100g: 0 },
      last_modified_t: 1797590948,
    },
  };

  it('maps data as plain text, keeps real zeros and drops implausible values', () => {
    const p = mapOffProduct(raw, '3017620422003', NOW);
    expect(p).toMatchObject({ name: 'Aufstrich x', ingredients: 'Zucker, Haselnüsse', allergens: ['milk', 'nuts'], traces: ['gluten'], source: 'off' });
    expect(p.nutrition).toMatchObject({ energyKcal: 539, fat: 30.9, sugars: null, salt: 0, protein: null });
  });

  it('treats missing allergens as unknown, not as free of allergens', () => {
    expect(mapOffProduct({ status: 1, product: { product_name: 'X', allergens_tags: [] } }, '96385074', NOW).allergens).toBeNull();
  });

  it('reports missing products and broken answers', () => {
    expect(() => mapOffProduct({ status: 0 }, '96385074', NOW)).toThrow(OffError);
    expect(() => mapOffProduct('nope', '96385074', NOW)).toThrow(/unbrauchbare/);
  });

  it('reads search hits defensively', () => {
    const hits = mapOffHits({ hits: [{ code: '20223360', product_name: 'Haferflocken', brands: ['xx:crownfield'], quantity: '500g' }, { code: 'x', product_name: 'kaputt' }, null, { code: '20223360', product_name: 'doppelt' }] });
    expect(hits).toEqual([{ barcode: '20223360', name: 'Haferflocken', brand: 'crownfield', quantity: '500g' }]);
  });

  it('limits requests per minute', () => {
    const l = new RateLimiter(2);
    expect([l.take(0), l.take(1), l.take(2), l.take(60_001)]).toEqual([true, true, false, true]);
  });

  it('sends only the barcode and turns network errors into messages', async () => {
    const f = vi.fn().mockRejectedValue(new TypeError('net'));
    vi.stubGlobal('fetch', f);
    await expect(fetchProduct('96385074', NOW)).rejects.toMatchObject({ kind: 'offline' });
    const [url, init] = f.mock.calls[0]! as [string, RequestInit];
    expect(url).toMatch(/^https:\/\/world\.openfoodfacts\.org\/api\/v2\/product\/96385074\?fields=/);
    expect(init).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
    f.mockResolvedValue(new Response('{}', { status: 404 }));
    await expect(fetchProduct('96385074', NOW)).rejects.toMatchObject({ kind: 'not-found' });
    f.mockResolvedValue(new Response('<html>', { status: 503 }));
    await expect(fetchProduct('96385074', NOW)).rejects.toMatchObject({ kind: 'server' });
  });
});

it('the AI interface has no room for amounts or allergens from photos', () => {
  expect(Object.keys(mealAnalysisSchema.parse({ description: '', candidates: [], allergens: ['x'], kcal: 5 }))).toEqual(['description', 'candidates']);
  expect(ALLERGENS).toHaveLength(14);
});
