import type { DietPref, FoodPrefs, Occasion, Recipe, RecipeDiet, RecipeIngredient, RecipeStep, Tool, Unit } from '@/validation/nutrition';
import { detectAllergens, dietFits } from './logic';

/**
 * Rule-based recipe generator (no AI): combines a filling base, a protein
 * source, vegetables and a seasoning that fit together, respecting diet,
 * allergens and dislikes. Same seed → same recipe.
 */

interface Part {
  name: string;
  amount: number;
  unit: Unit;
  diet: RecipeDiet;
}
interface Base extends Part {
  step: string;
  min: number;
  tool: Tool;
}
interface Protein extends Part {
  /** Preparation when cooked; must state safe cooking for meat, fish and eggs. */
  hot: string;
  min: number;
  /** null = must not be used without cooking. */
  cold: string | null;
}
interface Veg extends Part {
  raw: boolean;
}
interface Style {
  name: string;
  parts: Part[];
  step: string;
}

const p = (name: string, amount: number, unit: Unit, diet: RecipeDiet = 'vegan'): Part => ({ name, amount, unit, diet });

const BASES: readonly Base[] = [
  { ...p('Vollkornnudeln', 110, 'g'), step: 'Nudeln in Salzwasser nach Packungsangabe kochen und abgießen.', min: 10, tool: 'pot' },
  { ...p('Reis', 75, 'g'), step: 'Reis nach Packungsangabe kochen.', min: 18, tool: 'pot' },
  { ...p('Kartoffeln', 300, 'g'), step: 'Kartoffeln waschen, in Würfel schneiden und in Salzwasser weich kochen.', min: 15, tool: 'pot' },
  { ...p('Bulgur', 80, 'g'), step: 'Bulgur nach Packungsangabe garen.', min: 12, tool: 'pot' },
  { ...p('Couscous', 80, 'g'), step: 'Couscous mit der gleichen Menge kochendem Wasser übergießen und abgedeckt quellen lassen.', min: 5, tool: 'cold' },
  { ...p('Vollkorn-Wraps', 2, 'Stück'), step: 'Wraps bereitlegen.', min: 0, tool: 'cold' },
  { ...p('Vollkornbrot', 2, 'Scheiben'), step: 'Brot bereitlegen oder toasten.', min: 0, tool: 'cold' },
  { ...p('Reisnudeln', 80, 'g'), step: 'Reisnudeln nach Packungsangabe mit kochendem Wasser übergießen und ziehen lassen.', min: 6, tool: 'cold' },
];

const PROTEINS: readonly Protein[] = [
  { ...p('Hähnchenbrust', 130, 'g', 'meat'), hot: 'Hähnchen in Streifen schneiden und braten, bis es innen nicht mehr rosa ist. Brett und Messer danach heiß waschen.', min: 8, cold: null },
  { ...p('Rinderhackfleisch', 120, 'g', 'meat'), hot: 'Hackfleisch krümelig und vollständig durchbraten.', min: 8, cold: null },
  { ...p('Lachsfilet', 130, 'g', 'fish'), hot: 'Lachs von beiden Seiten braten, bis er sich leicht zerteilen lässt.', min: 8, cold: null },
  { ...p('Thunfisch', 0.5, 'Dose', 'fish'), hot: 'Thunfisch abtropfen lassen und kurz miterhitzen.', min: 2, cold: 'Thunfisch abtropfen lassen und zerteilen.' },
  { ...p('Eier', 2, 'Stück', 'vegetarian'), hot: 'Eier verquirlen und in der Pfanne vollständig stocken lassen.', min: 4, cold: null },
  { ...p('Feta', 70, 'g', 'vegetarian'), hot: 'Feta zerbröseln und zum Schluss unterheben.', min: 1, cold: 'Feta zerbröseln.' },
  { ...p('Hüttenkäse', 150, 'g', 'vegetarian'), hot: 'Hüttenkäse zum Schluss darauf geben.', min: 0, cold: 'Hüttenkäse bereitstellen.' },
  { ...p('Kichererbsen', 0.5, 'Dose'), hot: 'Kichererbsen abspülen und knusprig anbraten.', min: 5, cold: 'Kichererbsen abspülen und abtropfen lassen.' },
  { ...p('Kidneybohnen', 0.5, 'Dose'), hot: 'Bohnen abspülen und miterhitzen.', min: 3, cold: 'Bohnen abspülen und abtropfen lassen.' },
  { ...p('Räuchertofu', 120, 'g'), hot: 'Tofu würfeln und rundum anbraten.', min: 6, cold: 'Tofu fein würfeln.' },
];

