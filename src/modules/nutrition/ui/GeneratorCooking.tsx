import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useFoodPrefs } from '@/db/nutritionHooks';
import { useRecipes } from '@/db/recipeHooks';
import { clearCooking, loadCooking, saveCooking, saveRecipe } from '@/db/nutritionRepository';
import { beep, formatClock, unlockAudio, useNow, useWakeLock } from '@/modules/training/ui/common';
import { OCCASIONS, type CookingState, type FoodPrefs, type Occasion, type Recipe } from '@/validation/nutrition';
import { Button, ButtonLink } from '@/ui/Button';
import { Card, CardHeader, EmptyState } from '@/ui/Card';
import { Segmented, Stepper, Switch, TextField } from '@/ui/Form';
import { Icon } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { generateRecipe, type Generated } from '../generator';
import { formatAmount, scaleAmount, totalMin } from '../logic';
import { fmtMin, Loading, RecipeAllergens, Select, servingsText } from './common';

/* ───────────── Rule-based generator ───────────── */

const TIME = [
  { id: '15', label: '15 min' },
  { id: '20', label: '20 min' },
  { id: '30', label: '30 min' },
  { id: '45', label: '45 min' },
] as const;

export function RecipeGeneratorPage() {
  const prefs = useFoodPrefs();
  if (prefs === undefined) return <Loading />;
  return <Generator prefs={prefs} />;
}

