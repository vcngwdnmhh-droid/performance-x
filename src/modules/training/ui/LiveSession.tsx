import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useActiveSession } from '@/db/trainingHooks';
import { useExerciseIndex, useExerciseList } from '@/db/exerciseHooks';
import { deleteSession, saveSession } from '@/db/trainingRepository';
import type { EquipmentId } from '@/validation/profile';
import { BLOCKS, type Exercise, type Session, type SessionItem, type SetEntry } from '@/validation/training';
import { Button, ButtonLink, IconButton } from '@/ui/Button';
import { Badge, Card, EmptyState } from '@/ui/Card';
import { Dialog } from '@/ui/Dialog';
import { Icon } from '@/ui/Icon';
import { Switch } from '@/ui/Form';
import { useToast } from '@/ui/Toast';
import { ExerciseInfoButton, ExercisePicker } from '@/modules/exercises/ui';
import { findAlternatives } from '@/modules/exercises/library';
import * as S from '../session';
import { beep, formatClock, modeLabel, setText, targetText, unlockAudio, useEquipment, useNow, useSoundSetting, useWakeLock } from './common';

export function LiveSession() {
  const session = useActiveSession();
  const index = useExerciseIndex();
  const list = useExerciseList();
  if (session === undefined || !index || !list) return <div className="h-40 animate-pulse rounded-3xl bg-surface/60" aria-busy="true" aria-label="Lädt" />;
  if (session === null)
    return (
      <div className="flex flex-col gap-4">
        <h1 className="px-display text-4xl">Live-Training</h1>
        <EmptyState icon="training" title="Gerade läuft kein Training">
          Starte eine Einheit aus deinem Plan, eine Vorlage oder ein Quick Training.
        </EmptyState>
        <ButtonLink to="/training" icon="training" variant="primary" className="self-start">
          Zum Training
        </ButtonLink>
      </div>
    );
  return <LiveView key={session.id} session={session} index={index} list={list} />;
}

type Mutator = (fn: (s: Session, now: Date) => Session) => void;

