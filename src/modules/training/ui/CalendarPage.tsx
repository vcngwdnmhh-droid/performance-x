import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { dayKey, startOfWeek } from '@/core/dates';
import { createId } from '@/core/ids';
import { useActivePlan, useCalendarEvents, useCompletedSessions, useTemplates } from '@/db/trainingHooks';
import { useExerciseIndex } from '@/db/exerciseHooks';
import { addCalendarEvent, removeCalendarEvent } from '@/db/trainingRepository';
import { PAUSE_REASONS, type CalendarEvent, type Exercise, type WorkoutTemplate } from '@/validation/training';
import { Button, IconButton } from '@/ui/Button';
import { Badge, Card, EmptyState } from '@/ui/Card';
import { Dialog } from '@/ui/Dialog';
import { Segmented } from '@/ui/Form';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { dayEntry, openDue, PAUSE_LABEL, type DayEntry } from '../plan';
import { CheckinDialog } from './CheckinDialog';

const MONTH = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' });
const LONG = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
const fromKey = (k: string) => new Date(`${k}T12:00:00`);
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);

export function CalendarPage() {
  const plan = useActivePlan();
  const events = useCalendarEvents();
  const sessions = useCompletedSessions();
  const templates = useTemplates();
  const index = useExerciseIndex();
  const [cursor, setCursor] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1, 12);
  });
  const [selected, setSelected] = useState<string | null>(null);
  const todayKey = dayKey(new Date());

  const grid = useMemo(() => {
    const first = startOfWeek(cursor);
    return Array.from({ length: 42 }, (_, i) => addDays(first, i));
  }, [cursor]);

  if (plan === undefined || !events || !sessions || !templates || !index) return <div className="h-40 animate-pulse rounded-3xl bg-surface/60" aria-busy="true" aria-label="Lädt" />;
  const tplById = new Map(templates.map((t) => [t.id, t]));
  const entries = grid.map((d) => dayEntry(d, plan, events, sessions));
  const sel = selected ? dayEntry(fromKey(selected), plan, events, sessions) : null;

  return (
    <div>
      <PageHeader eyebrow="Training" title="Kalender">
        {plan ? `Aktiver Plan: ${plan.name}.` : 'Kein aktiver Plan – trainierte Einheiten werden trotzdem angezeigt.'} Tippe auf einen Tag für Details, Verschieben, Pausen und Zusatztrainings.
      </PageHeader>
      <Card>
        <div className="mb-4 flex items-center gap-2">
          <IconButton icon="chevronLeft" label="Vorheriger Monat" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1, 12))} />
          <h2 className="px-display flex-1 text-center text-2xl capitalize" aria-live="polite">
            {MONTH.format(cursor)}
          </h2>
          <IconButton icon="chevronRight" label="Nächster Monat" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1, 12))} />
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[0.68rem] font-semibold text-faint" aria-hidden="true">
          {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <ol className="mt-1 grid grid-cols-7 gap-1">
          {entries.map((e, i) => {
            const d = grid[i]!;
            const inMonth = d.getMonth() === cursor.getMonth();
            const done = e.sessions.length > 0;
            const due = openDue(e).length > 0;
            const label = `${LONG.format(d)}: ${done ? `${e.sessions.length} Einheit(en) trainiert` : e.pause ? PAUSE_LABEL[e.pause.reason] : due ? 'Training geplant' : 'frei'}`;
            return (
              <li key={e.date}>
                <button
                  type="button"
                  aria-label={label}
                  aria-current={e.date === todayKey ? 'date' : undefined}
                  onClick={() => setSelected(e.date)}
                  className={`flex aspect-square min-h-11 w-full flex-col items-center justify-center gap-1 rounded-xl text-sm transition ${inMonth ? '' : 'opacity-40'} ${e.date === todayKey ? 'bg-accent/14 ring-1 ring-accent/50' : 'bg-bg/40 hover:bg-surface-2'} ${e.pause ? 'bg-warning/10' : ''}`}
                >
                  <span className="tabular-nums">{d.getDate()}</span>
                  <span className={`size-1.5 rounded-full ${done ? 'bg-success' : e.pause ? 'bg-warning' : due ? 'bg-accent' : 'bg-transparent'}`} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ol>
        <ul className="mt-4 flex flex-wrap gap-4 text-xs text-muted" aria-label="Legende">
          <li className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-accent" />geplant</li>
          <li className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-success" />trainiert</li>
          <li className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-warning" />Pause</li>
        </ul>
      </Card>
      {sel && <DayDialog entry={sel} tplById={tplById} templates={templates} index={index} events={events} onClose={() => setSelected(null)} isFuture={sel.date >= todayKey} isToday={sel.date === todayKey} />}
    </div>
  );
}

function DayDialog({ entry, tplById, templates, index, events, onClose, isFuture, isToday }: { entry: DayEntry; tplById: Map<string, WorkoutTemplate>; templates: WorkoutTemplate[]; index: Map<string, Exercise>; events: CalendarEvent[]; onClose: () => void; isFuture: boolean; isToday: boolean }) {
  const toast = useToast();
  const [mode, setMode] = useState<'none' | 'move' | 'pause' | 'extra'>('none');
  const [moveTarget, setMoveTarget] = useState<{ tpl: string; to: string } | null>(null);
  const [pauseTo, setPauseTo] = useState(entry.date);
  const [reason, setReason] = useState<'sick' | 'vacation' | 'break'>('sick');
  const [extra, setExtra] = useState(templates[0]?.id ?? '');
  const [checkin, setCheckin] = useState<WorkoutTemplate | null>(null);
  const now = new Date().toISOString();
  const run = (p: Promise<void>, msg: string) =>
    p.then(() => {
      toast(msg, 'success');
      setMode('none');
    }).catch(() => toast('Speichern fehlgeschlagen.', 'error'));

  const open = openDue(entry);
  const pauseEvent = entry.pause ? events.find((e) => e.id === entry.pause!.eventId) : undefined;

  return (
    <Dialog open onClose={onClose} title={LONG.format(fromKey(entry.date))}>
      <div className="flex flex-col gap-4 text-sm">
        {entry.pause && pauseEvent?.type === 'pause' && (
          <div className="rounded-xl bg-warning/10 p-3">
            <p className="font-semibold">{PAUSE_LABEL[entry.pause.reason]}</p>
            <p className="text-muted">
              {fromKey(pauseEvent.from).toLocaleDateString('de-DE')} bis {fromKey(pauseEvent.to).toLocaleDateString('de-DE')} – geplante Trainings entfallen, ohne negative Folgen.
            </p>
            <Button variant="ghost" className="mt-2" icon="trash" onClick={() => void run(removeCalendarEvent(pauseEvent.id), 'Pause entfernt.')}>
              Pause entfernen
            </Button>
          </div>
        )}
        {entry.sessions.length > 0 && (
          <section>
            <h3 className="px-eyebrow mb-2">Trainiert</h3>
            <ul className="flex flex-col gap-1">
              {entry.sessions.map((s) => (
                <li key={s.id}>
                  <Link to={`/training/einheit/${s.id}`} className="flex min-h-11 items-center rounded-xl bg-success/10 px-3 font-medium">
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {entry.due.length > 0 && (
          <section>
            <h3 className="px-eyebrow mb-2">Geplant</h3>
            <ul className="flex flex-col gap-2">
              {entry.due.map((d) => {
                const tpl = tplById.get(d.templateId);
                const isOpen = open.some((o) => o.templateId === d.templateId);
                const ev = events.find((e) => (e.type === 'move' && e.to === entry.date && e.templateId === d.templateId) || (e.type === 'extra' && e.date === entry.date && e.templateId === d.templateId));
                return (
                  <li key={`${d.templateId}-${d.source}`} className="rounded-xl bg-bg/40 p-3">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      {tpl?.name ?? 'Gelöschte Vorlage'}
                      {d.source !== 'plan' && <Badge tone="muted">{d.source === 'moved' ? 'verschoben' : 'zusätzlich'}</Badge>}
                      {!isOpen && <Badge tone="success">erledigt</Badge>}
                    </p>
                    {isOpen && tpl && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {isToday && (
                          <Button icon="play" onClick={() => setCheckin(tpl)}>
                            Starten
                          </Button>
                        )}
                        {isFuture && d.source === 'plan' && (
                          <>
                            <Button variant="secondary" onClick={() => setMoveTarget({ tpl: tpl.id, to: dayKey(addDays(fromKey(entry.date), 1)) })}>
                              Verschieben
                            </Button>
                            <Button variant="ghost" onClick={() => void run(addCalendarEvent({ id: createId('ev'), type: 'skip', date: entry.date, templateId: tpl.id, createdAt: now }), 'Einheit ausgelassen.')}>
                              Auslassen
                            </Button>
                          </>
                        )}
                        {ev && (
                          <Button variant="ghost" icon="trash" onClick={() => void run(removeCalendarEvent(ev.id), 'Entfernt.')}>
                            Rückgängig
                          </Button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {entry.skipped.length > 0 && (
          <section>
            <h3 className="px-eyebrow mb-2">Ausgelassen</h3>
            {entry.skipped.map((id) => {
              const ev = events.find((e) => e.type === 'skip' && e.date === entry.date && e.templateId === id);
              return (
                <p key={id} className="flex items-center gap-2">
                  <span className="flex-1">{tplById.get(id)?.name ?? 'Vorlage'}</span>
                  {ev && (
                    <Button variant="ghost" onClick={() => void run(removeCalendarEvent(ev.id), 'Wieder eingeplant.')}>
                      Wieder einplanen
                    </Button>
                  )}
                </p>
              );
            })}
          </section>
        )}
        {entry.movedAway.map((m) => {
          const ev = events.find((e) => e.type === 'move' && e.from === entry.date && e.templateId === m.templateId);
          return (
            <p key={m.templateId} className="flex items-center gap-2 text-muted">
              <span className="flex-1">
                {tplById.get(m.templateId)?.name} verschoben auf {fromKey(m.to).toLocaleDateString('de-DE')}
              </span>
              {ev && (
                <Button variant="ghost" onClick={() => void run(removeCalendarEvent(ev.id), 'Verschiebung aufgehoben.')}>
                  Aufheben
                </Button>
              )}
            </p>
          );
        })}
        {entry.due.length === 0 && entry.sessions.length === 0 && !entry.pause && <EmptyState icon="moon" title="Ruhetag">Kein Training geplant.</EmptyState>}

        {moveTarget && (
          <div className="rounded-xl border border-line p-3">
            <label className="flex flex-col gap-1.5 font-medium">
              Verschieben auf
              <input type="date" min={dayKey(new Date())} value={moveTarget.to} onChange={(e) => setMoveTarget({ ...moveTarget, to: e.target.value })} className="min-h-12 rounded-xl border border-line-strong bg-bg/60 px-3 text-text" />
            </label>
            <div className="mt-2 flex gap-2">
              <Button
                disabled={!moveTarget.to || moveTarget.to === entry.date}
                onClick={() => {
                  void run(addCalendarEvent({ id: createId('ev'), type: 'move', from: entry.date, to: moveTarget.to, templateId: moveTarget.tpl, createdAt: now }), 'Einheit verschoben.');
                  setMoveTarget(null);
                }}
              >
                Verschieben
              </Button>
              <Button variant="ghost" onClick={() => setMoveTarget(null)}>
                Abbrechen
              </Button>
            </div>
          </div>
        )}

        {!entry.pause && mode === 'none' && (
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            <Button variant="secondary" onClick={() => setMode('pause')}>
              Pause eintragen
            </Button>
            {isFuture && templates.length > 0 && (
              <Button variant="secondary" icon="plus" onClick={() => setMode('extra')}>
                Zusatztraining
              </Button>
            )}
          </div>
        )}
        {mode === 'pause' && (
          <div className="flex flex-col gap-3 rounded-xl border border-line p-3">
            <Segmented label="Grund" options={PAUSE_REASONS} value={reason} onChange={setReason} />
            <label className="flex flex-col gap-1.5 font-medium">
              Bis einschließlich
              <input type="date" min={entry.date} value={pauseTo} onChange={(e) => setPauseTo(e.target.value)} className="min-h-12 rounded-xl border border-line-strong bg-bg/60 px-3 text-text" />
            </label>
            <p className="text-xs text-muted">Bei Krankheit: erst wieder trainieren, wenn du dich gesund fühlst. Pausen werden nie bestraft.</p>
            <div className="flex gap-2">
              <Button disabled={!pauseTo || pauseTo < entry.date} onClick={() => void run(addCalendarEvent({ id: createId('ev'), type: 'pause', from: entry.date, to: pauseTo, reason, note: '', createdAt: now }), 'Pause eingetragen.')}>
                Speichern
              </Button>
              <Button variant="ghost" onClick={() => setMode('none')}>
                Abbrechen
              </Button>
            </div>
          </div>
        )}
        {mode === 'extra' && (
          <div className="flex flex-col gap-3 rounded-xl border border-line p-3">
            <label className="flex flex-col gap-1.5 font-medium">
              Vorlage
              <select value={extra} onChange={(e) => setExtra(e.target.value)} className="min-h-12 rounded-xl border border-line-strong bg-bg/60 px-3 text-text">
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex gap-2">
              <Button disabled={!extra} onClick={() => void run(addCalendarEvent({ id: createId('ev'), type: 'extra', date: entry.date, templateId: extra, createdAt: now }), 'Zusatztraining geplant.')}>
                Einplanen
              </Button>
              <Button variant="ghost" onClick={() => setMode('none')}>
                Abbrechen
              </Button>
            </div>
          </div>
        )}
      </div>
      {checkin && <CheckinDialog tpl={checkin} index={index} planned date={entry.date} onClose={() => setCheckin(null)} />}
    </Dialog>
  );
}