const VEGETABLES: readonly Veg[] = [
  { ...p('Paprika', 0.5, 'Stück'), raw: true },
  { ...p('Kirschtomaten', 100, 'g'), raw: true },
  { ...p('Gurke', 0.25, 'Stück'), raw: true },
  { ...p('Karotte', 1, 'Stück'), raw: true },
  { ...p('Mais', 0.5, 'Dose'), raw: true },
  { ...p('Brokkoli', 150, 'g'), raw: false },
  { ...p('Zucchini', 0.5, 'Stück'), raw: false },
  { ...p('Champignons', 100, 'g'), raw: false },
  { ...p('Erbsen (TK)', 100, 'g'), raw: false },
];

const STYLES: readonly Style[] = [
  { name: 'mediterran', parts: [p('Olivenöl', 1, 'EL'), p('Italienische Kräuter', 1, 'TL'), p('Zitronensaft', 1, 'TL')], step: 'Mit Olivenöl, Kräutern und Zitronensaft abschmecken.' },
  { name: 'mit Joghurt-Dip', parts: [p('Rapsöl', 1, 'TL'), p('Naturjoghurt', 80, 'g', 'vegetarian'), p('Schnittlauch', 1, 'EL')], step: 'Joghurt mit Schnittlauch, Salz und Pfeffer verrühren und dazugeben.' },
  { name: 'asiatisch', parts: [p('Rapsöl', 1, 'EL'), p('Sojasoße', 1, 'EL'), p('Ingwer, gerieben', 1, 'TL')], step: 'Mit Sojasoße und Ingwer würzen.' },
  { name: 'mit Tomatensoße', parts: [p('Olivenöl', 1, 'TL'), p('Passierte Tomaten', 120, 'g'), p('Oregano', 1, 'TL')], step: 'Passierte Tomaten mit Oregano, Salz und Pfeffer erhitzen und unterrühren.' },
  { name: 'mit Hummus', parts: [p('Olivenöl', 1, 'TL'), p('Hummus', 60, 'g')], step: 'Mit Hummus servieren.' },
];

export interface GeneratorInput {
  occasion: Occasion;
  servings: number;
  maxMin: number;
  /** No stove or oven available. */
  noCooking: boolean;
  prefs: FoodPrefs | null;
  /** Must be used if possible ("Brokkoli, Reis"). */
  include: string;
}

/** Small deterministic PRNG (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function allowed(part: Part, pref: DietPref, prefs: FoodPrefs | null): boolean {
  if (!dietFits(part.diet, pref)) return false;
  if (!prefs) return true;
  const n = part.name.toLowerCase();
  if (prefs.dislikes.some((d) => n.includes(d.toLowerCase()))) return false;
  return !detectAllergens(part.name).some((a) => prefs.avoid.includes(a));
}

const RANK: Record<RecipeDiet, number> = { vegan: 0, vegetarian: 1, fish: 2, meat: 3 };

export interface Generated {
  recipe: Recipe;
  /** Requested ingredients the rules could not use. */
  unused: string[];
}

