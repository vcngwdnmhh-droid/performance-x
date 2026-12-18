import { emptyNutrition, type NutritionFacts } from '@/validation/nutrition';

/**
 * Turns recognised label text into a suggestion. OCR is error-prone: everything
 * is editable afterwards and nothing is stored without confirmation.
 */

const ROWS: readonly [keyof NutritionFacts, RegExp][] = [
  ['saturatedFat', /ges[äa]ttigte/i],
  ['sugars', /zucker/i],
  ['fat', /^\W*fett\b/i],
  ['carbs', /kohlen\s?hydrate/i],
  ['fiber', /ballaststoffe/i],
  ['protein', /eiwei|protein/i],
  ['salt', /^\W*salz\b/i],
];

const num = (s: string) => Number(s.replace(',', '.'));

/** First "12,3 g" in the line. Only the letter O before a digit/unit is read as 0; other misreads are left to the user. */
function grams(line: string): number | null {
  const m = line.replace(/\b[Oo](?=[.,]\d|\s*g\b)/g, '0').match(/(\d{1,3}(?:[.,]\d{1,2})?)\s*g\b/);
  if (!m) return null;
  const v = num(m[1]!);
  return v <= 100 ? v : null;
}

export function parseNutrition(text: string): NutritionFacts {
  const out = emptyNutrition();
  const start = text.search(/n[äa]hrwert/i);
  const lines = (start >= 0 ? text.slice(start) : text)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  for (const line of lines) {
    // Energy usually shares a line with kJ: take the kcal number, never convert.
    const kcal = line.match(/(\d{1,3}(?:[.,]\d)?)\s*kcal/i);
    if (kcal && out.energyKcal === null) {
      const v = num(kcal[1]!);
      if (v <= 950) out.energyKcal = v;
    }
    // A long line is running text (ingredients), not a table row.
    if (line.length > 90) continue;
    const row = ROWS.find(([, re]) => re.test(line));
    if (row && out[row[0]] === null) out[row[0]] = grams(line);
  }
  return out;
}

const END = /\n\s*\n|n[äa]hrwert|durchschnittliche|mindestens haltbar|aufbewahr|k[üu]hl und trocken|trocken lagern|hergestellt|nettof[üu]llmenge|zu verbrauchen/i;

export function parseIngredients(text: string): string {
  const m = text.match(/zutaten\s*[:;.]?\s*/i);
  if (!m || m.index === undefined) return '';
  const rest = text.slice(m.index + m[0].length);
  const end = rest.search(END);
  return (end > 0 ? rest.slice(0, end) : rest)
    .replace(/(\p{L})-\s*\n\s*(\p{Ll})/gu, '$1$2')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 5000);
}
