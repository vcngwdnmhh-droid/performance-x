import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { dayKey, startOfWeek } from '@/core/dates';
import { useMeals, useShopping } from '@/db/nutritionHooks';
import { useRecipes } from '@/db/recipeHooks';
import { addToShopping, clearShopping, copyWeek, deleteMeal, deleteShoppingItem, saveMeal, savePrep, updateShoppingItem } from '@/db/nutritionRepository';
import { MEAL_SLOTS, UNITS, type MealPlan, type MealSlot, type Recipe, type ShoppingItem, type Unit } from '@/validation/nutrition';
import { Button, IconButton } from '@/ui/Button';
import { Badge, Card, CardHeader, EmptyState } from '@/ui/Card';
import { Dialog } from '@/ui/Dialog';
import { NumberField, Segmented, Stepper, TextField } from '@/ui/Form';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { addDays, formatAmount, planNeeds, tooLate } from '../logic';
import { fmtDay, fmtDayLong, Loading, Select, servingsText, TextArea } from './common';

const mondayOf = (k: string) => dayKey(startOfWeek(new Date(`${k}T12:00:00`)));
const VIEWS = [
  { id: 'week', label: 'Woche' },
  { id: 'month', label: 'Monat' },
] as const;

/* ───────────── Plan ───────────── */

export function MealPlanPage() {
  const [today] = useState(() => dayKey(new Date()));
  const [view, setView] = useState<'week' | 'month'>('week');
  const [anchor, setAnchor] = useState(today);
  return (
    <div>
      <PageHeader eyebrow="Ernährung" title="Mahlzeitenplan">
        Nur zum Vorausplanen. Es wird nicht gespeichert, was du gegessen hast, und leere Tage sind völlig in Ordnung.
      </PageHeader>
      <Card className="mb-4">
        <Segmented label="Ansicht" options={VIEWS} value={view} onChange={setView} />
      </Card>
      {view === 'week' ? (
        <WeekView monday={mondayOf(anchor)} today={today} onMonday={setAnchor} />
      ) : (
        <MonthView
          anchor={anchor}
          today={today}
          onAnchor={setAnchor}
          onDay={(d) => {
            setAnchor(d);
            setView('week');
          }}
        />
      )}
    </div>
  );
}

function RangeNav({ label, unit, onPrev, onNext, onToday }: { label: string; unit: string; onPrev: () => void; onNext: () => void; onToday: () => void }) {
  return (
    <div className="mb-4 flex items-center gap-1">
      <IconButton icon="chevronLeft" label={`${unit} zurück`} onClick={onPrev} />
      <h2 className="min-w-0 flex-1 text-center font-semibold" aria-live="polite">
        {label}
      </h2>
      <Button variant="ghost" className="!px-3" onClick={onToday}>
        Heute
      </Button>
      <IconButton icon="chevronRight" label={`${unit} vor`} onClick={onNext} />
    </div>
  );
}

