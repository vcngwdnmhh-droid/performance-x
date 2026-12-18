import { z } from 'zod';
import { ALLERGENS, barcodeSchema, productSchema, type AllergenId, type NutritionFacts, type Product } from '@/validation/nutrition';

/**
 * Open Food Facts client (ODbL data, attribution shown in the UI).
 * Called only on user action; sends only the barcode or the typed search term.
 * Limits of the service: 15 product reads and 10 searches per minute – we stay below.
 */
const PRODUCT_URL = 'https://world.openfoodfacts.org/api/v2/product/';
const SEARCH_URL = 'https://search.openfoodfacts.org/search';
const TIMEOUT_MS = 12_000;
const FIELDS = 'code,product_name,product_name_de,brands,quantity,ingredients_text,ingredients_text_de,allergens_tags,traces_tags,nutriments,last_modified_t';

export type OffErrorKind = 'offline' | 'not-found' | 'rate-limit' | 'server' | 'invalid';
const MESSAGES: Record<OffErrorKind, string> = {
  offline: 'Keine Verbindung zu Open Food Facts. Gespeicherte und eigene Produkte funktionieren weiter.',
  'not-found': 'Zu diesem Barcode gibt es bei Open Food Facts keinen Eintrag.',
  'rate-limit': 'Zu viele Abfragen in kurzer Zeit. Bitte warte eine Minute.',
  server: 'Open Food Facts antwortet gerade nicht. Versuch es später noch einmal.',
  invalid: 'Open Food Facts hat unbrauchbare Daten geliefert.',
};
export class OffError extends Error {
  readonly kind: OffErrorKind;
  constructor(kind: OffErrorKind) {
    super(MESSAGES[kind]);
    this.kind = kind;
  }
}

/** Sliding one-minute window. */
export class RateLimiter {
  private times: number[] = [];
  private readonly max: number;
  constructor(max: number) {
    this.max = max;
  }
  take(now: number): boolean {
    this.times = this.times.filter((t) => now - t < 60_000);
    if (this.times.length >= this.max) return false;
    this.times.push(now);
    return true;
  }
}
const productLimit = new RateLimiter(12);
const searchLimit = new RateLimiter(8);

const text = z.string().nullish().catch(null);
const tags = z.array(z.string()).nullish().catch(null);
const offProductSchema = z.object({
  product_name: text,
  product_name_de: text,
  brands: text,
  quantity: text,
  ingredients_text: text,
  ingredients_text_de: text,
  allergens_tags: tags,
  traces_tags: tags,
  nutriments: z.record(z.string(), z.unknown()).nullish().catch(null),
  last_modified_t: z.number().nullish().catch(null),
});
const offResponseSchema = z.object({ status: z.number().optional(), product: offProductSchema.optional() });

/** Plain text: OFF marks allergens as _word_ or with span tags. */
const clean = (s: string | null | undefined, max: number) =>
  (s ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/_/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);

const toAllergens = (list: string[] | null | undefined): AllergenId[] => ALLERGENS.filter((a) => list?.includes(a.off)).map((a) => a.id);

function value(n: Record<string, unknown> | null | undefined, key: string, max: number): number | null {
  const raw = n?.[`${key}_100g`];
  const v = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN;
  // Implausible community data counts as missing.
  return Number.isFinite(v) && v >= 0 && v <= max ? Math.round(v * 100) / 100 : null;
}

export function mapOffProduct(raw: unknown, barcode: string, now: Date): Product {
  const parsed = offResponseSchema.safeParse(raw);
  if (!parsed.success) throw new OffError('invalid');
  const p = parsed.data.product;
  if (!p || parsed.data.status === 0) throw new OffError('not-found');
  const n = p.nutriments;
  const nutrition: NutritionFacts = {
    energyKcal: value(n, 'energy-kcal', 950),
    fat: value(n, 'fat', 100),
    saturatedFat: value(n, 'saturated-fat', 100),
    carbs: value(n, 'carbohydrates', 100),
    sugars: value(n, 'sugars', 100),
    fiber: value(n, 'fiber', 100),
    protein: value(n, 'proteins', 100),
    salt: value(n, 'salt', 100),
  };
  const allergens = toAllergens(p.allergens_tags);
  const changed = p.last_modified_t ? new Date(p.last_modified_t * 1000) : null;
  const iso = now.toISOString();
  return productSchema.parse({
    id: `off_${barcode}`,
    barcode,
    name: clean(p.product_name_de, 200) || clean(p.product_name, 200) || `Produkt ${barcode}`,
    brand: clean(p.brands, 200),
    quantity: clean(p.quantity, 80),
    ingredients: clean(p.ingredients_text_de, 5000) || clean(p.ingredients_text, 5000),
    // An empty list at OFF means "nobody entered it", not "free of allergens".
    allergens: allergens.length ? allergens : null,
    traces: toAllergens(p.traces_tags),
    nutrition,
    source: 'off',
    fetchedAt: iso,
    sourceUpdatedAt: changed && !Number.isNaN(changed.getTime()) ? changed.toISOString() : null,
    favorite: false,
    note: '',
    updatedAt: iso,
    schemaVersion: 1,
  });
}

async function getJson(url: string): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    let res: Response;
    try {
      res = await fetch(url, { signal: ctrl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    } catch {
      throw new OffError('offline');
    }
    if (res.status === 404) throw new OffError('not-found');
    if (res.status === 429) throw new OffError('rate-limit');
    if (!res.ok) throw new OffError('server');
    try {
      return await res.json();
    } catch {
      throw new OffError('invalid');
    }
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchProduct(barcode: string, now = new Date()): Promise<Product> {
  const code = barcodeSchema.parse(barcode);
  if (!productLimit.take(now.getTime())) throw new OffError('rate-limit');
  return mapOffProduct(await getJson(`${PRODUCT_URL}${code}?fields=${FIELDS}`), code, now);
}

export interface OffHit {
  barcode: string;
  name: string;
  brand: string;
  quantity: string;
}
const hitSchema = z.object({
  code: z.union([z.string(), z.number()]).transform(String),
  product_name: text,
  brands: z.union([z.string(), z.array(z.string())]).nullish().catch(null),
  quantity: text,
});

export function mapOffHits(raw: unknown): OffHit[] {
  const r = z.object({ hits: z.array(z.unknown()) }).safeParse(raw);
  if (!r.success) throw new OffError('invalid');
  const out: OffHit[] = [];
  for (const h of r.data.hits) {
    const p = hitSchema.safeParse(h);
    if (!p.success || !barcodeSchema.safeParse(p.data.code).success) continue;
    const name = clean(p.data.product_name, 200);
    if (!name || out.some((o) => o.barcode === p.data.code)) continue;
    const brands = Array.isArray(p.data.brands) ? p.data.brands.map((b) => b.replace(/^\w{2}:/, '')).join(', ') : p.data.brands;
    out.push({ barcode: p.data.code, name, brand: clean(brands, 200), quantity: clean(p.data.quantity, 80) });
  }
  return out;
}

export async function searchProducts(query: string, now = new Date()): Promise<OffHit[]> {
  if (!searchLimit.take(now.getTime())) throw new OffError('rate-limit');
  const q = new URLSearchParams({ q: query.trim().slice(0, 80), langs: 'de', page_size: '20', fields: 'code,product_name,brands,quantity' });
  return mapOffHits(await getJson(`${SEARCH_URL}?${q}`));
}
