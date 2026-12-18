import { useId, type ReactNode } from 'react';
import { Link } from 'react-router';
import { allergenLabel, RECIPE_DIETS, type FoodPrefs, type Recipe } from '@/validation/nutrition';
import { Badge } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { recipeAllergens, recipeConflicts, totalMin } from '../logic';

export const Loading = () => <div className="h-40 animate-pulse rounded-3xl bg-surface/60" aria-busy="true" aria-label="Lädt" />;

export const fmtDay = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' });
export const fmtDayLong = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
export const fmtMin = (min: number | null) => (min === null ? 'Dauer nicht angegeben' : min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`);
export const servingsText = (n: number) => `${n} ${n === 1 ? 'Portion' : 'Portionen'}`;
const dietLabel = (r: Recipe) => RECIPE_DIETS.find((d) => d.id === r.diet)?.label ?? r.diet;

export function Select<T extends string>({ label, value, options, onChange, hideLabel = false }: { label: string; value: T; options: readonly { id: T; label: string }[]; onChange: (v: T) => void; hideLabel?: boolean }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'text-sm font-medium text-text/90'}>
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)} className="min-h-12 w-full rounded-2xl border border-line-strong bg-bg/60 px-3 text-text">
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function TextArea({ label, value, onChange, rows = 3, maxLength, hint }: { label: string; value: string; onChange: (v: string) => void; rows?: number; maxLength?: number; hint?: ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-text/90">
        {label}
      </label>
      <textarea id={id} value={value} rows={rows} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} className="w-full rounded-2xl border border-line-strong bg-bg/60 px-4 py-3 text-text outline-none focus:border-accent focus:ring-2 focus:ring-accent/30" />
      {hint && <p className="text-xs text-faint">{hint}</p>}
    </div>
  );
}

export function RecipeRow({ recipe, favorite, prefs, hint }: { recipe: Recipe; favorite: boolean; prefs: FoodPrefs | null; hint?: string }) {
  const conflicts = recipeConflicts(recipe, prefs, allergenLabel);
  return (
    <Link to={`/ernaehrung/rezepte/${recipe.id}`} className="px-card flex min-h-20 items-center gap-3 p-4 transition hover:border-accent/50">
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 font-semibold">
          <span className="min-w-0 break-words">{recipe.title}</span>
          {favorite && <Icon name="heart" size={16} className="shrink-0 text-accent-2" label="Favorit" />}
        </span>
        <span className="mt-0.5 block text-xs text-muted">
          {fmtMin(totalMin(recipe))} · {dietLabel(recipe)}
          {recipe.origin !== 'builtin' ? ` · ${recipe.origin === 'own' ? 'eigenes Rezept' : 'aus dem Generator'}` : ''}
        </span>
        {hint && <span className="mt-1 block text-xs text-accent-2">{hint}</span>}
        {conflicts.length > 0 && <span className="mt-1 block text-xs text-warning">{conflicts.map((c) => c.text).join(' · ')}</span>}
      </span>
      <Icon name="chevronRight" size={18} className="shrink-0 text-faint" />
    </Link>
  );
}

export function RecipeAllergens({ recipe }: { recipe: Pick<Recipe, 'ingredients'> }) {
  const list = recipeAllergens(recipe);
  return (
    <div>
      {list.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5">
          {list.map((a) => (
            <li key={a}>
              <Badge tone="warning">{allergenLabel(a)}</Badge>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">In den Zutatennamen wurde kein Allergen erkannt.</p>
      )}
      <p className="mt-2 text-xs text-faint">Automatischer Hinweis aus den Zutatennamen – er kann etwas übersehen. Bei einer Allergie zählt immer das Etikett.</p>
    </div>
  );
}

export function OffAttribution() {
  return (
    <p className="text-xs text-faint">
      Produktdaten: ©{' '}
      <a className="underline" href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer noopener">
        Open Food Facts
      </a>{' '}
      und Mitwirkende, Lizenz{' '}
      <a className="underline" href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer noopener">
        ODbL
      </a>
      . Die Einträge stammen von Freiwilligen und können fehlen oder falsch sein.
    </p>
  );
}