function LiveView({ session, index, list }: { session: Session; index: Map<string, Exercise>; list: Exercise[] }) {
  const toast = useToast();
  const navigate = useNavigate();
  const equipment = useEquipment();
  // Local mirror for instant feedback; the DB copy wins when it is newer.
  const [local, setLocal] = useState(session);
  const s = session.updatedAt > local.updatedAt ? session : local;
  const latest = useRef(s);
  useEffect(() => {
    latest.current = s;
  }, [s]);
  const mutate: Mutator = useCallback(
    (fn) => {
      const next = fn(latest.current, new Date());
      if (next === latest.current) return;
      latest.current = next;
      setLocal(next);
      saveSession(next).catch(() => toast('Änderung konnte nicht gespeichert werden.', 'error'));
    },
    [toast],
  );
  const now = useNow(true, 250);
  const [sound, setSound] = useSoundSetting();
  const [keepAwake, setKeepAwake] = useState(true);
  const wake = useWakeLock(keepAwake);
  const [finishOpen, setFinishOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [painOpen, setPainOpen] = useState(false);

  const reading = S.timerReading(s, now);
  const paused = s.pausedAt !== null;
  const isInterval = s.interval !== null && s.items.some((i) => i.block === 'main');
  const current = s.items.find((i) => i.id === s.currentItemId) ?? null;

  // Beep once when a rest timer or hold target finishes.
  const beeped = useRef<string | null>(null);
  useEffect(() => {
    if (!s.timer || !reading?.finished || s.timer.kind === 'countdown') return;
    const key = `${s.timer.kind}:${s.timer.startedAt}`;
    if (beeped.current === key) return;
    beeped.current = key;
    if (sound) beep(s.timer.kind === 'rest' ? 2 : 1);
  }, [s.timer, reading?.finished, sound]);

  const elapsed = S.activeMs(s, now);

  const finishNow = () => {
    const done = S.finish(latest.current, new Date());
    latest.current = done;
    saveSession(done)
      .then(() => navigate(`/training/einheit/${done.id}?neu=1`))
      .catch(() => toast('Training konnte nicht gespeichert werden.', 'error'));
  };

  const discard = async () => {
    await deleteSession(s.id);
    toast('Training verworfen.', 'info');
    navigate('/training');
  };

  return (
    <div className="flex flex-col gap-4 pb-6" onPointerDown={() => sound && unlockAudio()}>
      <header className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="px-eyebrow">
            Live · {modeLabel(s.mode)}
            {s.planned ? ' · geplant' : ''}
          </p>
          <h1 className="px-display text-2xl break-words sm:text-4xl">{s.name}</h1>
        </div>
        <div className="text-right">
          <p className="text-xs text-faint">Aktive Zeit</p>
          <p className="px-display text-2xl tabular-nums" aria-live="off">
            {formatClock(elapsed)}
          </p>
        </div>
        <Button variant={paused ? 'primary' : 'secondary'} icon={paused ? 'play' : 'pause'} onClick={() => mutate((x, n) => (paused ? S.resume(x, n) : S.pause(x, n)))}>
          {paused ? 'Weiter' : 'Pause'}
        </Button>
      </header>

      {paused && (
        <div role="status" className="rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm">
          Training pausiert – Zeit und Timer sind angehalten.
        </div>
      )}
      {s.painReported && (
        <div role="note" className="rounded-2xl border border-danger/40 bg-danger/10 p-4 text-sm">
          Du hast Schmerzen gemeldet. Trainiere nicht durch den Schmerz: Lass betroffene Übungen weg oder beende das Training.
        </div>
      )}

      {isInterval ? (
        <IntervalPanel s={s} now={now} mutate={mutate} sound={sound} />
      ) : (
        <>
          {s.timer?.kind === 'rest' && reading && <RestPanel s={s} remaining={reading.remainingMs ?? 0} finished={reading.finished} mutate={mutate} />}
          {current ? (
            <CurrentItem key={current.id} s={s} item={current} ex={index.get(current.exerciseId)} index={index} list={list} equipment={equipment} now={now} mutate={mutate} />
          ) : (
            <Card>
              <p className="font-semibold">Alle Übungen erledigt.</p>
              <p className="mt-1 text-sm text-muted">Du kannst weitere Übungen hinzufügen oder das Training beenden.</p>
              <Button className="mt-4" icon="flag" onClick={() => setFinishOpen(true)}>
                Training beenden
              </Button>
            </Card>
          )}
        </>
      )}

      <Overview s={s} index={index} list={list} equipment={equipment} mutate={mutate} interval={isInterval} />

      <Card>
        <NotesField value={s.notes} onSave={(notes) => mutate((x, n) => ({ ...x, notes, updatedAt: n.toISOString() }))} />
        <div className="mt-4 grid gap-1 sm:grid-cols-2">
          <Switch label="Signalton bei Timer-Ende" checked={sound} onChange={setSound} />
          <Switch
            label="Bildschirm anlassen"
            description={wake === 'unsupported' ? 'Wird von diesem Browser nicht unterstützt.' : wake === 'active' ? 'Aktiv' : undefined}
            checked={keepAwake && wake !== 'unsupported'}
            onChange={setKeepAwake}
          />
        </div>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button icon="flag" onClick={() => setFinishOpen(true)}>
          Training beenden
        </Button>
        <Button variant="secondary" icon="heart" onClick={() => setPainOpen(true)}>
          Schmerz melden
        </Button>
        <Button variant="ghost" icon="trash" onClick={() => setDiscardOpen(true)}>
          Verwerfen
        </Button>
      </div>

      <FinishDialog open={finishOpen} onClose={() => setFinishOpen(false)} s={s} now={now} onFinish={finishNow} onDiscard={() => setDiscardOpen(true)} />
      <Dialog
        open={discardOpen}
        onClose={() => setDiscardOpen(false)}
        title="Training verwerfen?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDiscardOpen(false)}>
              Abbrechen
            </Button>
            <Button variant="danger" icon="trash" onClick={() => void discard()}>
              Endgültig verwerfen
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">Alle Eingaben dieser Einheit werden gelöscht. Das lässt sich nicht rückgängig machen.</p>
      </Dialog>
      <Dialog
        open={painOpen}
        onClose={() => setPainOpen(false)}
        title="Schmerz melden"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPainOpen(false)}>
              Abbrechen
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                mutate((x, n) => ({ ...x, painReported: true, updatedAt: n.toISOString(), notes: x.notes ? x.notes : 'Schmerzen während des Trainings gemeldet.' }));
                if (current) mutate((x, n) => S.skipItem(x, current.id, n));
                setPainOpen(false);
              }}
            >
              Übung überspringen
            </Button>
            <Button
              onClick={() => {
                mutate((x, n) => ({ ...x, painReported: true, updatedAt: n.toISOString() }));
                setPainOpen(false);
                setFinishOpen(true);
              }}
            >
              Training beenden
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          Schmerz ist ein Warnsignal. Überspringe die aktuelle Übung oder beende das Training. Die Einheit wird markiert, damit dir danach keine Steigerung vorgeschlagen wird. Bei anhaltenden oder starken Schmerzen: ärztlich abklären lassen.
        </p>
      </Dialog>
    </div>
  );
}

