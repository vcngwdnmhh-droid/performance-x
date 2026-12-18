import { useState } from 'react';
import { Link } from 'react-router';
import { dayKey } from '@/core/dates';
import { useFoodPrefs, useMeals, useRecipeFavorites, useShopping } from '@/db/nutritionHooks';
import { useRecipes } from '@/db/recipeHooks';
import { saveFoodPrefs } from '@/db/nutritionRepository';
import { ALLERGENS, DIET_PREFS, MEAL_SLOTS, OCCASIONS, type AllergenId, type DietPref, type FoodPrefs, type Occasion } from '@/validation/nutrition';
import { Button, ButtonLink } from '@/ui/Button';
import { Card, CardHeader, EmptyState } from '@/ui/Card';
import { ChipGroup, Segmented, toggleIn } from '@/ui/Form';
import { Icon, type IconName } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { recipeConflicts } from '../logic';
import { Loading, RecipeRow, Select, servingsText, TextArea } from './common';

const LINKS: readonly { to: string; icon: IconName; title: string; text: string }[] = [
  { to: '/ernaehrung/rezepte', icon: 'food', title: 'Kochbuch', text: 'Suchen, filtern, Favoriten, eigene Rezepte' },
  { to: '/ernaehrung/plan', icon: 'calendar', title: 'Mahlzeitenplan', text: 'Woche, Monat und Meal Prep' },
  { to: '/ernaehrung/einkauf', icon: 'list', title: 'Einkaufsliste', text: 'Einfach abhaken, auch aus Rezepten' },
  { to: '/ernaehrung/scan', icon: 'search', title: 'Produkte & Scanner', text: 'Barcode, Suche und Etikett lesen' },
  { to: '/ernaehrung/generator', icon: 'sparkle', title: 'Rezeptgenerator', text: 'Regelbasiert, ohne KI, auch offline' },
  { to: '/ernaehrung/vorlieben', icon: 'sliders', title: 'Vorlieben', text: 'Ernährungsweise und Unverträglichkeiten' },
];

function defaultOccasion(now: Date): Occasion {
  const h = now.getHours();
  return h < 10 ? 'breakfast' : h < 14 ? 'lunch' : h < 17 ? 'snack' : 'dinner';
}

