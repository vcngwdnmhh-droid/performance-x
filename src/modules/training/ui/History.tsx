import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { dayKey, formatDateTime } from '@/core/dates';
import { createId } from '@/core/ids';
import { useCompletedSessions, useSession, useTemplate } from '@/db/trainingHooks';
import { useExerciseIndex, useExerciseList } from '@/db/exerciseHooks';
import { changeTemplate, deleteSession, saveSession } from '@/db/trainingRepository';
import { BLOCKS, TRAINING_MODES, type Exercise, type Session, type TrainingMode } from '@/validation/training';
import { Button, ButtonLink, IconButton } from '@/ui/Button';
import { Badge, Card, CardHeader, EmptyState } from '@/ui/Card';
import { Dialog } from '@/ui/Dialog';
import { NumberField, TextField } from '@/ui/Form';
import { Icon } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { ExercisePicker } from '@/modules/exercises/ui';
import { emptySet, itemFromExercise, startEmpty, summarize } from '../session';
import { progressionSuggestions } from '../rules';
import { formatMinutes, modeLabel, setText, useEquipment } from './common';
import { Stat } from './LiveSession';

const Loading = () => <div className="h-40 animate-pulse rounded-3xl bg-surface/60" aria-busy="true" aria-label="Lädt" />;

