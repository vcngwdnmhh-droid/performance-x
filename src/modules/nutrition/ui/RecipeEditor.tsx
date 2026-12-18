import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { createId } from '@/core/ids';
import { useRecipes } from '@/db/recipeHooks';
import { saveRecipe, type RecipeInput } from '@/db/nutritionRepository';
import { OCCASIONS, RECIPE_DIETS, TOOLS, UNITS, type RecipeIngredient, type RecipeStep, type Unit } from '@/validation/nutrition';
import { Button, ButtonLink, IconButton } from '@/ui/Button';
import { Card, CardHeader } from '@/ui/Card';
import { ChipGroup, NumberField, Segmented, Stepper, Switch, TextField, toggleIn } from '@/ui/Form';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { Loading, Select, TextArea } from './common';

const unitOptions = UNITS.map((u) => ({ id: u, label: u || 'ohne Einheit' }));
const newIngredient = (): RecipeIngredient => ({ id: createId('i'), name: '', amount: null, unit: 'g', alternative: '' });
const newStep = (): RecipeStep => ({ id: createId('s'), text: '', timerMin: null, ingredientIds: [] });
const blank = (): RecipeInput => ({ title: '', description: '', occasions: [], diet: 'vegetarian', tools: [], servings: 2, prepMin: null, cookMin: null, ingredients: [newIngredient()], steps: [newStep()], keepsDays: null, freezable: false });

export function RecipeEditorPage() {
  const { id } = useParams();
  const recipes = useRecipes();
  if (!recipes) return <Loading />;
  const source = id ? recipes.find((r) => r.id === id) : undefined;
  if (id && !source) {
    return (
      <div>
        <PageHeader eyebrow="Kochbuch" title="Rezept nicht gefunden" />
        <ButtonLink to="/ernaehrung/rezepte">Zum Kochbuch</ButtonLink>
      </div>
    );
  }
  // Built-in recipes are never changed: saving creates an own copy.
  const copy = source?.origin === 'builtin';
  return <Editor key={id ?? 'neu'} initial={source ? { ...source, title: copy ? `${source.title} (meine Version)`.slice(0, 100) : source.title } : blank()} editId={source && !copy ? source.id : null} copy={copy} />;
}