/* ───────────── Rest timer ───────────── */

function RestPanel({ s, remaining, finished, mutate }: { s: Session; remaining: number; finished: boolean; mutate: Mutator }) {
  const next = s.items.find((i) => i.id === s.currentItemId);
  const setNo = next ? S.doneSets(next) + 1 : null;
  return (
    <section aria-label="Satzpause" className={`px-card relative overflow-hidden p-5 ${finished ? 'ring-2 ring-success/60' : ''}`}>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex-1">
          <p className="px-eyebrow">{finished ? 'Pause vorbei' : 'Satzpause'}</p>
          <p className="px-display text-6xl tabular-nums" role="timer" aria-live={finished ? 'assertive' : 'off'}>
            {formatClock(remaining)}
          </p>
          {next && (
            <p className="mt-1 text-sm text-muted">
              Als Nächstes: <strong className="text-text">{next.exerciseName}</strong>
              {setNo ? `, Satz ${setNo}` : ''}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <IconButton icon="minus" label="Pause um 15 Sekunden verkürzen" onClick={() => mutate((x, n) => S.adjustRest(x, -15, n))} className="border border-line-strong" />
          <IconButton icon="plus" label="Pause um 15 Sekunden verlängern" onClick={() => mutate((x, n) => S.adjustRest(x, 15, n))} className="border border-line-strong" />
          <Button variant={finished ? 'primary' : 'secondary'} icon="skip" onClick={() => mutate((x, n) => S.clearTimer(x, n))}>
            {finished ? 'Weiter' : 'Überspringen'}
          </Button>
        </div>
      </div>
    </section>
  );
}

/* ───────────── Current exercise ───────────── */

function CurrentItem({ s, item, ex, index, list, equipment, now, mutate }: { s: Session; item: SessionItem; ex: Exercise | undefined; index: Map<string, Exercise>; list: Exercise[]; equipment: EquipmentId[]; now: number; mutate: Mutator }) {
  const [replaceOpen, setReplaceOpen] = useState(false);
  const firstOpen = item.sets.find((x) => !x.done);
  const groupItems = item.group ? s.items.filter((i) => i.group === item.group && i.block === item.block) : [];
  const alternatives = useMemo(() => (ex ? findAlternatives(ex, index.values(), equipment) : []), [ex, index, equipment]);
  const block = BLOCKS.find((b) => b.id === item.block)?.label;
  return (
    <section aria-label={`Aktuelle Übung: ${item.exerciseName}`} className="px-card relative overflow-hidden p-5">
      <div className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-accent/15 blur-3xl" aria-hidden="true" />
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="muted">{block}</Badge>
        {item.group && <Badge>{s.mode === 'circuit' || s.mode === 'quick' ? 'Zirkel' : `Supersatz ${item.group}`} · {groupItems.length} Übungen im Wechsel</Badge>}
        {item.replacedFrom && <Badge tone="muted">ersetzt</Badge>}
      </div>
      <h2 className="px-display mt-3 text-3xl">{item.exerciseName}</h2>
      <p className="mt-1 text-sm text-muted">
        Ziel: {targetText(item)} · Pause {item.restSec} s
      </p>
      {item.note && <p className="mt-2 text-sm text-muted">Hinweis: {item.note}</p>}
      <div className="mt-3 flex flex-wrap gap-1">
        {ex && <ExerciseInfoButton ex={ex} />}
        <Button variant="ghost" icon="swap" onClick={() => setReplaceOpen(true)}>
          Ersetzen
        </Button>
        <Button variant="ghost" icon="skip" onClick={() => mutate((x, n) => S.skipItem(x, item.id, n))}>
          Überspringen
        </Button>
      </div>

      <ol className="mt-4 flex flex-col gap-2" aria-label="Sätze">
        {item.sets.map((set, i) =>
          set.done ? (
            <DoneSetRow key={set.id} n={i + 1} set={set} item={item} mutate={mutate} />
          ) : set.id === firstOpen?.id ? (
            <li key={set.id}>
              <SetInput n={i + 1} item={item} set={set} s={s} now={now} mutate={mutate} isOutdoor={ex?.family === 'outdoor' || ex?.category === 'endurance'} />
            </li>
          ) : (
            <li key={set.id} className="flex min-h-12 items-center justify-between rounded-xl border border-dashed border-line-strong px-4 text-sm text-faint">
              <span>Satz {i + 1}</span>
              <span className="flex items-center gap-1">
                offen
                {item.sets.length > 1 && <IconButton icon="close" label={`Satz ${i + 1} entfernen`} onClick={() => mutate((x, n) => S.removeSet(x, item.id, set.id, n))} />}
              </span>
            </li>
          ),
        )}
      </ol>
      <Button variant="ghost" icon="plus" className="mt-2" onClick={() => mutate((x, n) => S.addSet(x, item.id, n))}>
        Satz hinzufügen
      </Button>
      <ExercisePicker
        open={replaceOpen}
        onClose={() => setReplaceOpen(false)}
        title={`${item.exerciseName} ersetzen`}
        list={list}
        equipment={equipment}
        suggestions={alternatives}
        onPick={(e) => {
          mutate((x, n) => S.replaceExercise(x, item.id, e, n));
          setReplaceOpen(false);
        }}
      />
    </section>
  );
}

function DoneSetRow({ n, set, item, mutate }: { n: number; set: SetEntry; item: SessionItem; mutate: Mutator }) {
  const [edit, setEdit] = useState(false);
  return (
    <li className="flex min-h-12 items-center gap-3 rounded-xl bg-success/10 px-4 ring-1 ring-success/25">
      <Icon name="check" size={18} className="text-success" />
      <span className="flex-1 text-sm">
        <span className="text-faint">Satz {n}: </span>
        {setText(set, item.measure)}
      </span>
      <IconButton icon="edit" label={`Satz ${n} bearbeiten`} onClick={() => setEdit(true)} />
      <SetEditDialog open={edit} onClose={() => setEdit(false)} set={set} item={item} n={n} mutate={mutate} />
    </li>
  );
}

function QuickNumber({ label, value, onChange, min, max, step = 1, unit, big }: { label: string; value: number | null; onChange: (v: number | null) => void; min: number; max: number; step?: number; unit?: string; big?: boolean }) {
  const id = useId();
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step));
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs text-faint">
        {label}
      </label>
      <div className="flex items-center gap-1.5">
        <IconButton icon="minus" label={`${label} verringern`} className="border border-line-strong" onClick={() => onChange(clamp((value ?? 0) - step))} />
        <div className="relative flex-1">
          <input
            id={id}
            type="number"
            inputMode="decimal"
            min={min}
            max={max}
            step={step}
            value={value ?? ''}
            placeholder="–"
            onChange={(e) => {
              const raw = e.target.value.replace(',', '.');
              if (raw === '') return onChange(null);
              const v = Number(raw);
              if (Number.isFinite(v)) onChange(Math.min(max, Math.max(min, v)));
            }}
            className={`min-h-12 w-full rounded-xl border border-line-strong bg-bg/60 px-3 text-center tabular-nums outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 ${big ? 'px-display text-2xl' : 'text-base'}`}
          />
          {unit && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-faint">{unit}</span>}
        </div>
        <IconButton icon="plus" label={`${label} erhöhen`} className="border border-line-strong" onClick={() => onChange(clamp((value ?? 0) + step))} />
      </div>
    </div>
  );
}