export function NutritionHome() {
  const [now] = useState(() => new Date());
  const today = dayKey(now);
  const meals = useMeals(today, today);
  const recipes = useRecipes();
  const favorites = useRecipeFavorites();
  const prefs = useFoodPrefs();
  const shopping = useShopping();
  const [occasion, setOccasion] = useState<Occasion>(() => defaultOccasion(now));
  if (!meals || !recipes || !favorites || prefs === undefined || !shopping) return <Loading />;
  const open = shopping.filter((i) => !i.checked).length;
  // Changes daily, favourites first – no tracking of what was eaten.
  const fitting = recipes.filter((r) => r.occasions.includes(occasion) && recipeConflicts(r, prefs).length === 0);
  const offset = fitting.length ? Math.floor(now.getTime() / 86_400_000) % fitting.length : 0;
  const ideas = [...fitting.slice(offset), ...fitting.slice(0, offset)].sort((a, b) => Number(favorites.has(b.id)) - Number(favorites.has(a.id))).slice(0, 3);

  return (
    <div>
      <PageHeader eyebrow="Ernährung" title="Nutrition Center">
        Ausreichend, abwechslungsreich und einfach essen – für Training, Arbeit und Erholung. Kein Kalorienzählen, kein Ernährungstagebuch.
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader icon="calendar" title="Heute geplant" action={<ButtonLink to="/ernaehrung/plan" variant="ghost" className="!min-h-11 !px-3 text-xs">Plan</ButtonLink>} />
          {meals.length === 0 ? (
            <EmptyState icon="food" title="Für heute ist nichts geplant">
              Planen ist freiwillig. Du kannst im Plan oder direkt bei einem Rezept eine Mahlzeit eintragen.
            </EmptyState>
          ) : (
            <ul className="flex flex-col gap-2">
              {MEAL_SLOTS.flatMap((s) => meals.filter((m) => m.slot === s.id).map((m) => ({ s, m }))).map(({ s, m }) => {
                const inner = (
                  <>
                    <span className="w-28 shrink-0 text-xs text-muted">{s.label}</span>
                    <span className="min-w-0 flex-1 font-medium break-words">{m.title}</span>
                    <span className="text-xs text-faint">{servingsText(m.servings)}</span>
                  </>
                );
                return (
                  <li key={m.id}>
                    {m.recipeId ? (
                      <Link to={`/ernaehrung/rezepte/${m.recipeId}?portionen=${m.servings}`} className="flex min-h-11 items-center gap-2 rounded-xl bg-bg/40 px-3 py-2 text-sm hover:bg-surface-2">
                        {inner}
                      </Link>
                    ) : (
                      <p className="flex min-h-11 items-center gap-2 rounded-xl bg-bg/40 px-3 py-2 text-sm">{inner}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-3 text-sm text-muted">{open ? `${open} offene Artikel auf der Einkaufsliste.` : 'Die Einkaufsliste ist leer.'}</p>
        </Card>
        <Card className="min-w-0">
          <CardHeader icon="sparkle" title="Ideen aus dem Kochbuch" />
          <Select label="Anlass" value={occasion} options={OCCASIONS} onChange={setOccasion} />
          <div className="mt-3 flex flex-col gap-2">
            {ideas.length === 0 ? (
              <p className="text-sm text-muted">Kein Rezept passt zu diesem Anlass und deinen Vorlieben.</p>
            ) : (
              ideas.map((r) => <RecipeRow key={r.id} recipe={r} favorite={favorites.has(r.id)} prefs={prefs} />)
            )}
          </div>
        </Card>
      </div>
      <h2 className="px-eyebrow mt-8 mb-3">Bereiche</h2>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {LINKS.map((l) => (
          <li key={l.to}>
            <Link to={l.to} className="px-card flex min-h-20 items-center gap-4 p-4 transition hover:border-accent/50">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent-2 ring-1 ring-accent/25">
                <Icon name={l.icon} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{l.title}</span>
                <span className="block text-xs text-muted">{l.text}</span>
              </span>
              <Icon name="chevronRight" size={18} className="text-faint" />
            </Link>
          </li>
        ))}
      </ul>
      <Card className="mt-4">
        <CardHeader icon="info" title="Gut zu wissen" />
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
          <li>Wachsen, arbeiten und trainieren braucht viel Energie: Iss dich satt und lass möglichst keine Mahlzeit aus.</li>
          <li>Bunt gemischt reicht: etwas Sättigendes wie Brot, Reis oder Kartoffeln, eine Eiweißquelle und Obst oder Gemüse.</li>
          <li>Trink über den Tag verteilt, bei Training und Hitze mehr.</li>
          <li>Bei Allergien, Beschwerden oder Sorgen rund ums Essen sprich mit deinen Eltern oder einer Ärztin bzw. einem Arzt.</li>
        </ul>
      </Card>
    </div>
  );
}

/* ───────────── Preferences ───────────── */

export function FoodPrefsPage() {
  const prefs = useFoodPrefs();
  if (prefs === undefined) return <Loading />;
  return <PrefsForm key={prefs?.updatedAt ?? 'neu'} prefs={prefs} />;
}

const allergenOptions = ALLERGENS.map((a) => ({ id: a.id, label: a.label }));

function PrefsForm({ prefs }: { prefs: FoodPrefs | null }) {
  const toast = useToast();
  const [diet, setDiet] = useState<DietPref>(prefs?.diet ?? 'all');
  const [avoid, setAvoid] = useState<AllergenId[]>(prefs?.avoid ?? []);
  const [dislikes, setDislikes] = useState(prefs?.dislikes.join(', ') ?? '');
  const save = async () => {
    const list = [...new Set(dislikes.split(/[,;\n]+/).map((d) => d.trim().slice(0, 40)).filter(Boolean))].slice(0, 40);
    try {
      await saveFoodPrefs({ diet, avoid, dislikes: list });
      toast('Vorlieben gespeichert.', 'success');
    } catch {
      toast('Speichern fehlgeschlagen.', 'error');
    }
  };
  return (
    <div>
      <PageHeader eyebrow="Ernährung" title="Vorlieben">
        Alles freiwillig und nur auf diesem Gerät gespeichert. Damit filtern Kochbuch und Generator, was für dich passt.
      </PageHeader>
      <Card className="flex flex-col gap-6">
        <div>
          <p className="mb-2 text-sm font-medium text-text/90">Ernährungsweise</p>
          <div className="grid">
            <Segmented label="Ernährungsweise" options={DIET_PREFS} value={diet} onChange={setDiet} />
          </div>
        </div>
        <ChipGroup label="Unverträglichkeiten und Allergien" options={allergenOptions} selected={avoid} onToggle={(a) => setAvoid(toggleIn(avoid, a))} />
        <TextArea label="Mag ich nicht" value={dislikes} onChange={setDislikes} rows={2} maxLength={1000} hint="Mit Komma trennen, zum Beispiel: Champignons, Brokkoli" />
        <p className="rounded-xl bg-warning/10 p-3 text-xs">Die Erkennung arbeitet nur mit den Namen der Zutaten und ersetzt nicht den Blick auf das Etikett. Verlass dich bei einer Allergie nie allein auf die App.</p>
        <div>
          <Button icon="check" onClick={() => void save()}>
            Speichern
          </Button>
        </div>
      </Card>
    </div>
  );
}