function Editor({ initial, editId, copy }: { initial: RecipeInput; editId: string | null; copy: boolean }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [d, setD] = useState<RecipeInput>(initial);
  const [tried, setTried] = useState(false);
  const patch = (p: Partial<RecipeInput>) => setD({ ...d, ...p });
  const patchIng = (id: string, p: Partial<RecipeIngredient>) => patch({ ingredients: d.ingredients.map((i) => (i.id === id ? { ...i, ...p } : i)) });
  const patchStep = (id: string, p: Partial<RecipeStep>) => patch({ steps: d.steps.map((s) => (s.id === id ? { ...s, ...p } : s)) });
  const moveStep = (index: number, dir: -1 | 1) => {
    const steps = [...d.steps];
    const other = steps[index + dir];
    const cur = steps[index];
    if (!other || !cur) return;
    steps[index] = other;
    steps[index + dir] = cur;
    patch({ steps });
  };

  // Empty rows are dropped when saving, half-filled ones are not silently lost.
  const ingredients = d.ingredients.filter((i) => i.name.trim() || i.amount !== null || i.alternative.trim());
  const steps = d.steps.filter((s) => s.text.trim() || s.timerMin !== null);
  const errors = [
    !d.title.trim() && 'Gib dem Rezept einen Namen.',
    ingredients.length === 0 && 'Trag mindestens eine Zutat ein.',
    ingredients.some((i) => !i.name.trim()) && 'Bei einer Zutat fehlt der Name.',
    steps.length === 0 && 'Beschreibe mindestens einen Schritt.',
    steps.some((s) => !s.text.trim()) && 'Bei einem Schritt fehlt der Text.',
  ].filter((e): e is string => Boolean(e));

  const save = async () => {
    setTried(true);
    if (errors.length) return;
    try {
      const known = new Set(ingredients.map((i) => i.id));
      const id = await saveRecipe({ ...d, ingredients, steps: steps.map((s) => ({ ...s, ingredientIds: s.ingredientIds.filter((x) => known.has(x)) })) }, editId);
      toast('Rezept gespeichert.', 'success');
      navigate(`/ernaehrung/rezepte/${id}`, { replace: true });
    } catch {
      toast('Speichern fehlgeschlagen. Bitte prüfe die Eingaben.', 'error');
    }
  };

  return (
    <div>
      <PageHeader eyebrow="Kochbuch" title={editId ? 'Rezept bearbeiten' : copy ? 'Eigene Version' : 'Neues Rezept'}>
        {copy ? 'Das Original bleibt erhalten, gespeichert wird eine eigene Kopie.' : 'Wird nur auf diesem Gerät gespeichert.'}
      </PageHeader>
      <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-4">
          <TextField label="Name des Rezepts" value={d.title} onChange={(title) => patch({ title })} maxLength={100} />
          <TextArea label="Beschreibung (optional)" value={d.description} onChange={(description) => patch({ description })} rows={2} maxLength={500} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Stepper label="Portionen" value={d.servings} min={1} max={12} onChange={(servings) => patch({ servings })} />
            <NumberField label="Vorbereiten" unit="min" value={d.prepMin} min={0} max={1440} onChange={(prepMin) => patch({ prepMin })} />
            <NumberField label="Kochen oder Ruhen" unit="min" value={d.cookMin} min={0} max={1440} onChange={(cookMin) => patch({ cookMin })} />
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-text/90">Das Rezept ist</p>
            <Segmented label="Das Rezept ist" options={RECIPE_DIETS} value={d.diet} onChange={(diet) => patch({ diet })} />
          </div>
          <ChipGroup label="Passt zu" options={OCCASIONS} selected={d.occasions} onToggle={(o) => patch({ occasions: toggleIn(d.occasions, o) })} />
          <ChipGroup label="Zubereitung" options={TOOLS} selected={d.tools} onToggle={(t) => patch({ tools: toggleIn(d.tools, t) })} />
          <NumberField label="Hält im Kühlschrank" unit="Tage" value={d.keepsDays} min={0} max={14} onChange={(keepsDays) => patch({ keepsDays })} hint="Leer lassen, wenn du es nicht weißt." />
          <Switch label="Lässt sich einfrieren" checked={d.freezable} onChange={(freezable) => patch({ freezable })} />
        </Card>

        <Card>
          <CardHeader icon="list" title="Zutaten" />
          <ul className="flex flex-col gap-3">
            {d.ingredients.map((i, n) => (
              <li key={i.id} className="rounded-xl border border-line bg-bg/40 p-3">
                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <TextField label={`Zutat ${n + 1}`} value={i.name} onChange={(name) => patchIng(i.id, { name })} maxLength={100} />
                  </div>
                  <IconButton icon="trash" label={`Zutat ${n + 1} entfernen`} disabled={d.ingredients.length === 1} onClick={() => patch({ ingredients: d.ingredients.filter((x) => x.id !== i.id) })} />
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <NumberField label="Menge" value={i.amount} min={0.25} max={10000} decimals={2} onChange={(amount) => patchIng(i.id, { amount })} placeholder="nach Geschmack" />
                  <Select<Unit> label="Einheit" value={i.unit} options={unitOptions} onChange={(unit) => patchIng(i.id, { unit })} />
                  <div className="col-span-2 sm:col-span-1">
                    <TextField label="Alternative (optional)" value={i.alternative} onChange={(alternative) => patchIng(i.id, { alternative })} maxLength={150} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Button variant="secondary" icon="plus" className="mt-3" disabled={d.ingredients.length >= 40} onClick={() => patch({ ingredients: [...d.ingredients, newIngredient()] })}>
            Zutat hinzufügen
          </Button>
        </Card>

        <Card>
          <CardHeader icon="food" title="Schritte" />
          <ol className="flex flex-col gap-3">
            {d.steps.map((s, n) => {
              const named = d.ingredients.filter((i) => i.name.trim());
              return (
                <li key={s.id} className="flex flex-col gap-3 rounded-xl border border-line bg-bg/40 p-3">
                  <div className="flex items-center justify-end gap-1">
                    <IconButton icon="chevronUp" label={`Schritt ${n + 1} nach oben`} disabled={n === 0} onClick={() => moveStep(n, -1)} />
                    <IconButton icon="chevronDown" label={`Schritt ${n + 1} nach unten`} disabled={n === d.steps.length - 1} onClick={() => moveStep(n, 1)} />
                    <IconButton icon="trash" label={`Schritt ${n + 1} entfernen`} disabled={d.steps.length === 1} onClick={() => patch({ steps: d.steps.filter((x) => x.id !== s.id) })} />
                  </div>
                  <TextArea label={`Schritt ${n + 1}`} value={s.text} onChange={(text) => patchStep(s.id, { text })} rows={3} maxLength={1000} />
                  <NumberField label="Timer (optional)" unit="min" value={s.timerMin} min={0.5} max={600} decimals={1} onChange={(timerMin) => patchStep(s.id, { timerMin })} />
                  {named.length > 0 && <ChipGroup label="Zutaten in diesem Schritt" options={named.map((i) => ({ id: i.id, label: i.name }))} selected={s.ingredientIds} onToggle={(x) => patchStep(s.id, { ingredientIds: toggleIn(s.ingredientIds, x) })} />}
                </li>
              );
            })}
          </ol>
          <Button variant="secondary" icon="plus" className="mt-3" disabled={d.steps.length >= 30} onClick={() => patch({ steps: [...d.steps, newStep()] })}>
            Schritt hinzufügen
          </Button>
        </Card>

        {tried && errors.length > 0 && (
          <ul className="list-disc rounded-xl bg-danger/10 py-3 pr-3 pl-8 text-sm text-danger" role="alert">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-2">
          <Button icon="check" onClick={() => void save()}>
            Rezept speichern
          </Button>
          <Button variant="ghost" onClick={() => navigate(-1)}>
            Abbrechen
          </Button>
        </div>
      </div>
    </div>
  );
}