function Generator({ prefs }: { prefs: FoodPrefs | null }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [occasion, setOccasion] = useState<Occasion>('dinner');
  const [time, setTime] = useState<(typeof TIME)[number]['id']>('30');
  const [servings, setServings] = useState(2);
  const [noCooking, setNoCooking] = useState(false);
  const [include, setInclude] = useState('');
  const [result, setResult] = useState<Generated | 'none' | null>(null);
  const run = () => {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;
    setResult(generateRecipe({ occasion, servings, maxMin: Number(time), noCooking, prefs, include }, seed, new Date()) ?? 'none');
  };
  const save = async (r: Recipe) => {
    try {
      const id = await saveRecipe(r, null, new Date(), 'generated');
      toast('Rezept gespeichert.', 'success');
      navigate(`/ernaehrung/rezepte/${id}`);
    } catch {
      toast('Speichern fehlgeschlagen.', 'error');
    }
  };
  return (
    <div>
      <PageHeader eyebrow="Ernährung" title="Rezeptgenerator">
        Kombiniert nach festen Regeln eine sättigende Beilage, eine Eiweißquelle und Gemüse. Das ist keine KI und funktioniert offline.
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="flex min-w-0 flex-col gap-5">
          <Select label="Anlass" value={occasion} options={OCCASIONS.filter((o) => o.id !== 'breakfast' && o.id !== 'prep')} onChange={setOccasion} />
          <div>
            <p className="mb-2 text-sm font-medium text-text/90">Höchstens</p>
            <Segmented label="Höchstens" options={TIME} value={time} onChange={setTime} />
          </div>
          <Stepper label="Portionen" value={servings} min={1} max={8} onChange={setServings} />
          <Switch label="Ohne Herd und Ofen" description="Höchstens kochendes Wasser" checked={noCooking} onChange={setNoCooking} />
          <TextField label="Das soll rein (optional)" value={include} onChange={setInclude} maxLength={200} placeholder="z. B. Reis, Brokkoli" />
          <Button icon="sparkle" onClick={run}>
            {result ? 'Neuer Vorschlag' : 'Rezept vorschlagen'}
          </Button>
          <p className="text-xs text-faint">{prefs ? 'Deine Vorlieben und Unverträglichkeiten werden berücksichtigt.' : 'Unter „Vorlieben“ kannst du Unverträglichkeiten hinterlegen.'}</p>
        </Card>
        <div className="min-w-0" aria-live="polite">
          {result === null && (
            <EmptyState icon="food" title="Noch kein Vorschlag">
              Stell links ein, was du brauchst. Gespeichert wird erst, wenn du es willst.
            </EmptyState>
          )}
          {result === 'none' && (
            <EmptyState icon="info" title="Dafür gibt es keine passende Kombination">
              Gib etwas mehr Zeit oder lockere die Vorlieben. Im Kochbuch findest du weitere Rezepte.
            </EmptyState>
          )}
          {result && result !== 'none' && (
            <Card>
              <CardHeader icon="food" title={result.recipe.title} meta={`${fmtMin(totalMin(result.recipe))} · ${servingsText(result.recipe.servings)}`} />
              <p className="text-sm text-muted">{result.recipe.description}</p>
              {result.unused.length > 0 && <p className="mt-2 text-sm text-warning">Nicht verwendet: {result.unused.join(', ')}</p>}
              <ul className="mt-4 flex flex-col gap-1 text-sm">
                {result.recipe.ingredients.map((i) => (
                  <li key={i.id}>
                    <span className="font-semibold">{formatAmount(i.amount, i.unit)}</span> {i.name}
                  </li>
                ))}
              </ul>
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm">
                {result.recipe.steps.map((s) => (
                  <li key={s.id}>{s.text}</li>
                ))}
              </ol>
              <div className="mt-4">
                <RecipeAllergens recipe={result.recipe} />
              </div>
              <Button icon="check" className="mt-4" onClick={() => void save(result.recipe)}>
                Ins Kochbuch speichern
              </Button>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

/* ───────────── Cooking mode ───────────── */

export function CookingPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const recipes = useRecipes();
  const [saved, setSaved] = useState<CookingState | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void loadCooking(id).then((s) => alive && setSaved(s));
    return () => {
      alive = false;
    };
  }, [id]);
  if (!recipes || saved === undefined) return <Loading />;
  const recipe = recipes.find((r) => r.id === id);
  if (!recipe) {
    return (
      <div>
        <PageHeader eyebrow="Kochmodus" title="Rezept nicht gefunden" />
        <ButtonLink to="/ernaehrung/rezepte">Zum Kochbuch</ButtonLink>
      </div>
    );
  }
  const wanted = Number(params.get('portionen'));
  const servings = Number.isInteger(wanted) && wanted >= 1 && wanted <= 12 ? wanted : recipe.servings;
  const initial: CookingState = saved ? { ...saved, step: Math.min(saved.step, recipe.steps.length - 1) } : { recipeId: recipe.id, servings, step: 0, timers: {}, schemaVersion: 1 };
  return <Cooking key={recipe.id} recipe={recipe} initial={initial} resumed={saved !== null && (saved.step > 0 || Object.keys(saved.timers).length > 0)} />;
}

function Cooking({ recipe, initial, resumed }: { recipe: Recipe; initial: CookingState; resumed: boolean }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [state, setState] = useState(initial);
  const wake = useWakeLock(true);
  const running = Object.keys(state.timers).length > 0;
  const now = useNow(running, 500);
  const rang = useRef(new Set<string>());
  const step = recipe.steps[state.step]!;
  const last = state.step === recipe.steps.length - 1;
  const factor = state.servings / recipe.servings;

  const update = (next: CookingState) => {
    setState(next);
    void saveCooking(next).catch(() => toast('Der Kochstand konnte nicht gespeichert werden.', 'error'));
  };

  useEffect(() => {
    for (const [sid, end] of Object.entries(state.timers)) {
      const key = `${sid}:${end}`;
      if (end <= now && !rang.current.has(key)) {
        rang.current.add(key);
        beep(3);
      }
    }
  }, [now, state.timers]);

  const startTimer = (sid: string, min: number) => {
    unlockAudio();
    update({ ...state, timers: { ...state.timers, [sid]: Date.now() + Math.round(min * 60_000) } });
  };
  const stopTimer = (sid: string) => {
    update({ ...state, timers: Object.fromEntries(Object.entries(state.timers).filter(([k]) => k !== sid)) });
  };
  const finish = async () => {
    await clearCooking();
    toast('Fertig – guten Appetit!', 'success');
    navigate(`/ernaehrung/rezepte/${recipe.id}`, { replace: true });
  };

  const here = recipe.ingredients.filter((i) => step.ingredientIds.includes(i.id));
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader eyebrow="Kochmodus" title={recipe.title}>
        {servingsText(state.servings)}
        {resumed ? ' · dort weiter, wo du aufgehört hast' : ''}
      </PageHeader>
      {running && (
        <ul className="mb-4 flex flex-col gap-2" aria-label="Laufende Timer">
          {Object.entries(state.timers).map(([sid, end]) => {
            const n = recipe.steps.findIndex((s) => s.id === sid) + 1;
            const left = end - now;
            return (
              <li key={sid} className={`flex items-center gap-3 rounded-2xl border px-4 py-2 ${left <= 0 ? 'border-success/50 bg-success/12' : 'border-accent/40 bg-accent/10'}`}>
                <Icon name="timer" size={20} />
                <span className="min-w-0 flex-1 text-sm">Schritt {n}</span>
                <span className="px-display text-2xl tabular-nums" role="timer">
                  {left <= 0 ? 'fertig' : formatClock(left)}
                </span>
                <Button variant="ghost" onClick={() => stopTimer(sid)}>
                  {left <= 0 ? 'OK' : 'Stopp'}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      <Card>
        <p className="px-eyebrow" aria-live="polite">
          Schritt {state.step + 1} von {recipe.steps.length}
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
          <div className="h-full bg-accent transition-all" style={{ width: `${((state.step + 1) / recipe.steps.length) * 100}%` }} />
        </div>
        <p className="mt-5 text-xl leading-relaxed sm:text-2xl">{step.text}</p>
        {here.length > 0 && (
          <div className="mt-5">
            <h2 className="px-eyebrow mb-2">Zutaten für diesen Schritt</h2>
            <ul className="flex flex-col gap-1.5">
              {here.map((i) => (
                <li key={i.id} className="rounded-xl bg-bg/40 px-3 py-2">
                  <span className="font-semibold">{formatAmount(scaleAmount(i.amount, factor, i.unit), i.unit)}</span> {i.name}
                </li>
              ))}
            </ul>
          </div>
        )}
        {step.timerMin !== null && state.timers[step.id] === undefined && (
          <Button variant="secondary" icon="timer" className="mt-5" block onClick={() => startTimer(step.id, step.timerMin!)}>
            Timer starten: {fmtMin(step.timerMin)}
          </Button>
        )}
      </Card>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="secondary" icon="chevronLeft" className="min-h-16" disabled={state.step === 0} onClick={() => update({ ...state, step: state.step - 1 })}>
          Zurück
        </Button>
        {last ? (
          <Button icon="check" className="min-h-16" onClick={() => void finish()}>
            Fertig
          </Button>
        ) : (
          <Button iconRight="chevronRight" className="min-h-16" onClick={() => update({ ...state, step: state.step + 1 })}>
            Weiter
          </Button>
        )}
      </div>
      <p className="mt-4 text-xs text-faint">
        {wake === 'active' ? 'Der Bildschirm bleibt beim Kochen an. ' : 'Der Bildschirm kann sich ausschalten. '}
        Der Timer läuft im Hintergrund weiter, der Ton kommt aber nur bei geöffneter App. Nutze bei kritischen Zeiten zusätzlich den Wecker des Handys.
      </p>
      <Button variant="ghost" className="mt-2" onClick={() => void clearCooking().then(() => navigate(`/ernaehrung/rezepte/${recipe.id}`, { replace: true }))}>
        Kochen abbrechen
      </Button>
    </div>
  );
}