function WeekView({ monday, today, onMonday }: { monday: string; today: string; onMonday: (k: string) => void }) {
  const sunday = addDays(monday, 6);
  const meals = useMeals(monday, sunday);
  const recipes = useRecipes();
  const toast = useToast();
  const [edit, setEdit] = useState<{ date: string; meal: MealPlan | null } | null>(null);
  const [prep, setPrep] = useState(false);
  const byId = useMemo(() => new Map((recipes ?? []).map((r) => [r.id, r])), [recipes]);
  if (!meals || !recipes) return <Loading />;
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));

  const toList = async () => {
    const { needs, withoutRecipe } = planNeeds(meals, byId);
    if (!needs.length) return toast('In dieser Woche ist kein Rezept geplant.', 'info');
    try {
      const r = await addToShopping(needs);
      toast(`${r.added} neu auf der Liste${r.merged ? `, ${r.merged} ergänzt` : ''}.${withoutRecipe.length ? ` Ohne Rezept nicht enthalten: ${withoutRecipe.length}.` : ''}`, 'success');
    } catch {
      toast('Speichern fehlgeschlagen.', 'error');
    }
  };
  const copyPrevious = async () => {
    try {
      const n = await copyWeek(addDays(monday, -7), monday);
      toast(n ? `${n} Mahlzeiten übernommen.` : 'In der Vorwoche gab es nichts zu übernehmen.', n ? 'success' : 'info');
    } catch {
      toast('Übernehmen fehlgeschlagen.', 'error');
    }
  };

  return (
    <>
      <RangeNav label={`${fmtDay(monday)} – ${fmtDay(sunday)}`} unit="Woche" onPrev={() => onMonday(addDays(monday, -7))} onNext={() => onMonday(addDays(monday, 7))} onToday={() => onMonday(today)} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Button icon="copy" variant="secondary" onClick={() => setPrep(true)}>
          Meal Prep
        </Button>
        <Button icon="list" variant="secondary" onClick={() => void toList()}>
          Woche auf die Einkaufsliste
        </Button>
        <Button icon="history" variant="ghost" onClick={() => void copyPrevious()}>
          Vorwoche übernehmen
        </Button>
      </div>
      <ol className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {days.map((d) => {
          const list = MEAL_SLOTS.flatMap((s) => meals.filter((m) => m.date === d && m.slot === s.id).map((m) => ({ s, m })));
          return (
            <li key={d} className={`px-card min-w-0 p-4 ${d === today ? 'ring-1 ring-accent/50' : ''}`}>
              <div className="flex items-center gap-2">
                <h3 className="min-w-0 flex-1 font-semibold">
                  {fmtDayLong(d)}
                  {d === today && <span className="ml-2 text-xs text-accent-2">heute</span>}
                </h3>
                <IconButton icon="plus" label={`Mahlzeit am ${fmtDayLong(d)} planen`} onClick={() => setEdit({ date: d, meal: null })} />
              </div>
              {list.length === 0 ? (
                <p className="text-sm text-faint">Nichts geplant</p>
              ) : (
                <ul className="mt-2 flex flex-col gap-1.5">
                  {list.map(({ s, m }) => {
                    const r = m.recipeId ? byId.get(m.recipeId) : undefined;
                    return (
                      <li key={m.id} className="flex items-center gap-1 rounded-xl bg-bg/40 py-1 pr-1 pl-3 text-sm">
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs text-muted">
                            {s.label} · {servingsText(m.servings)}
                          </span>
                          {r ? (
                            <Link to={`/ernaehrung/rezepte/${r.id}?portionen=${m.servings}`} className="flex min-h-8 items-center font-medium break-words underline-offset-2 hover:underline">
                              {m.title}
                            </Link>
                          ) : (
                            <span className="block font-medium break-words">{m.title}</span>
                          )}
                          {m.cookOn && <Badge tone="muted">{m.cookOn === m.date ? 'heute vorkochen' : `vorgekocht am ${fmtDay(m.cookOn)}`}</Badge>}
                          {m.note && <span className="block text-xs text-faint">{m.note}</span>}
                        </span>
                        <IconButton icon="edit" label={`${m.title} bearbeiten`} onClick={() => setEdit({ date: d, meal: m })} />
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
      {edit && <MealDialog key={edit.meal?.id ?? edit.date} date={edit.date} meal={edit.meal} recipes={recipes} onClose={() => setEdit(null)} />}
      {prep && <PrepDialog monday={monday} today={today} recipes={recipes} onClose={() => setPrep(false)} />}
    </>
  );
}

const FREE = 'free';
const recipeOptions = (recipes: readonly Recipe[]) => [...recipes].sort((a, b) => a.title.localeCompare(b.title, 'de')).map((r) => ({ id: r.id, label: r.title }));

function MealDialog({ date: initialDate, meal, recipes, onClose }: { date: string; meal: MealPlan | null; recipes: Recipe[]; onClose: () => void }) {
  const toast = useToast();
  const [date, setDate] = useState(meal?.date ?? initialDate);
  const [slot, setSlot] = useState<MealSlot>(meal?.slot ?? 'lunch');
  const [recipeId, setRecipeId] = useState(meal?.recipeId ?? FREE);
  const [title, setTitle] = useState(meal && !meal.recipeId ? meal.title : '');
  const [servings, setServings] = useState(meal?.servings ?? 1);
  const [note, setNote] = useState(meal?.note ?? '');
  const recipe = recipes.find((r) => r.id === recipeId);
  const finalTitle = recipe ? recipe.title : title.trim();
  const save = async () => {
    try {
      await saveMeal({ date, slot, title: finalTitle, recipeId: recipe?.id ?? null, servings, note: note.trim() }, meal?.id ?? null);
      toast(meal ? 'Mahlzeit geändert.' : 'Mahlzeit eingeplant.', 'success');
      onClose();
    } catch {
      toast('Speichern fehlgeschlagen.', 'error');
    }
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title={meal ? 'Mahlzeit bearbeiten' : 'Mahlzeit planen'}
      footer={
        <>
          {meal && (
            <Button variant="ghost" icon="trash" onClick={() => void deleteMeal(meal.id).then(() => { toast('Mahlzeit entfernt.', 'info'); onClose(); })}>
              Entfernen
            </Button>
          )}
          <Button icon="check" disabled={!finalTitle} onClick={() => void save()}>
            Speichern
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Tag
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-3 text-text" />
        </label>
        <Select label="Mahlzeit" value={slot} options={MEAL_SLOTS} onChange={setSlot} />
        <Select label="Rezept" value={recipeId} options={[{ id: FREE, label: 'Ohne Rezept – selbst eintragen' }, ...recipeOptions(recipes)]} onChange={setRecipeId} />
        {!recipe && <TextField label="Was gibt es?" value={title} onChange={setTitle} maxLength={100} placeholder="z. B. Kantine oder Reste" />}
        <Stepper label="Portionen" value={servings} min={1} max={12} onChange={setServings} />
        <TextArea label="Notiz (optional)" value={note} onChange={setNote} rows={2} maxLength={300} />
      </div>
    </Dialog>
  );
}

function PrepDialog({ monday, today, recipes, onClose }: { monday: string; today: string; recipes: Recipe[]; onClose: () => void }) {
  const toast = useToast();
  const options = useMemo(() => recipes.filter((r) => r.occasions.includes('prep') || (r.origin !== 'builtin' && (r.keepsDays === null || r.keepsDays > 0))), [recipes]);
  const [recipeId, setRecipeId] = useState(options[0]?.id ?? '');
  const [cookOn, setCookOn] = useState(monday > today ? monday : today);
  const [slot, setSlot] = useState<MealSlot>('lunch');
  const [servings, setServings] = useState(1);
  const [picked, setPicked] = useState<string[]>([]);
  const recipe = options.find((r) => r.id === recipeId);
  const days = Array.from({ length: 7 }, (_, i) => addDays(cookOn, i));
  const dates = picked.filter((d) => days.includes(d)).sort();
  const late = recipe ? dates.filter((d) => tooLate(recipe, cookOn, d)) : [];
  const total = dates.length * servings;
  const save = async () => {
    if (!recipe) return;
    try {
      const n = await savePrep(recipe, cookOn, dates.map((date) => ({ date, slot })), servings);
      toast(`${n} ${n === 1 ? 'Mahlzeit' : 'Mahlzeiten'} aus einem Topf eingeplant.`, 'success');
      onClose();
    } catch {
      toast('Speichern fehlgeschlagen.', 'error');
    }
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title="Meal Prep planen"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Abbrechen
          </Button>
          <Button icon="check" disabled={!recipe || dates.length === 0 || total > 12} onClick={() => void save()}>
            Einplanen
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted">Einmal kochen, an mehreren Tagen essen.</p>
        <Select label="Rezept" value={recipeId} options={recipeOptions(options)} onChange={setRecipeId} />
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Kochen am
          <input type="date" value={cookOn} onChange={(e) => e.target.value && setCookOn(e.target.value)} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-3 text-text" />
        </label>
        <Select label="Essen als" value={slot} options={MEAL_SLOTS} onChange={setSlot} />
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Essen am</legend>
          <div className="grid grid-cols-2 gap-1">
            {days.map((d) => (
              <label key={d} className="flex min-h-11 items-center gap-3 rounded-xl bg-bg/40 px-3 text-sm">
                <input type="checkbox" checked={picked.includes(d)} onChange={() => setPicked(picked.includes(d) ? picked.filter((x) => x !== d) : [...picked, d])} className="size-5 accent-[var(--px-accent)]" />
                {fmtDay(d)}
              </label>
            ))}
          </div>
        </fieldset>
        <Stepper label="Portionen je Mahlzeit" value={servings} min={1} max={6} onChange={setServings} />
        {dates.length > 0 && <p className="text-sm">Insgesamt kochen: {servingsText(total)}</p>}
        {total > 12 && <p className="text-sm text-danger">Höchstens 12 Portionen auf einmal.</p>}
        {recipe && late.length > 0 && (
          <p className="rounded-xl bg-warning/10 p-3 text-sm" role="note">
            {recipe.title} hält gekühlt etwa {recipe.keepsDays} {recipe.keepsDays === 1 ? 'Tag' : 'Tage'}. {late.map(fmtDay).join(', ')}: {recipe.freezable ? 'diese Portionen gleich nach dem Abkühlen einfrieren.' : 'dafür besser frisch kochen.'}
          </p>
        )}
        {recipe && recipe.keepsDays === null && <p className="text-xs text-warning">Für dieses Rezept ist keine Haltbarkeit angegeben. Im Zweifel nach ein bis zwei Tagen aufbrauchen oder einfrieren.</p>}
        <p className="text-xs text-faint">Gekochtes innerhalb von zwei Stunden kühlen und vor dem Essen vollständig erhitzen.</p>
      </div>
    </Dialog>
  );
}

function MonthView({ anchor, today, onAnchor, onDay }: { anchor: string; today: string; onAnchor: (k: string) => void; onDay: (k: string) => void }) {
  const first = new Date(Number(anchor.slice(0, 4)), Number(anchor.slice(5, 7)) - 1, 1, 12);
  const start = dayKey(startOfWeek(first));
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const meals = useMeals(start, days[41]!);
  if (!meals) return <Loading />;
  const shift = (n: number) => onAnchor(dayKey(new Date(first.getFullYear(), first.getMonth() + n, 1, 12)));
  const inMonth = meals.filter((m) => m.date.slice(0, 7) === anchor.slice(0, 7)).length;
  return (
    <>
      <RangeNav label={first.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })} unit="Monat" onPrev={() => shift(-1)} onNext={() => shift(1)} onToday={() => onAnchor(today)} />
      <Card>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-faint" aria-hidden="true">
          {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <ol className="mt-1 grid grid-cols-7 gap-1">
          {days.map((d) => {
            const n = meals.filter((m) => m.date === d).length;
            return (
              <li key={d}>
                <button
                  type="button"
                  aria-label={`${fmtDayLong(d)}: ${n ? `${n} geplant` : 'nichts geplant'}`}
                  aria-current={d === today ? 'date' : undefined}
                  onClick={() => onDay(d)}
                  className={`flex min-h-12 w-full flex-col items-center justify-center rounded-xl text-sm transition ${d.slice(0, 7) === anchor.slice(0, 7) ? '' : 'opacity-40'} ${d === today ? 'bg-accent/14 ring-1 ring-accent/50' : 'bg-bg/40 hover:bg-surface-2'}`}
                >
                  <span className="tabular-nums">{Number(d.slice(8))}</span>
                  <span className="h-4 text-xs font-semibold text-accent-2">{n || ''}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-sm text-muted">{inMonth ? `${inMonth} Mahlzeiten in diesem Monat geplant.` : 'In diesem Monat ist noch nichts geplant.'} Tippe auf einen Tag, um seine Woche zu öffnen.</p>
      </Card>
    </>
  );
}

/* ───────────── Shopping list ───────────── */

const unitOptions = UNITS.map((u) => ({ id: u, label: u || 'ohne Einheit' }));

export function ShoppingPage() {
  const items = useShopping();
  const toast = useToast();
  const [name, setName] = useState('');
  const [edit, setEdit] = useState<ShoppingItem | null>(null);
  const [confirm, setConfirm] = useState(false);
  if (!items) return <Loading />;
  const open = items.filter((i) => !i.checked);
  const done = items.filter((i) => i.checked);
  const add = async () => {
    const n = name.trim();
    if (!n) return;
    try {
      const r = await addToShopping([{ name: n, amount: null, unit: '', from: '' }]);
      setName('');
      if (r.merged) toast(`${n} steht schon auf der Liste.`, 'info');
    } catch {
      toast('Speichern fehlgeschlagen.', 'error');
    }
  };
  const text = open.map((i) => `${i.amount !== null ? `${formatAmount(i.amount, i.unit)} ` : ''}${i.name}`).join('\n');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast('Liste kopiert.', 'success');
    } catch {
      toast('Kopieren ist hier nicht möglich.', 'error');
    }
  };
  const row = (i: ShoppingItem) => (
    <li key={i.id} className="flex items-center gap-1 rounded-xl bg-bg/40 pr-1">
      <label className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 px-3 py-2">
        <input type="checkbox" checked={i.checked} onChange={() => void updateShoppingItem(i, { checked: !i.checked })} className="size-5 shrink-0 accent-[var(--px-accent)]" />
        <span className={`min-w-0 flex-1 ${i.checked ? 'text-faint line-through' : ''}`}>
          <span className="break-words">
            {i.amount !== null && <span className="font-semibold">{formatAmount(i.amount, i.unit)} </span>}
            {i.name}
          </span>
          {i.from && <span className="block text-xs text-faint">für {i.from}</span>}
        </span>
      </label>
      <IconButton icon="edit" label={`${i.name} bearbeiten`} onClick={() => setEdit(i)} />
    </li>
  );
  return (
    <div>
      <PageHeader eyebrow="Ernährung" title="Einkaufsliste">
        Schreib selbst etwas auf oder übernimm Zutaten aus Rezepten und dem Wochenplan.
      </PageHeader>
      <Card className="mb-4">
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void add();
          }}
        >
          <div className="min-w-0 flex-1">
            <TextField label="Neuer Artikel" value={name} onChange={setName} maxLength={100} />
          </div>
          <Button type="submit" icon="plus" disabled={!name.trim()}>
            Dazu
          </Button>
        </form>
      </Card>
      {items.length === 0 ? (
        <EmptyState icon="list" title="Die Liste ist leer">
          In jedem Rezept gibt es den Knopf „Auf die Einkaufsliste“.
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="min-w-0">
            <CardHeader icon="list" title="Offen" meta={`${open.length} Artikel`} />
            {open.length === 0 ? <p className="text-sm text-muted">Alles erledigt.</p> : <ul className="flex flex-col gap-1.5">{open.map(row)}</ul>}
            {open.length > 0 && (
              <Button variant="ghost" icon="copy" className="mt-3" onClick={() => void copy()}>
                Als Text kopieren
              </Button>
            )}
          </Card>
          <Card className="min-w-0">
            <CardHeader icon="check" title="Im Korb" meta={`${done.length} Artikel`} />
            {done.length === 0 ? <p className="text-sm text-muted">Noch nichts abgehakt.</p> : <ul className="flex flex-col gap-1.5">{done.map(row)}</ul>}
            <div className="mt-3 flex flex-wrap gap-2">
              {done.length > 0 && (
                <Button variant="secondary" icon="check" onClick={() => void clearShopping(true).then(() => toast('Abgehakte Artikel entfernt.', 'info'))}>
                  Abgehakte entfernen
                </Button>
              )}
              <Button variant="ghost" icon="trash" onClick={() => setConfirm(true)}>
                Liste leeren
              </Button>
            </div>
          </Card>
        </div>
      )}
      {edit && <ItemDialog key={edit.id} item={edit} onClose={() => setEdit(null)} />}
      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Liste leeren?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Abbrechen
            </Button>
            <Button variant="danger" icon="trash" onClick={() => void clearShopping(false).then(() => { setConfirm(false); toast('Liste geleert.', 'info'); })}>
              Alles löschen
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">Alle {items.length} Artikel werden gelöscht, auch die offenen.</p>
      </Dialog>
    </div>
  );
}

function ItemDialog({ item, onClose }: { item: ShoppingItem; onClose: () => void }) {
  const toast = useToast();
  const [name, setName] = useState(item.name);
  const [amount, setAmount] = useState(item.amount);
  const [unit, setUnit] = useState<Unit>(item.unit);
  const save = async () => {
    try {
      await updateShoppingItem(item, { name, amount, unit });
      onClose();
    } catch {
      toast('Speichern fehlgeschlagen.', 'error');
    }
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title="Artikel bearbeiten"
      footer={
        <>
          <Button variant="ghost" icon="trash" onClick={() => void deleteShoppingItem(item.id).then(onClose)}>
            Löschen
          </Button>
          <Button icon="check" disabled={!name.trim()} onClick={() => void save()}>
            Speichern
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <TextField label="Artikel" value={name} onChange={setName} maxLength={100} />
        <div className="grid grid-cols-2 gap-2">
          <NumberField label="Menge" value={amount} min={0.25} max={100000} decimals={2} onChange={setAmount} />
          <Select<Unit> label="Einheit" value={unit} options={unitOptions} onChange={setUnit} />
        </div>
      </div>
    </Dialog>
  );
}
