import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { dayKey } from '@/core/dates';
import { createId } from '@/core/ids';
import { useCompletedSessions, useTestResults } from '@/db/trainingHooks';
import { useExerciseIndex, useExerciseList } from '@/db/exerciseHooks';
import { useGoals, useManualRecords } from '@/db/performanceHooks';
import { addManualRecord, deleteGoal, deleteManualRecord, saveGoal } from '@/db/performanceRepository';
import { GOAL_KINDS, RECORD_UNITS, type Goal, type GoalKind, type ManualRecord, type RecordUnit } from '@/validation/performance';
import type { Exercise } from '@/validation/training';
import { Button, IconButton } from '@/ui/Button';
import { Badge, Card, CardHeader, EmptyState } from '@/ui/Card';
import { MiniRing } from '@/ui/charts';
import { Dialog } from '@/ui/Dialog';
import { NumberField, TextField } from '@/ui/Form';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { ExercisePicker } from '@/modules/exercises/ui';
import { availableEquipment } from '@/modules/exercises/library';
import { PERF_TESTS } from '@/modules/training/perfTests';
import { computeRecords, formatRecord, RECORD_KIND_LABEL, type RecordEvent, type RecordKind } from '../records';
import { daysLeft, goalProgress } from '../goals';
import { Loading, fmtDay } from './common';

const inputCls = 'min-h-12 w-full rounded-2xl border border-line-strong bg-bg/60 px-3 text-text';

/* ───────────── Records ───────────── */

