import { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { dayKey } from '@/core/dates';
import { useFoodPrefs, useRecipeFavorites } from '@/db/nutritionHooks';
import { useRecipes } from '@/db/recipeHooks';
import { addToShopping, deleteRecipe, saveMeal, toggleRecipeFavorite } from '@/db/nutritionRepository';
import { allergenLabel, MEAL_SLOTS, OCCASIONS, RECIPE_DIETS, TOOLS, type MealSlot, type Occasion, type Recipe, type Tool } from '@/validation/nutrition';
import { Button, ButtonLink } from '@/ui/Button';
import { Badge, Card, CardHeader, EmptyState } from '@/ui/Card';
import { Dialog } from '@/ui/Dialog';
import { ChipGroup, Segmented, Stepper, TextField } from '@/ui/Form';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { emptyFilter, filterRecipes, formatAmount, needsOf, recipeConflicts, scaleAmount, totalMin, type RecipeFilter } from '../logic';
import { fmtMin, Loading, RecipeAllergens, RecipeRow, Select, servingsText } from './common';

const ANY = [{ id: '', label: 'Alle' }] as const;
const TIMES = [
  { id: '', label: 'Egal' },
  { id: '10', label: 'bis 10 min' },
  { id: '20', label: 'bis 20 min' },
  { id: '30', label: 'bis 30 min' },
  { id: '45', label: 'bis 45 min' },
] as const;
const TOGGLES = [
  { id: 'fitting', label: 'Passt zu mir' },
  { id: 'favorites', label: 'Favoriten' },
  { id: 'own', label: 'Eigene' },
] as const;

export function RecipesPage() {
  const recipes = useRecipes();
  const favorites = useRecipeFavorites();
  const prefs = useFoodPrefs();
  const [filter, setFilter] = useState<RecipeFilter>(emptyFilter);
  const results = useMemo(() => (recipes && favorites && prefs !== undefined ? filterRecipes(recipes, filter, favorites, prefs) : []), [recipes, favorites, prefs, filter]);
  if (!recipes || !favorites || prefs === undefined) return <Loading />;
  const on = [...(filter.onlyFitting ? (['fitting'] as const) : []), ...(filter.onlyFavorites ? (['favorites'] as const) : []), ...(filter.onlyOwn ? (['own'] as const) : [])];
  return (
    <div>
      <PageHeader eyebrow="Ernährung" title="Kochbuch">
        {recipes.length} Rezepte – alle offline verfügbar.
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        <ButtonLink to="/ernaehrung/rezepte/neu" variant="primary" icon="plus">
          Eigenes Rezept
        </ButtonLink>
        <ButtonLink to="/ernaehrung/generator" icon="sparkle">
          Generator
        </ButtonLink>
      </div>
      <Card className="mb-4 flex flex-col gap-4">
        <TextField label="Suche" value={filter.query} onChange={(query) => setFilter({ ...filter, query })} placeholder="Name oder Zutat" maxLength={80} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Select<Occasion | ''> label="Anlass" value={filter.occasion ?? ''} options={[...ANY, ...OCCASIONS]} onChange={(v) => setFilter({ ...filter, occasion: v || null })} />
          <Select label="Dauer" value={String(filter.maxMin ?? '') as (typeof TIMES)[number]['id']} options={TIMES} onChange={(v) => setFilter({ ...filter, maxMin: v ? Number(v) : null })} />
          <Select<Tool | ''> label="Zubereitung" value={filter.tool ?? ''} options={[...ANY, ...TOOLS]} onChange={(v) => setFilter({ ...filter, tool: v || null })} />
        </div>
        <ChipGroup
          label="Nur anzeigen"
          options={TOGGLES}
          selected={on}
          onToggle={(id) => setFilter({ ...filter, ...(id === 'fitting' ? { onlyFitting: !filter.onlyFitting } : id === 'favorites' ? { onlyFavorites: !filter.onlyFavorites } : { onlyOwn: !filter.onlyOwn }) })}
        />
      </Card>
      <p className="mb-2 text-sm text-muted" aria-live="polite">
        {results.length} Treffer
      </p>
      {results.length === 0 ? (
        <EmptyState icon="search" title="Kein Rezept gefunden">
          Lockere die Filter oder lege ein eigenes Rezept an.
          <div className="mt-3">
            <Button variant="secondary" onClick={() => setFilter(emptyFilter())}>
              Filter zurücksetzen
            </Button>
          </div>
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
          {results.map((r) => (
            <li key={r.id} className="min-w-0">
              <RecipeRow recipe={r} favorite={favorites.has(r.id)} prefs={prefs} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ───────────── Detail ───────────── */

export function RecipePage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const recipes = useRecipes();
  if (!recipes) return <Loading />;
  const recipe = recipes.find((r) => r.id === id);
  if (!recipe) {
    return (
      <div>
        <PageHeader eyebrow="Kochbuch" title="Rezept nicht gefunden">
          Das Rezept wurde gelöscht oder die Adresse stimmt nicht.
        </PageHeader>
        <ButtonLink to="/ernaehrung/rezepte">Zum Kochbuch</ButtonLink>
      </div>
    );
  }
  const wanted = Number(params.get('portionen'));
  return <RecipeView key={recipe.id} recipe={recipe} initialServings={Number.isInteger(wanted) && wanted >= 1 && wanted <= 12 ? wanted : recipe.servings} />;
}

function RecipeView({ recipe, initialServings }: { recipe: Recipe; initialServings: number }) {
  const favorites = useRecipeFavorites();
  const prefs = useFoodPrefs();
  const toast = useToast();
  const navigate = useNavigate();
  const [servings, setServings] = useState(initialServings);
  const [dialog, setDialog] = useState<'plan' | 'shop' | 'delete' | null>(null);
  if (!favorites || prefs === undefined) return <Loading />;
  const fav = favorites.has(recipe.id);
  const factor = servings / recipe.servings;
  const conflicts = recipeConflicts(recipe, prefs, allergenLabel);
  return (
    <div>
      <PageHeader eyebrow={recipe.origin === 'builtin' ? 'Kochbuch' : recipe.origin === 'own' ? 'Eigenes Rezept' : 'Aus dem Generator'} title={recipe.title}>
        {recipe.description}
      </PageHeader>
      {conflicts.length > 0 && (
        <p className="mb-4 rounded-xl bg-warning/10 p-3 text-sm" role="note">
          Achtung: {conflicts.map((c) => c.text).join(', ')}.
        </p>
      )}
      <div className="mb-4 flex flex-wrap gap-2">
        <ButtonLink to={`/ernaehrung/rezepte/${recipe.id}/kochen?portionen=${servings}`} variant="primary" icon="play">
          Kochen
        </ButtonLink>
        <Button variant="secondary" icon="calendar" onClick={() => setDialog('plan')}>
          Einplanen
        </Button>
        <Button variant="secondary" icon="list" onClick={() => setDialog('shop')}>
          Auf die Einkaufsliste
        </Button>
        <Button variant="ghost" icon="heart" aria-pressed={fav} onClick={() => void toggleRecipeFavorite(recipe.id).then((on) => toast(on ? 'Als Favorit gespeichert.' : 'Favorit entfernt.', 'success'))}>
          {fav ? 'Favorit entfernen' : 'Als Favorit'}
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="min-w-0">
          <CardHeader icon="list" title="Zutaten" />
          <Stepper label="Portionen" value={servings} min={1} max={12} onChange={setServings} />
          <ul className="mt-4 flex flex-col gap-2 text-sm">
            {recipe.ingredients.map((i) => (
              <li key={i.id} className="rounded-xl bg-bg/40 px-3 py-2">
                <span className="font-semibold">{formatAmount(scaleAmount(i.amount, factor, i.unit), i.unit)}</span> {i.name}
                {i.alternative && <span className="block text-xs text-faint">Alternative: {i.alternative}</span>}
              </li>
            ))}
          </ul>
          {factor !== 1 && <p className="mt-3 text-xs text-faint">Mengen sind gerundet. Garzeiten können sich bei anderen Portionen ändern.</p>}
        </Card>
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader icon="food" title="Zubereitung" />
          <ol className="flex flex-col gap-3">
            {recipe.steps.map((s, n) => (
              <li key={s.id} className="flex gap-3 text-sm">
                <span className="px-display flex size-8 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent-2">{n + 1}</span>
                <span className="min-w-0 flex-1 pt-1">
                  {s.text}
                  {s.timerMin !== null && <span className="mt-1 block text-xs text-faint">Timer: {fmtMin(s.timerMin)}</span>}
                </span>
              </li>
            ))}
          </ol>
        </Card>
        <Card className="min-w-0">
          <CardHeader icon="info" title="Auf einen Blick" />
          <dl className="grid grid-cols-2 gap-2 text-sm">
            {(
              [
                ['Vorbereiten', fmtMin(recipe.prepMin)],
                ['Kochen / Ruhen', fmtMin(recipe.cookMin)],
                ['Gesamt', fmtMin(totalMin(recipe))],
                ['Ernährungsweise', RECIPE_DIETS.find((d) => d.id === recipe.diet)?.label ?? '–'],
                ['Im Kühlschrank', recipe.keepsDays === null ? 'nicht angegeben' : recipe.keepsDays === 0 ? 'frisch essen' : `bis ${recipe.keepsDays} ${recipe.keepsDays === 1 ? 'Tag' : 'Tage'}`],
                ['Einfrieren', recipe.freezable ? 'möglich' : 'nicht empfohlen'],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="min-w-0 rounded-xl bg-bg/40 p-3">
                <dt className="text-[0.7rem] text-faint">{k}</dt>
                <dd className="mt-1 font-semibold break-words">{v}</dd>
              </div>
            ))}
          </dl>
          {recipe.occasions.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {recipe.occasions.map((o) => (
                <li key={o}>
                  <Badge tone="muted">{OCCASIONS.find((x) => x.id === o)?.label}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="min-w-0">
          <CardHeader icon="shield" title="Mögliche Allergene" />
          <RecipeAllergens recipe={recipe} />
        </Card>
        <Card className="min-w-0">
          <CardHeader icon="edit" title="Verwalten" />
          <div className="flex flex-col gap-2">
            <ButtonLink to={`/ernaehrung/rezepte/${recipe.id}/bearbeiten`} icon={recipe.origin === 'builtin' ? 'copy' : 'edit'}>
              {recipe.origin === 'builtin' ? 'Als eigene Kopie anpassen' : 'Bearbeiten'}
            </ButtonLink>
            {recipe.origin !== 'builtin' && (
              <Button variant="ghost" icon="trash" onClick={() => setDialog('delete')}>
                Rezept löschen
              </Button>
            )}
          </div>
        </Card>
      </div>
      {dialog === 'plan' && <PlanRecipeDialog recipe={recipe} servings={servings} onClose={() => setDialog(null)} />}
      {dialog === 'shop' && <ShopDialog recipe={recipe} servings={servings} onClose={() => setDialog(null)} />}
      <Dialog
        open={dialog === 'delete'}
        onClose={() => setDialog(null)}
        title="Rezept löschen?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialog(null)}>
              Abbrechen
            </Button>
            <Button
              variant="danger"
              icon="trash"
              onClick={() =>
                void deleteRecipe(recipe.id).then(() => {
                  toast('Rezept gelöscht.', 'info');
                  navigate('/ernaehrung/rezepte');
                })
              }
            >
              Löschen
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">„{recipe.title}“ wird gelöscht. Bereits geplante Mahlzeiten behalten ihren Namen, aber ohne Link zum Rezept.</p>
      </Dialog>
    </div>
  );
}

function PlanRecipeDialog({ recipe, servings, onClose }: { recipe: Recipe; servings: number; onClose: () => void }) {
  const toast = useToast();
  const [date, setDate] = useState(() => dayKey(new Date()));
  const [slot, setSlot] = useState<MealSlot>(() => (recipe.occasions.includes('breakfast') ? 'breakfast' : recipe.occasions.includes('dinner') ? 'dinner' : recipe.occasions.includes('lunch') ? 'lunch' : 'snack'));
  const save = async () => {
    try {
      await saveMeal({ date, slot, title: recipe.title, recipeId: recipe.id, servings, note: '' }, null);
      toast('Mahlzeit eingeplant.', 'success');
      onClose();
    } catch {
      toast('Speichern fehlgeschlagen.', 'error');
    }
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title="Einplanen"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Abbrechen
          </Button>
          <Button icon="check" onClick={() => void save()}>
            Einplanen
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted">
          {recipe.title}, {servingsText(servings)}
        </p>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Tag
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-3 text-text" />
        </label>
        <Segmented label="Mahlzeit" options={MEAL_SLOTS} value={slot} onChange={setSlot} />
      </div>
    </Dialog>
  );
}

function ShopDialog({ recipe, servings, onClose }: { recipe: Recipe; servings: number; onClose: () => void }) {
  const toast = useToast();
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set(recipe.ingredients.map((i) => i.id)));
  const f = servings / recipe.servings;
  const toggle = (id: string) => {
    const next = new Set(selected);
    if (!next.delete(id)) next.add(id);
    setSelected(next);
  };
  const save = async () => {
    try {
      const r = await addToShopping(needsOf(recipe, servings, selected));
      toast(`${r.added} neu auf der Liste${r.merged ? `, ${r.merged} ergänzt` : ''}.`, 'success');
      onClose();
    } catch {
      toast('Speichern fehlgeschlagen.', 'error');
    }
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title="Auf die Einkaufsliste"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Abbrechen
          </Button>
          <Button icon="plus" disabled={selected.size === 0} onClick={() => void save()}>
            {selected.size} übernehmen
          </Button>
        </>
      }
    >
      <p className="mb-3 text-sm text-muted">Für {servingsText(servings)}. Nimm raus, was du schon hast.</p>
      <ul className="flex flex-col gap-1">
        {recipe.ingredients.map((i) => (
          <li key={i.id}>
            <label className="flex min-h-11 items-center gap-3 rounded-xl bg-bg/40 px-3 text-sm">
              <input type="checkbox" checked={selected.has(i.id)} onChange={() => toggle(i.id)} className="size-5 accent-[var(--px-accent)]" />
              <span className="min-w-0 flex-1">
                {formatAmount(scaleAmount(i.amount, f, i.unit), i.unit)} {i.name}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