export function HistoryPage() {
  const sessions = useCompletedSessions();
  const [query, setQuery] = useState('');
  const shown = useMemo(() => (sessions ?? []).filter((s) => !query || s.name.toLowerCase().includes(query.toLowerCase()) || s.items.some((i) => i.exerciseName.toLowerCase().includes(query.toLowerCase()))), [sessions, query]);
  if (!sessions) return <Loading />;
  return (
    <div>
      <PageHeader
        eyebrow="Training"
        title="Verlauf"
        action={
          <ButtonLink to="/training/nachtrag" icon="plus">
            Nachtragen
          </ButtonLink>
        }
      >
        Alle abgeschlossenen Einheiten. Nur tatsächlich eingetragene Werte werden angezeigt.
      </PageHeader>
      {sessions.length === 0 ? (
        <EmptyState icon="history" title="Noch keine abgeschlossenen Einheiten">
          Nach deinem ersten Training erscheint es hier. Vergangene Einheiten kannst du nachtragen.
        </EmptyState>
      ) : (
        <>
          <div className="mb-4 max-w-md">
            <TextField label="Suchen" value={query} onChange={setQuery} placeholder="Einheit oder Übung" />
          </div>
          <ul className="flex flex-col gap-2">
            {shown.map((s) => {
              const sum = summarize(s);
              return (
                <li key={s.id}>
                  <Link to={`/training/einheit/${s.id}`} className="px-card flex min-h-16 items-center gap-4 p-4 transition hover:border-accent/50">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent-2">
                      <Icon name={s.painReported ? 'heart' : 'training'} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{s.name}</span>
                      <span className="block text-xs text-muted">
                        {formatDateTime(s.startedAt)} · {formatMinutes(sum.durationMin)} · {sum.setsDone} Sätze{s.logged ? ' · nachgetragen' : ''}
                      </span>
                    </span>
                    <Icon name="chevronRight" size={18} className="text-faint" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

export function SessionDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const isNew = params.get('neu') === '1';
  const s = useSession(id);
  const index = useExerciseIndex();
  const history = useCompletedSessions();
  const tpl = useTemplate(s?.templateId ?? undefined);
  const navigate = useNavigate();
  const toast = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [fix, setFix] = useState<{ itemId: string; setId: string; n: number } | null>(null);
  if (s === undefined || !index || !history || tpl === undefined) return <Loading />;
  if (s === null) return <EmptyState icon="history" title="Einheit nicht gefunden">Sie wurde eventuell gelöscht.</EmptyState>;
  const sum = summarize(s);
  return (
    <div>
      <PageHeader eyebrow={isNew ? 'Training abgeschlossen' : formatDateTime(s.startedAt)} title={s.name}>
        {modeLabel(s.mode)}
        {s.planned ? ' · geplante Einheit' : ''}
        {s.logged ? ' · nachgetragen' : ''}
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="flex flex-col gap-4 xl:col-span-2">
          <Card>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Dauer" value={formatMinutes(sum.durationMin)} />
              <Stat label="Sätze" value={`${sum.setsDone}`} />
              <Stat label="Wiederholungen" value={sum.totalReps === null ? '–' : String(sum.totalReps)} />
              <Stat label="Haltezeit" value={sum.totalHoldSec === null ? '–' : `${sum.totalHoldSec} s`} />
              {sum.volumeKg !== null && <Stat label="Volumen (Zusatzgewicht)" value={`${sum.volumeKg} kg`} />}
              {sum.distanceKm !== null && <Stat label="Strecke" value={`${sum.distanceKm} km`} />}
              {sum.avgRpe !== null && <Stat label="Ø RPE" value={String(sum.avgRpe)} />}
            </dl>
            <p className="mt-3 text-xs text-faint">„–“ bedeutet: nicht erfasst. Es werden keine Werte geschätzt.</p>
          </Card>
          {s.painReported && (
            <div role="note" className="rounded-2xl border border-danger/40 bg-danger/10 p-4 text-sm">
              In dieser Einheit wurden Schmerzen gemeldet. Deshalb werden keine Steigerungen vorgeschlagen. Bei anhaltenden Beschwerden ärztlich abklären lassen.
            </div>
          )}
          <Card>
            <CardHeader icon="list" title="Übungen" />
            {BLOCKS.map((b) => {
              const items = s.items.filter((i) => i.block === b.id);
              if (!items.length) return null;
              return (
                <section key={b.id} className="mb-4">
                  <h3 className="mb-2 text-xs font-semibold text-faint">{b.label}</h3>
                  <ul className="flex flex-col gap-2">
                    {items.map((it) => (
                      <li key={it.id} className="rounded-xl bg-bg/40 p-3">
                        <p className="flex flex-wrap items-center gap-2 font-semibold">
                          {it.exerciseName}
                          {it.status === 'skipped' && <Badge tone="muted">übersprungen</Badge>}
                          {it.replacedFrom && <Badge tone="muted">ersetzt: {index.get(it.replacedFrom)?.name ?? it.replacedFrom}</Badge>}
                        </p>
                        <ol className="mt-1 flex flex-col gap-0.5 text-sm text-muted">
                          {it.sets.filter((x) => x.done).map((x, i) => (
                            <li key={x.id} className="flex min-h-11 items-center gap-2">
                              <span className="flex-1">
                                Satz {i + 1}: {setText(x, it.measure)}
                              </span>
                              <IconButton icon="edit" label={`${it.exerciseName}, Satz ${i + 1} korrigieren`} onClick={() => setFix({ itemId: it.id, setId: x.id, n: i + 1 })} />
                            </li>
                          ))}
                          {!it.sets.some((x) => x.done) && <li>Kein Satz erledigt</li>}
                        </ol>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
            {s.notes && <p className="mt-2 rounded-xl bg-bg/40 p-3 text-sm whitespace-pre-wrap">{s.notes}</p>}
          </Card>
        </div>
        <div className="flex flex-col gap-4">
          {tpl && <Suggestions s={s} tplId={tpl.id} history={history} index={index} />}
          <Card>
            <div className="flex flex-col gap-2">
              <ButtonLink to="/training" variant="primary" icon="training">
                Zur Trainingsübersicht
              </ButtonLink>
              <ButtonLink to="/training/verlauf" icon="history">
                Verlauf
              </ButtonLink>
              <Button variant="ghost" icon="trash" onClick={() => setConfirmDelete(true)}>
                Einheit löschen
              </Button>
            </div>
          </Card>
        </div>
      </div>
      {fix && <FixSetDialog key={fix.setId} session={s} fix={fix} onClose={() => setFix(null)} />}
      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Einheit löschen?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Abbrechen
            </Button>
            <Button
              variant="danger"
              icon="trash"
              onClick={() =>
                void deleteSession(s.id).then(() => {
                  toast('Einheit gelöscht.', 'info');
                  navigate('/training/verlauf');
                })
              }
            >
              Endgültig löschen
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">Die Einheit „{s.name}“ vom {formatDateTime(s.startedAt)} wird dauerhaft gelöscht.</p>
      </Dialog>
    </div>
  );
}

/** Correction of a completed set after the session (V4). Records are derived, so they update automatically. */
function FixSetDialog({ session, fix, onClose }: { session: Session; fix: { itemId: string; setId: string; n: number }; onClose: () => void }) {
  const toast = useToast();
  const item = session.items.find((i) => i.id === fix.itemId);
  const set = item?.sets.find((x) => x.id === fix.setId);
  const [reps, setReps] = useState<number | null>(set?.reps ?? null);
  const [seconds, setSeconds] = useState<number | null>(set?.seconds ?? null);
  const [kg, setKg] = useState<number | null>(set?.weightKg ?? null);
  const [rpe, setRpe] = useState<number | null>(set?.rpe ?? null);
  if (!item || !set) return null;
  const save = async (remove: boolean) => {
    const iso = new Date().toISOString();
    const items = session.items.map((i) =>
      i.id !== item.id
        ? i
        : {
            ...i,
            sets: remove ? i.sets.map((x) => (x.id === set.id ? { ...x, done: false, completedAt: null } : x)) : i.sets.map((x) => (x.id === set.id ? { ...x, reps, seconds, weightKg: kg, rpe } : x)),
          },
    );
    const fixed = items.map((i) => (i.id === item.id && !i.sets.some((x) => x.done) ? { ...i, status: 'skipped' as const } : i));
    try {
      await saveSession({ ...session, items: fixed, updatedAt: iso });
      toast(remove ? 'Satz als nicht erledigt markiert.' : 'Satz korrigiert – Rekorde und Statistiken sind aktualisiert.', 'success');
      onClose();
    } catch {
      toast('Ungültige Werte – bitte prüfen.', 'error');
    }
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title={`${item.exerciseName}, Satz ${fix.n} korrigieren`}
      footer={
        <>
          <Button variant="ghost" onClick={() => void save(true)}>
            Satz entfernen
          </Button>
          <Button icon="check" onClick={() => void save(false)}>
            Speichern
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        {item.measure === 'reps' ? <NumberField label="Wiederholungen" value={reps} onChange={setReps} min={0} max={1000} /> : <NumberField label="Sekunden" value={seconds} onChange={setSeconds} min={0} max={36000} />}
        <NumberField label="Zusatzgewicht" unit="kg" value={kg} onChange={setKg} min={0} max={500} decimals={2} />
        <NumberField label="RPE (1–10)" value={rpe} onChange={setRpe} min={1} max={10} decimals={1} />
      </div>
      <p className="mt-3 text-xs text-faint">Leere Felder werden als „nicht erfasst“ gespeichert.</p>
    </Dialog>
  );
}

function Suggestions({ s, tplId, history, index }: { s: Session; tplId: string; history: Session[]; index: Map<string, Exercise> }) {
  const tpl = useTemplate(tplId);
  const equipment = useEquipment();
  const toast = useToast();
  const [applied, setApplied] = useState<string[]>([]);
  if (!tpl) return null;
  const relevant = history.filter((h) => h.startedAt <= s.startedAt);
  const list = progressionSuggestions(tpl, relevant, index, equipment).filter((p) => !applied.includes(p.itemId));
  return (
    <Card>
      <CardHeader icon="sparkle" title="Vorschläge für die Vorlage" meta={tpl.name} />
      {list.length === 0 ? (
        <p className="text-sm text-muted">Keine Änderung vorgeschlagen. Gesteigert wird erst, wenn du zweimal hintereinander alle Sätze sauber am oberen Ende des Bereichs geschafft hast.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {list.map((p) => (
            <li key={p.itemId} className="rounded-xl bg-bg/40 p-3 text-sm">
              <p className="font-semibold">{p.title}</p>
              <p className="mt-1 text-xs text-muted">{p.reason}</p>
              <Button
                variant="secondary"
                icon="check"
                className="mt-2"
                onClick={() => {
                  const after = { ...tpl, items: tpl.items.map((i) => (i.id === p.itemId ? p.apply(i) : i)) };
                  void changeTemplate(tpl, after, p.title, p.reason)
                    .then(() => {
                      setApplied((a) => [...a, p.itemId]);
                      toast('Übernommen – rückgängig machbar im Änderungsprotokoll der Vorlage.', 'success');
                    })
                    .catch(() => toast('Änderung fehlgeschlagen.', 'error'));
                }}
              >
                Übernehmen
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/* ───────────── Log a past session (Nachtrag) ───────────── */

/** Every visit starts with an empty form (keyed by the navigation entry). */
export function LogSessionPage() {
  const location = useLocation();
  return <LogSessionForm key={location.key} />;
}

function LogSessionForm() {
  const list = useExerciseList();
  const index = useExerciseIndex();
  const equipment = useEquipment();
  const navigate = useNavigate();
  const toast = useToast();
  const [date, setDate] = useState(() => dayKey(new Date()));
  const [time, setTime] = useState('17:00');
  const [minutes, setMinutes] = useState<number | null>(45);
  const [name, setName] = useState('Training');
  const [mode, setMode] = useState<TrainingMode>('standard');
  const [draft, setDraft] = useState<Session | null>(null);
  const [picker, setPicker] = useState(false);
  if (!list || !index) return <Loading />;
  const base = draft ?? startEmpty(mode, name || 'Training', { now: new Date(), date, planned: false, checkin: null });
  const items = base.items;
  const today = dayKey(new Date());

  const updateSet = (itemId: string, setId: string, field: 'reps' | 'seconds' | 'weightKg', v: number | null) =>
    setDraft({ ...base, items: base.items.map((i) => (i.id === itemId ? { ...i, sets: i.sets.map((x) => (x.id === setId ? { ...x, [field]: v } : x)) } : i)) });

  const save = async () => {
    const start = new Date(`${date}T${time || '12:00'}:00`);
    if (Number.isNaN(start.getTime()) || date > today) return toast('Bitte ein gültiges Datum (nicht in der Zukunft) wählen.', 'error');
    if (minutes === null || minutes < 1) return toast('Bitte die Dauer angeben.', 'error');
    const end = new Date(start.getTime() + minutes * 60000);
    const doneItems = items
      .map((i) => ({ ...i, sets: i.sets.map((x) => ({ ...x, done: x.reps !== null || x.seconds !== null, completedAt: x.reps !== null || x.seconds !== null ? end.toISOString() : null })) }))
      .map((i) => ({ ...i, status: i.sets.some((x) => x.done) ? ('done' as const) : ('skipped' as const) }));
    const session: Session = { ...base, name: name.trim() || 'Training', mode, date, startedAt: start.toISOString(), endedAt: end.toISOString(), status: 'completed', logged: true, items: doneItems, currentItemId: null, timer: null };
    try {
      await saveSession(session);
      // Clear the form right away so it can never be saved twice by accident.
      setDraft(null);
      toast('Einheit nachgetragen.', 'success');
      navigate(`/training/einheit/${session.id}`);
    } catch {
      toast('Speichern fehlgeschlagen – bitte Eingaben prüfen.', 'error');
    }
  };

  return (
    <div>
      <PageHeader eyebrow="Verlauf" title="Einheit nachtragen">
        Für Trainings, die du ohne App gemacht hast. Nur Sätze mit eingetragenen Werten werden gespeichert.
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="flex flex-col gap-4">
          <TextField label="Name" value={name} onChange={setName} maxLength={80} />
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Datum
            <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-4 text-text" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Startzeit
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-4 text-text" />
          </label>
          <NumberField label="Dauer" value={minutes} onChange={setMinutes} min={1} max={600} unit="min" />
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Trainingsart
            <select value={mode} onChange={(e) => setMode(e.target.value as TrainingMode)} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-4 text-text">
              {TRAINING_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader icon="list" title="Übungen" action={<Button variant="ghost" icon="plus" onClick={() => setPicker(true)}>Übung</Button>} />
          {items.length === 0 && <EmptyState icon="list" title="Noch keine Übungen">Füge die Übungen hinzu, die du gemacht hast.</EmptyState>}
          <ul className="flex flex-col gap-3">
            {items.map((it) => (
              <li key={it.id} className="rounded-xl bg-bg/40 p-3">
                <div className="flex items-center gap-2">
                  <p className="flex-1 font-semibold">{it.exerciseName}</p>
                  <Button variant="ghost" icon="plus" onClick={() => setDraft({ ...base, items: base.items.map((i) => (i.id === it.id ? { ...i, sets: [...i.sets, emptySet(createId('set'))] } : i)) })}>
                    Satz
                  </Button>
                  <IconButton icon="trash" label={`${it.exerciseName} entfernen`} onClick={() => setDraft({ ...base, items: base.items.filter((i) => i.id !== it.id) })} />
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {it.sets.map((x, i) => (
                    <div key={x.id} className="grid grid-cols-2 gap-2">
                      <NumberField label={`Satz ${i + 1} ${it.measure === 'reps' ? 'Wdh.' : 'Sek.'}`} value={it.measure === 'reps' ? x.reps : x.seconds} onChange={(v) => updateSet(it.id, x.id, it.measure === 'reps' ? 'reps' : 'seconds', v)} min={0} max={it.measure === 'reps' ? 1000 : 36000} />
                      <NumberField label="kg (opt.)" value={x.weightKg} onChange={(v) => updateSet(it.id, x.id, 'weightKg', v)} min={0} max={500} decimals={2} />
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <Button className="mt-4" icon="check" disabled={!items.some((i) => i.sets.some((x) => x.reps !== null || x.seconds !== null))} onClick={() => void save()}>
            Einheit speichern
          </Button>
        </Card>
      </div>
      <ExercisePicker
        open={picker}
        onClose={() => setPicker(false)}
        list={list}
        equipment={equipment}
        onPick={(ex) => {
          const item = itemFromExercise(ex, { block: 'main', sets: 3, reps: [8, 12], seconds: 30, restSec: 90, group: null });
          setDraft({ ...base, items: [...base.items, item] });
          setPicker(false);
        }}
      />
    </div>
  );
}