export function RecordsPage() {
  const sessions = useCompletedSessions();
  const manual = useManualRecords();
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [del, setDel] = useState<ManualRecord | null>(null);
  const book = useMemo(() => (sessions ? computeRecords(sessions) : null), [sessions]);
  if (!sessions || !manual || !book) return <Loading />;
  const q = query.trim().toLowerCase();
  const rows = [...book.byExercise.values()].filter((r) => !q || r.exerciseName.toLowerCase().includes(q)).sort((a, b) => (a.lastTrained < b.lastTrained ? 1 : -1));
  return (
    <div>
      <PageHeader
        eyebrow="Analyse"
        title="Rekorde"
        action={
          <Button icon="plus" onClick={() => setAdding(true)}>
            Manueller Rekord
          </Button>
        }
      >
        Automatisch aus deinen besten Sätzen berechnet – korrigierte Sätze ändern die Rekorde sofort. Nachgetragene Einheiten sind markiert.
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          {rows.length === 0 && !q ? (
            <EmptyState icon="trophy" title="Noch keine Rekorde">
              Rekorde entstehen automatisch aus abgeschlossenen Sätzen.
            </EmptyState>
          ) : (
            <>
              <div className="mb-3 max-w-md">
                <TextField label="Übung suchen" value={query} onChange={setQuery} />
              </div>
              <ul className="flex flex-col gap-2">
                {rows.map((r) => {
                  const hist = book.history.filter((e) => e.exerciseId === r.exerciseId).reverse();
                  const isOpen = open === r.exerciseId;
                  return (
                    <li key={r.exerciseId} className="px-card p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link to={`/uebungen/${r.exerciseId}`} className="min-w-0 flex-1 font-semibold hover:text-accent-2">
                          {r.exerciseName}
                        </Link>
                        <span className="text-xs text-faint">zuletzt {fmtDay(r.lastTrained)}</span>
                      </div>
                      <dl className="mt-2 flex flex-wrap gap-2">
                        {(['reps', 'hold', 'weight'] as RecordKind[]).map((k) => {
                          const e = r[k];
                          if (!e) return null;
                          return (
                            <div key={k} className="rounded-xl bg-bg/40 px-3 py-2">
                              <dt className="text-[0.7rem] text-faint">{RECORD_KIND_LABEL[k]}</dt>
                              <dd className="font-semibold">
                                {formatRecord(k, e.value, e.reps)} <span className="text-xs font-normal text-muted">· {fmtDay(e.date)}</span>
                                {e.logged && <span className="ml-1 text-xs font-normal text-faint">(nachgetragen)</span>}
                              </dd>
                            </div>
                          );
                        })}
                      </dl>
                      {hist.length > 1 && (
                        <Button variant="ghost" className="mt-1 !px-2" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : r.exerciseId)}>
                          {isOpen ? 'Verlauf ausblenden' : `Verlauf (${hist.length})`}
                        </Button>
                      )}
                      {isOpen && <History list={hist} />}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
        <Card>
          <CardHeader icon="edit" title="Manuelle Rekorde" meta="z. B. aus der Zeit vor der App" />
          {manual.length === 0 ? (
            <p className="text-sm text-faint">Keine manuellen Rekorde.</p>
          ) : (
            <ul className="flex flex-col gap-2 text-sm">
              {manual.map((m) => (
                <li key={m.id} className="flex items-center gap-2 rounded-xl bg-bg/40 px-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{m.label}</span>
                    <span className="block text-xs text-muted">
                      {m.value.toLocaleString('de-DE')} {RECORD_UNITS.find((u) => u.id === m.unit)?.label} · {fmtDay(m.date)}
                    </span>
                  </span>
                  <Badge tone="muted">manuell</Badge>
                  <IconButton icon="trash" label={`${m.label} löschen`} onClick={() => setDel(m)} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      {adding && <ManualRecordDialog onClose={() => setAdding(false)} />}
      <Dialog
        open={del !== null}
        onClose={() => setDel(null)}
        title="Manuellen Rekord löschen?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDel(null)}>
              Abbrechen
            </Button>
            <Button variant="danger" onClick={() => void deleteManualRecord(del!.id).then(() => setDel(null))}>
              Löschen
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">„{del?.label}“ wird dauerhaft gelöscht.</p>
      </Dialog>
    </div>
  );
}

function History({ list }: { list: RecordEvent[] }) {
  return (
    <ol className="mt-2 flex flex-col gap-1 border-l border-line-strong pl-3 text-sm">
      {list.map((e) => (
        <li key={`${e.kind}-${e.at}`}>
          <span className="text-faint">{fmtDay(e.date)}</span> · {RECORD_KIND_LABEL[e.kind]}: <strong>{formatRecord(e.kind, e.value, e.reps)}</strong>
          {e.first ? <span className="text-xs text-faint"> (Startwert)</span> : e.previous !== null ? <span className="text-xs text-muted"> (vorher {formatRecord(e.kind, e.previous)})</span> : null}
          {' '}
          <Link to={`/training/einheit/${e.sessionId}`} className="text-xs text-accent-2">
            Einheit
          </Link>
        </li>
      ))}
    </ol>
  );
}

function ManualRecordDialog({ onClose }: { onClose: () => void }) {
  const list = useExerciseList();
  const toast = useToast();
  const [ex, setEx] = useState<Exercise | null>(null);
  const [picker, setPicker] = useState(false);
  const [label, setLabel] = useState('');
  const [value, setValue] = useState<number | null>(null);
  const [unit, setUnit] = useState<RecordUnit>('reps');
  const [date, setDate] = useState(dayKey(new Date()));
  const [note, setNote] = useState('');
  const save = async () => {
    try {
      await addManualRecord({ exerciseId: ex?.id ?? null, label: label.trim() || ex?.name || '', value: value ?? 0, unit, date, note });
      toast('Rekord gespeichert.', 'success');
      onClose();
    } catch {
      toast('Bitte Bezeichnung, einen Wert größer 0 und ein Datum angeben.', 'error');
    }
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title="Manueller Rekord"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Abbrechen
          </Button>
          <Button icon="check" disabled={value === null || !(label.trim() || ex)} onClick={() => void save()}>
            Speichern
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <div>
          <p className="mb-1.5 text-sm font-medium">Übung (optional)</p>
          <Button variant="secondary" onClick={() => setPicker(true)}>
            {ex ? ex.name : 'Übung wählen'}
          </Button>
        </div>
        <TextField label="Bezeichnung" value={label} onChange={setLabel} placeholder={ex?.name ?? 'z. B. Klimmzüge am Spielplatz'} maxLength={80} />
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Wert" value={value} onChange={setValue} min={0} max={100000} decimals={2} />
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Einheit
            <select value={unit} onChange={(e) => setUnit(e.target.value as RecordUnit)} className={inputCls}>
              {RECORD_UNITS.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Datum
          <input type="date" value={date} max={dayKey(new Date())} onChange={(e) => setDate(e.target.value)} className={inputCls} />
        </label>
        <TextField label="Notiz (optional)" value={note} onChange={setNote} maxLength={300} />
        <p className="text-xs text-faint">Manuelle Rekorde sind gekennzeichnet und fließen in Ziele ein, nicht aber in die automatische Rekordliste.</p>
      </div>
      {list && (
        <ExercisePicker
          open={picker}
          onClose={() => setPicker(false)}
          list={list}
          equipment={availableEquipment([])}
          onPick={(e) => {
            setEx(e);
            setUnit(e.measure === 'time' ? 's' : 'reps');
            setPicker(false);
          }}
        />
      )}
    </Dialog>
  );
}

/* ───────────── Goals ───────────── */

export function GoalsPage() {
  const goals = useGoals();
  const sessions = useCompletedSessions();
  const manual = useManualRecords();
  const tests = useTestResults();
  const index = useExerciseIndex();
  const toast = useToast();
  const [edit, setEdit] = useState<Goal | 'new' | null>(null);
  const [del, setDel] = useState<Goal | null>(null);
  const [showArchive, setShowArchive] = useState(false);
  const [now] = useState(() => new Date());
  const book = useMemo(() => (sessions ? computeRecords(sessions) : null), [sessions]);
  if (!goals || !sessions || !manual || !tests || !index || !book) return <Loading />;
  const ctx = { book, manual, sessions, tests, now };
  const active = goals.filter((g) => g.status === 'active');
  const done = goals.filter((g) => g.status !== 'active');

  const setStatus = (g: Goal, status: Goal['status'], text: string) =>
    void saveGoal({ ...g, status, doneAt: status === 'done' ? new Date().toISOString() : null }, text)
      .then(() => toast(text, 'success'))
      .catch(() => toast('Speichern fehlgeschlagen.', 'error'));

  return (
    <div>
      <PageHeader
        eyebrow="Analyse"
        title="Ziele"
        action={
          <Button icon="plus" onClick={() => setEdit('new')}>
            Neues Ziel
          </Button>
        }
      >
        Leistungs- und Trainingsziele mit Zwischenzielen. Fortschritt kommt nur aus echten Daten. Zeitrahmen sind freiwillig – es gibt kein „verfehlt“.
      </PageHeader>
      {active.length === 0 ? (
        <EmptyState icon="target" title="Keine aktiven Ziele">
          Lege z. B. „15 saubere Klimmzüge“ oder „3 Einheiten pro Woche“ an.
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {active.map((g) => {
            const p = goalProgress(g, ctx);
            const left = daysLeft(g, now);
            return (
              <li key={g.id} className="px-card flex flex-col gap-3 p-5">
                <div className="flex items-start gap-3">
                  <MiniRing percent={p.percent} label={p.percent === null ? 'Noch keine Daten' : `${p.percent} Prozent erreicht`} />
                  <div className="min-w-0 flex-1">
                    <h2 className="font-semibold break-words">{g.title}</h2>
                    <p className="text-sm text-muted">
                      {g.kind === 'custom' ? 'Eigenes Ziel' : p.current === null ? 'Noch keine Daten' : `${p.current.toLocaleString('de-DE')} von ${g.target?.toLocaleString('de-DE')} ${p.unit}`}
                    </p>
                    {p.source && <p className="text-xs text-faint">{p.source}</p>}
                    {left !== null && <p className="text-xs text-faint">{left > 0 ? `Zeitrahmen: noch ${left} Tage` : left === 0 ? 'Zeitrahmen: heute' : 'Zeitrahmen vorbei – kein Problem, Ziel läuft weiter'}</p>}
                  </div>
                </div>
                {p.reached && g.kind !== 'custom' && <p className="rounded-xl bg-success/10 px-3 py-2 text-sm text-success">Zielwert erreicht! Als erledigt markieren?</p>}
                {g.milestones.length > 0 && (
                  <ol className="flex flex-col gap-1 text-sm">
                    {g.milestones.map((m) => {
                      const ok = p.milestonesReached.includes(m.id);
                      return (
                        <li key={m.id} className="flex items-center gap-2">
                          {m.value === null ? (
                            <input
                              type="checkbox"
                              className="size-5 accent-[var(--px-accent)]"
                              checked={ok}
                              aria-label={`Zwischenziel ${m.label} erreicht`}
                              onChange={(e) => void saveGoal({ ...g, milestones: g.milestones.map((x) => (x.id === m.id ? { ...x, reachedAt: e.target.checked ? new Date().toISOString() : null } : x)) }, `Zwischenziel „${m.label}“ ${e.target.checked ? 'erreicht' : 'wieder offen'}`)}
                            />
                          ) : (
                            <span className={`size-5 rounded-full ${ok ? 'bg-success' : 'border border-line-strong'}`} aria-hidden="true" />
                          )}
                          <span className={ok ? 'text-text' : 'text-muted'}>
                            {m.label}
                            {m.value !== null ? ` (${m.value.toLocaleString('de-DE')})` : ''}
                            {ok && m.value !== null ? ' – erreicht' : ''}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button variant={p.reached ? 'primary' : 'secondary'} icon="check" onClick={() => setStatus(g, 'done', 'Ziel erledigt.')}>
                    Erledigt
                  </Button>
                  <Button variant="ghost" icon="edit" onClick={() => setEdit(g)}>
                    Bearbeiten
                  </Button>
                  <Button variant="ghost" onClick={() => setStatus(g, 'archived', 'Ziel archiviert.')}>
                    Archivieren
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {done.length > 0 && (
        <section className="mt-6">
          <Button variant="ghost" aria-expanded={showArchive} onClick={() => setShowArchive((v) => !v)}>
            {showArchive ? 'Erledigte & archivierte ausblenden' : `Erledigte & archivierte (${done.length})`}
          </Button>
          {showArchive && (
            <ul className="mt-2 flex flex-col gap-2">
              {done.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-line px-4 py-2 text-sm">
                  <span className="min-w-0 flex-1">{g.title}</span>
                  <Badge tone={g.status === 'done' ? 'success' : 'muted'}>{g.status === 'done' ? `erledigt ${g.doneAt ? new Date(g.doneAt).toLocaleDateString('de-DE') : ''}` : 'archiviert'}</Badge>
                  <Button variant="ghost" className="!px-3" onClick={() => setStatus(g, 'active', 'Ziel wieder aktiv.')}>
                    Reaktivieren
                  </Button>
                  <IconButton icon="trash" label={`${g.title} löschen`} onClick={() => setDel(g)} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {edit && <GoalDialog goal={edit === 'new' ? null : edit} index={index} onClose={() => setEdit(null)} />}
      <Dialog
        open={del !== null}
        onClose={() => setDel(null)}
        title="Ziel löschen?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDel(null)}>
              Abbrechen
            </Button>
            <Button variant="danger" onClick={() => void deleteGoal(del!.id).then(() => setDel(null))}>
              Löschen
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">„{del?.title}“ und sein Verlauf werden dauerhaft gelöscht.</p>
      </Dialog>
    </div>
  );
}

function GoalDialog({ goal, index, onClose }: { goal: Goal | null; index: Map<string, Exercise>; onClose: () => void }) {
  const list = useExerciseList();
  const toast = useToast();
  const [kind, setKind] = useState<GoalKind>(goal?.kind ?? 'exercise-reps');
  const [title, setTitle] = useState(goal?.title ?? '');
  const [exerciseId, setExerciseId] = useState<string | null>(goal?.exerciseId ?? null);
  const [testId, setTestId] = useState<string>(goal?.testId ?? PERF_TESTS[0]!.id);
  const [target, setTarget] = useState<number | null>(goal?.target ?? null);
  const [deadline, setDeadline] = useState(goal?.deadline ?? '');
  const [note, setNote] = useState(goal?.note ?? '');
  const [milestones, setMilestones] = useState(goal?.milestones ?? []);
  const [picker, setPicker] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ex = exerciseId ? index.get(exerciseId) : undefined;
  const numeric = kind !== 'custom';

  const save = async () => {
    const iso = new Date().toISOString();
    const g: Goal = {
      id: goal?.id ?? createId('goal'),
      title: title.trim(),
      kind,
      exerciseId: kind === 'exercise-reps' || kind === 'exercise-hold' ? exerciseId : null,
      testId: kind === 'test' ? testId : null,
      target: numeric ? target : null,
      deadline: deadline || null,
      milestones: milestones.filter((m) => m.label.trim()).map((m) => ({ ...m, label: m.label.trim(), value: numeric ? m.value : null })),
      status: goal?.status ?? 'active',
      doneAt: goal?.doneAt ?? null,
      note,
      history: goal?.history ?? [],
      createdAt: goal?.createdAt ?? iso,
      updatedAt: iso,
      schemaVersion: 1,
    };
    try {
      await saveGoal(g, goal ? 'Ziel bearbeitet' : 'Ziel angelegt');
      toast('Ziel gespeichert.', 'success');
      onClose();
    } catch {
      setError(kind === 'custom' ? 'Bitte einen Titel angeben.' : kind === 'test' ? 'Bitte Titel und Zielwert angeben.' : kind === 'frequency' ? 'Bitte Titel und Zielwert (Einheiten pro Woche) angeben.' : 'Bitte Titel, Übung und Zielwert angeben.');
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={goal ? 'Ziel bearbeiten' : 'Neues Ziel'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Abbrechen
          </Button>
          <Button icon="check" onClick={() => void save()}>
            Speichern
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Art des Ziels
          <select value={kind} onChange={(e) => setKind(e.target.value as GoalKind)} className={inputCls}>
            {GOAL_KINDS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </label>
        <TextField label="Titel" value={title} onChange={setTitle} maxLength={100} placeholder={kind === 'frequency' ? 'z. B. Regelmäßig trainieren' : 'z. B. 15 saubere Klimmzüge'} />
        {(kind === 'exercise-reps' || kind === 'exercise-hold') && (
          <div>
            <p className="mb-1.5 text-sm font-medium">Übung</p>
            <Button variant="secondary" onClick={() => setPicker(true)}>
              {ex ? ex.name : 'Übung wählen'}
            </Button>
          </div>
        )}
        {kind === 'test' && (
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Leistungstest
            <select value={testId} onChange={(e) => setTestId(e.target.value)} className={inputCls}>
              {PERF_TESTS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {numeric && <NumberField label={`Zielwert${kind === 'exercise-hold' ? ' (Sekunden)' : kind === 'frequency' ? ' (Einheiten pro Woche)' : kind === 'exercise-reps' ? ' (Wiederholungen)' : ''}`} value={target} onChange={setTarget} min={0} max={kind === 'frequency' ? 7 : 100000} />}
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Zeitrahmen (optional)
          <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className={inputCls} />
        </label>
        <section>
          <p className="mb-1.5 text-sm font-medium">Zwischenziele (optional)</p>
          <ul className="flex flex-col gap-2">
            {milestones.map((m, i) => (
              <li key={m.id} className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <TextField label={`Zwischenziel ${i + 1}`} value={m.label} onChange={(v) => setMilestones(milestones.map((x) => (x.id === m.id ? { ...x, label: v } : x)))} maxLength={80} />
                </div>
                {numeric && (
                  <div className="w-28">
                    <NumberField label="ab Wert" value={m.value} onChange={(v) => setMilestones(milestones.map((x) => (x.id === m.id ? { ...x, value: v } : x)))} min={0} max={100000} />
                  </div>
                )}
                <IconButton icon="trash" label={`Zwischenziel ${i + 1} entfernen`} onClick={() => setMilestones(milestones.filter((x) => x.id !== m.id))} />
              </li>
            ))}
          </ul>
          {milestones.length < 10 && (
            <Button variant="ghost" icon="plus" className="mt-1" onClick={() => setMilestones([...milestones, { id: createId('ms'), label: '', value: null, reachedAt: null }])}>
              Zwischenziel
            </Button>
          )}
        </section>
        <TextField label="Notiz (optional)" value={note} onChange={setNote} maxLength={500} />
        <p className="text-xs text-faint">Ziele zu Körpergewicht oder Körperform gibt es bewusst nicht. Konzentriere dich auf Leistung, Technik und Regelmäßigkeit.</p>
        {goal && goal.history.length > 0 && (
          <details className="text-sm">
            <summary className="min-h-11 cursor-pointer content-center text-muted">Verlauf ({goal.history.length})</summary>
            <ol className="mt-1 flex flex-col gap-1 text-xs text-muted">
              {[...goal.history].reverse().map((h, i) => (
                <li key={i}>
                  {new Date(h.at).toLocaleString('de-DE')} – {h.text}
                </li>
              ))}
            </ol>
          </details>
        )}
        {error && (
          <p role="alert" className="rounded-xl bg-danger/10 p-3 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
      {list && (
        <ExercisePicker
          open={picker}
          onClose={() => setPicker(false)}
          list={list}
          equipment={availableEquipment([])}
          onPick={(e) => {
            setExerciseId(e.id);
            if (!title.trim()) setTitle(e.name);
            setKind(e.measure === 'time' ? 'exercise-hold' : 'exercise-reps');
            setPicker(false);
          }}
        />
      )}
    </Dialog>
  );
}