type Draft = Pick<SetEntry, 'reps' | 'seconds' | 'weightKg' | 'rpe' | 'rir' | 'tempo' | 'distanceKm'>;

function DraftFields({ draft, setDraft, item, isOutdoor, more }: { draft: Draft; setDraft: (d: Draft) => void; item: SessionItem; isOutdoor: boolean; more: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {item.measure === 'reps' ? (
          <QuickNumber big label={item.perSide ? 'Wiederholungen je Seite' : 'Wiederholungen'} value={draft.reps} onChange={(v) => setDraft({ ...draft, reps: v === null ? null : Math.round(v) })} min={0} max={1000} />
        ) : (
          <QuickNumber big label={item.perSide ? 'Sekunden je Seite' : 'Sekunden'} value={draft.seconds} onChange={(v) => setDraft({ ...draft, seconds: v === null ? null : Math.round(v) })} min={0} max={36000} step={isOutdoor ? 60 : 5} unit="s" />
        )}
        <QuickNumber label="Zusatzgewicht (optional)" value={draft.weightKg} onChange={(v) => setDraft({ ...draft, weightKg: v })} min={0} max={500} step={0.5} unit="kg" />
      </div>
      {more && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <QuickNumber label="RPE – Anstrengung 1–10 (optional)" value={draft.rpe} onChange={(v) => setDraft({ ...draft, rpe: v })} min={1} max={10} step={0.5} />
          <QuickNumber label="RIR – Wdh. in Reserve (optional)" value={draft.rir} onChange={(v) => setDraft({ ...draft, rir: v === null ? null : Math.round(v) })} min={0} max={10} />
          <label className="flex flex-col gap-1 text-xs text-faint">
            Tempo (optional, z. B. 3-1-1)
            <input
              value={draft.tempo ?? ''}
              maxLength={20}
              onChange={(e) => setDraft({ ...draft, tempo: e.target.value.trim() ? e.target.value.slice(0, 20) : null })}
              className="min-h-12 rounded-xl border border-line-strong bg-bg/60 px-3 text-base text-text outline-none focus:border-accent"
            />
          </label>
          {isOutdoor && <QuickNumber label="Strecke (optional)" value={draft.distanceKm} onChange={(v) => setDraft({ ...draft, distanceKm: v })} min={0} max={1000} step={0.1} unit="km" />}
        </div>
      )}
    </div>
  );
}