/** Returns null when diet, allergens and time leave no sensible combination. */
export function generateRecipe(input: GeneratorInput, seed: number, now: Date): Generated | null {
  const rand = rng(seed);
  const pref = input.prefs?.diet ?? 'all';
  const wanted = input.include
    .toLowerCase()
    .split(/[,;\n]+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 1);
  const isWanted = (x: Part) => wanted.some((w) => x.name.toLowerCase().includes(w) || w.includes(x.name.toLowerCase()));
  const pick = <T extends Part>(list: readonly T[]): T | null => {
    const pool = list.some(isWanted) ? list.filter(isWanted) : list;
    return pool[Math.floor(rand() * pool.length)] ?? null;
  };

  const PREP = 10;
  const ok = (x: Part) => allowed(x, pref, input.prefs);
  const base = pick(BASES.filter((b) => ok(b) && (!input.noCooking || b.tool === 'cold') && PREP + b.min <= input.maxMin));
  if (!base) return null;
  // Base and topping cook in parallel; a pan adds its own time.
  const protein = pick(PROTEINS.filter((x) => ok(x) && (input.noCooking ? x.cold !== null : PREP + Math.max(base.min, x.min + 5) <= input.maxMin)));
  if (!protein) return null;
  const vegs: Veg[] = [];
  let pool = VEGETABLES.filter((v) => ok(v) && (!input.noCooking || v.raw));
  const wantedVegs = pool.filter(isWanted).length;
  while (vegs.length < Math.max(2, Math.min(3, wantedVegs)) && pool.length) {
    const v = pick(pool);
    if (!v) break;
    vegs.push(v);
    pool = pool.filter((x) => x !== v);
  }
  if (!vegs.length) return null;
  const styles = STYLES.filter((s) => s.parts.every(ok) && (!input.noCooking || s.name !== 'mit Tomatensoße'));
  const style = styles[Math.floor(rand() * styles.length)] ?? null;

  const parts: Part[] = [base, protein, ...vegs, ...(style?.parts ?? [p('Rapsöl', 1, 'TL')])];
  const ingredients: RecipeIngredient[] = parts.map((x, i) => ({ id: `i${i + 1}`, name: x.name, amount: Math.round(x.amount * input.servings * 100) / 100, unit: x.unit, alternative: '' }));
  ingredients.push({ id: 'salt', name: 'Salz und Pfeffer', amount: null, unit: '', alternative: '' });
  const idOf = (x: Part) => `i${parts.indexOf(x) + 1}`;

  const steps: Omit<RecipeStep, 'id'>[] = [];
  steps.push({ text: base.step, timerMin: base.min || null, ingredientIds: [idOf(base)] });
  steps.push({ text: `${vegs.map((v) => v.name).join(', ')} waschen, abtropfen lassen und klein schneiden (falls nötig).`, timerMin: null, ingredientIds: vegs.map(idOf) });
  if (input.noCooking) steps.push({ text: protein.cold!, timerMin: null, ingredientIds: [idOf(protein)] });
  else {
    steps.push({ text: protein.hot, timerMin: protein.min || null, ingredientIds: [idOf(protein), ...(style?.parts[0] ? [idOf(style.parts[0])] : [])] });
    const toCook = vegs.filter((v) => !v.raw);
    if (toCook.length) steps.push({ text: `${toCook.map((v) => v.name).join(' und ')} mit einem Schluck Wasser bissfest garen.`, timerMin: 5, ingredientIds: toCook.map(idOf) });
  }
  steps.push({ text: `${style?.step ?? 'Mit Öl, Salz und Pfeffer abschmecken.'} ${base.name.includes('Wrap') ? 'Alles in die Wraps füllen und einrollen.' : 'Alles zusammen anrichten.'}`, timerMin: null, ingredientIds: [...(style?.parts ?? []).map(idOf), 'salt'] });

  const tools = new Set<Tool>();
  if (input.noCooking) tools.add('cold');
  else {
    tools.add('pan');
    if (base.tool === 'pot') tools.add('pot');
  }
  const diet = parts.reduce<RecipeDiet>((d, x) => (RANK[x.diet] > RANK[d] ? x.diet : d), 'vegan');
  const iso = now.toISOString();
  const used = parts.map((x) => x.name.toLowerCase());
  return {
    recipe: {
      id: `gen_${seed >>> 0}`,
      title: `${protein.name} mit ${base.name} ${style?.name ?? ''}`.trim(),
      description: `Regelbasiert zusammengestellt mit ${vegs.map((v) => v.name).join(', ')}. Nicht probegekocht – beim Würzen nach Geschmack anpassen.`,
      occasions: [input.occasion],
      diet,
      tools: [...tools],
      servings: input.servings,
      prepMin: PREP,
      cookMin: input.noCooking ? base.min : Math.max(base.min, protein.min + 5),
      ingredients,
      steps: steps.map((s, i) => ({ id: `s${i + 1}`, ...s })),
      keepsDays: null,
      freezable: false,
      origin: 'generated',
      createdAt: iso,
      updatedAt: iso,
      schemaVersion: 1,
    },
    unused: wanted.filter((w) => !used.some((u) => u.includes(w) || w.includes(u))),
  };
}