function SetInput({ n, item, set, s, now, mutate, isOutdoor }: { n: number; item: SessionItem; set: SetEntry; s: Session; now: number; mutate: Mutator; isOutdoor: boolean }) {
  const initial = S.suggestedValues(item);
  const [draft, setDraft] = useState<Draft>({ reps: initial.reps ?? null, seconds: initial.seconds ?? null, weightKg: initial.weightKg ?? null, rpe: null, rir: null, tempo: null, distanceKm: null });
  const [more, setMore] = useState(false);
  const holding = s.timer?.kind === 'hold' && s.timer.itemId === item.id ? s.timer : null;
  const holdMs = holding ? Math.max(0, (s.pausedAt ?? now) - holding.startedAt) : 0;
  const reached = holding ? holdMs >= holding.targetMs : false;
  return (
    <div className="rounded-2xl border border-accent/40 bg-accent/6 p-4">
      <p className="mb-3 text-sm font-semibold">
        Satz {n} von {item.sets.length}
      </p>
      {item.measure === 'time' && !isOutdoor && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          {holding ? (
            <>
              <p className={`px-display text-5xl tabular-nums ${reached ? 'text-success' : ''}`} role="timer">
                {formatClock(holdMs)}
              </p>
              <span className="text-sm text-muted">Ziel {item.targetSeconds} s</span>
              <Button
                icon="check"
                onClick={() =>
                  mutate((x, nw) => {
                    const secs = Math.round(holdMs / 1000);
                    return S.completeSet({ ...x, timer: null }, item.id, set.id, { ...draft, seconds: secs }, nw);
                  })
                }
              >
                Stopp & speichern
              </Button>
              <Button variant="ghost" onClick={() => mutate((x, nw) => S.clearTimer(x, nw))}>
                Abbrechen
              </Button>
            </>
          ) : (
            <Button icon="timer" variant="secondary" disabled={s.pausedAt !== null} onClick={() => mutate((x, nw) => S.startTimer(x, { kind: 'hold', startedAt: nw.getTime(), targetMs: (item.targetSeconds ?? 30) * 1000, itemId: item.id }, nw))}>
              Halten starten ({item.targetSeconds} s)
            </Button>
          )}
        </div>
      )}
      {!holding && (
        <>
          <DraftFields draft={draft} setDraft={setDraft} item={item} isOutdoor={isOutdoor} more={more} />
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button icon="check" onClick={() => mutate((x, nw) => S.completeSet(x, item.id, set.id, draft, nw))}>
              Satz erledigt
            </Button>
            <Button variant="ghost" onClick={() => setMore((m) => !m)} aria-expanded={more}>
              {more ? 'Weniger Felder' : 'RPE, RIR, Tempo …'}
            </Button>
          </div>
          <p className="mt-2 text-xs text-faint">Vorausgefüllt mit deinem letzten Satz bzw. dem Ziel. Leere Felder werden als „nicht erfasst“ gespeichert.</p>
        </>
      )}
    </div>
  );
}

function SetEditDialog({ open, onClose, set, item, n, mutate }: { open: boolean; onClose: () => void; set: SetEntry; item: SessionItem; n: number; mutate: Mutator }) {
  const [draft, setDraft] = useState<Draft>({ reps: set.reps, seconds: set.seconds, weightKg: set.weightKg, rpe: set.rpe, rir: set.rir, tempo: set.tempo, distanceKm: set.distanceKm });
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Satz ${n} bearbeiten`}
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => {
              mutate((x, nw) => S.uncompleteSet(x, item.id, set.id, nw));
              onClose();
            }}
          >
            Als offen markieren
          </Button>
          <Button
            icon="check"
            onClick={() => {
              mutate((x, nw) => S.updateSet(x, item.id, set.id, draft, nw));
              onClose();
            }}
          >
            Speichern
          </Button>
        </>
      }
    >
      <DraftFields draft={draft} setDraft={setDraft} item={item} isOutdoor={set.distanceKm !== null} more />
    </Dialog>
  );
}

/* ───────────── Interval mode ───────────── */

function IntervalPanel({ s, now, mutate, sound }: { s: Session; now: number; mutate: Mutator; sound: boolean }) {
  const cfg = s.interval!;
  const main = s.items.filter((i) => i.block === 'main' && i.status !== 'skipped');
  const recorded = main.some((i) => i.sets.some((x) => x.done));
  const running = s.timer?.kind === 'countdown' && s.timer.itemId === 'interval' ? s.timer : null;
  const elapsed = running ? Math.max(0, (s.pausedAt ?? now) - running.startedAt) : 0;
  const phase = S.intervalPhase(cfg, elapsed, main.length);
  const lastPhase = useRef<string>('');
  useEffect(() => {
    if (!running) return;
    const key = `${phase.phase}:${phase.round}`;
    if (lastPhase.current && lastPhase.current !== key && sound) beep(phase.phase === 'done' ? 3 : 1);
    lastPhase.current = key;
    if (phase.phase === 'done') mutate((x, n) => S.recordIntervals(x, cfg.rounds, n));
  }, [phase.phase, phase.round, running, sound, mutate, cfg.rounds]);

  const stopEarly = () => {
    const completed = phase.phase === 'work' ? phase.round - 1 : phase.round;
    mutate((x, n) => S.recordIntervals(x, completed, n));
  };
  const currentEx = main[phase.itemIndex];

  if (recorded && !running)
    return (
      <Card>
        <p className="font-semibold">Intervalle abgeschlossen</p>
        <p className="mt-1 text-sm text-muted">Die absolvierten Runden sind als Sätze gespeichert. Danach folgt der Cooldown in der Übersicht.</p>
      </Card>
    );

  return (
    <section aria-label="Intervall-Timer" className={`px-card relative overflow-hidden p-6 text-center ${phase.phase === 'work' && running ? 'ring-2 ring-accent/60' : ''}`}>
      <p className="px-eyebrow">
        {cfg.workSec} s Belastung · {cfg.restSec} s Pause · {cfg.rounds} Runden
      </p>
      {running ? (
        <>
          <p className="mt-2 text-sm font-semibold">{phase.phase === 'work' ? 'BELASTUNG' : 'PAUSE'} · Runde {phase.round}/{phase.rounds}</p>
          <p className="px-display mt-1 text-7xl tabular-nums" role="timer">
            {formatClock(phase.remainingMs)}
          </p>
          <p className="mt-2 text-lg">
            {phase.phase === 'rest' ? 'Als Nächstes: ' : ''}
            <strong>{currentEx?.exerciseName ?? '–'}</strong>
          </p>
          <Button variant="secondary" icon="flag" className="mt-5" onClick={stopEarly}>
            Intervalle beenden
          </Button>
        </>
      ) : (
        <>
          <p className="mt-3 text-sm text-muted">Übungen im Wechsel: {main.map((i) => i.exerciseName).join(' → ')}</p>
          <Button icon="play" className="mt-5" disabled={s.pausedAt !== null || !main.length} onClick={() => mutate((x, n) => S.startTimer(x, { kind: 'countdown', startedAt: n.getTime(), durationMs: S.intervalTotalMs(cfg), itemId: 'interval' }, n))}>
            Intervalle starten
          </Button>
          <p className="mt-3 text-xs text-faint">Aufwärmen vorher in der Übersicht abhaken. Nur tatsächlich absolvierte Runden werden gespeichert.</p>
        </>
      )}
    </section>
  );
}

/* ───────────── Overview ───────────── */

function Overview({ s, index, list, equipment, mutate, interval }: { s: Session; index: Map<string, Exercise>; list: Exercise[]; equipment: EquipmentId[]; mutate: Mutator; interval: boolean }) {
  const [adding, setAdding] = useState(false);
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="px-eyebrow !text-text/90">Ablauf</h2>
        <Button variant="ghost" icon="plus" onClick={() => setAdding(true)}>
          Übung hinzufügen
        </Button>
      </div>
      {s.items.length === 0 && <EmptyState icon="list" title="Noch keine Übungen">Füge Übungen hinzu, um sie zu protokollieren.</EmptyState>}
      {BLOCKS.map((b) => {
        const items = s.items.filter((i) => i.block === b.id);
        if (!items.length) return null;
        return (
          <section key={b.id} className="mb-3">
            <h3 className="mb-1.5 text-xs font-semibold text-faint">{b.label}</h3>
            <ul className="flex flex-col gap-1.5">
              {items.map((it) => {
                const done = S.doneSets(it);
                const isCurrent = it.id === s.currentItemId;
                const pos = s.items.indexOf(it);
                const selectable = !(interval && it.block === 'main');
                return (
                  <li key={it.id} className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 ${isCurrent ? 'border-accent/60 bg-accent/8' : 'border-line bg-bg/40'}`}>
                    <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs ${it.status === 'done' ? 'bg-success/20 text-success' : it.status === 'skipped' ? 'bg-surface-2 text-faint' : 'bg-surface-2 text-muted'}`} aria-hidden="true">
                      {it.status === 'done' ? <Icon name="check" size={14} /> : it.status === 'skipped' ? <Icon name="skip" size={12} /> : done}
                    </span>
                    <button type="button" disabled={!selectable || it.status !== 'pending'} onClick={() => mutate((x, n) => S.selectItem(x, it.id, n))} className="min-h-11 min-w-0 flex-1 text-left disabled:cursor-default">
                      <span className={`block text-sm font-medium break-words ${it.status === 'skipped' ? 'text-faint line-through' : ''}`}>
                        {it.group ? `${it.group} · ` : ''}
                        {it.exerciseName}
                      </span>
                      <span className="block text-xs text-faint">
                        {done}/{it.sets.length} Sätze · {targetText(it)}
                        {it.status === 'skipped' ? ' · übersprungen' : ''}
                      </span>
                    </button>
                    {it.status === 'skipped' && (
                      <Button variant="ghost" className="!px-3" onClick={() => mutate((x, n) => S.reopenItem(x, it.id, n))}>
                        Doch machen
                      </Button>
                    )}
                    {it.status === 'pending' && it.block === 'warmup' && interval && (
                      <IconButton icon="check" label={`${it.exerciseName} als erledigt markieren`} onClick={() => mutate((x, n) => S.completeItemQuietly(x, it.id, n))} />
                    )}
                    <IconButton icon="chevronUp" label={`${it.exerciseName} nach oben`} disabled={pos === 0} onClick={() => mutate((x, n) => S.moveItem(x, it.id, -1, n))} />
                    <IconButton icon="chevronDown" label={`${it.exerciseName} nach unten`} disabled={pos === s.items.length - 1} onClick={() => mutate((x, n) => S.moveItem(x, it.id, 1, n))} />
                    {done === 0 && <IconButton icon="trash" label={`${it.exerciseName} entfernen`} onClick={() => mutate((x, n) => S.removeItem(x, it.id, n))} />}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <ExercisePicker
        open={adding}
        onClose={() => setAdding(false)}
        list={list}
        equipment={equipment}
        onPick={(ex) => {
          const known = index.get(ex.id) ?? ex;
          mutate((x, n) => S.addExercise(x, known, n));
          setAdding(false);
        }}
      />
    </Card>
  );
}

function NotesField({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const id = useId();
  const [text, setText] = useState(value);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        Notizen zur Einheit
      </label>
      <textarea
        id={id}
        value={text}
        maxLength={2000}
        rows={2}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => text !== value && onSave(text)}
        placeholder="z. B. Technik, Befinden, Ort"
        className="w-full rounded-2xl border border-line-strong bg-bg/60 px-4 py-3 text-text placeholder:text-faint outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
      />
    </div>
  );
}

function FinishDialog({ open, onClose, s, now, onFinish, onDiscard }: { open: boolean; onClose: () => void; s: Session; now: number; onFinish: () => void; onDiscard: () => void }) {
  const sum = S.summarize(s, now);
  const nothing = sum.setsDone === 0;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Training beenden?"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Weiter trainieren
          </Button>
          {nothing ? (
            <Button
              variant="danger"
              icon="trash"
              onClick={() => {
                onClose();
                onDiscard();
              }}
            >
              Verwerfen
            </Button>
          ) : (
            <Button icon="flag" onClick={onFinish}>
              Speichern & beenden
            </Button>
          )}
        </>
      }
    >
      {nothing ? (
        <p className="text-sm text-muted">Du hast noch keinen Satz abgeschlossen. Ohne erledigte Sätze wird nichts gespeichert – du kannst die Einheit verwerfen oder weiter trainieren.</p>
      ) : (
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <Stat label="Aktive Zeit" value={formatClock(S.activeMs(s, now))} />
          <Stat label="Sätze" value={`${sum.setsDone} / ${sum.setsPlanned}`} />
          <Stat label="Übungen" value={String(sum.exercisesDone)} />
          <Stat label="Übersprungen" value={String(sum.skipped)} />
        </dl>
      )}
    </Dialog>
  );
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-bg/40 p-3">
      <dt className="text-xs text-faint">{label}</dt>
      <dd className="px-display mt-1 text-2xl">{value}</dd>
    </div>
  );
}
