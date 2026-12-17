import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { dayKey, formatLongDate, isSameDay, weekDays, weekdayShort } from '@/core/dates';
import { useProfile } from '@/db/hooks';
import { useActivePlan, useActiveSession, useCalendarEvents, useCompletedSessions, useTemplates } from '@/db/trainingHooks';
import { useExerciseIndex } from '@/db/exerciseHooks';
import { applyPlanDraft } from '@/db/trainingRepository';
import type { Exercise, Plan, Session, WorkoutTemplate } from '@/validation/training';
import { Button, ButtonLink } from '@/ui/Button';
import { Badge, Card, CardHeader, EmptyState } from '@/ui/Card';
import { Icon, type IconName } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { dayEntry, generateStarterPlan, openDue, PAUSE_LABEL, weekStats, type PlanDraft } from '../plan';
import { estimateMinutes, estimateLevels, generateWorkout, QUICK_PRESETS } from '../generator';
import { CheckinDialog } from './CheckinDialog';
import { formatClock, modeLabel, useEquipment, useNow, useStartTraining } from './common';
import { activeMs } from '../session';

export function TrainingHome() {
  const profile = useProfile();
  const plan = useActivePlan();
  const templates = useTemplates();
  const events = useCalendarEvents();
  const sessions = useCompletedSessions();
  const active = useActiveSession();
  const index = useExerciseIndex();
  const now = useMemo(() => new Date(), []);

  if (!profile || plan === undefined || !templates || !events || !sessions || active === undefined || !index) {
    return <div className="h-40 animate-pulse rounded-3xl bg-surface/60" aria-busy="true" aria-label="Lädt" />;
  }
  const tplById = new Map(templates.map((t) => [t.id, t]));
  const days = weekDays(now).map((d) => dayEntry(d, plan, events, sessions));
  const today = days.find((d) => d.date === dayKey(now))!;
  const stats = weekStats(days);

  return (
    <div>
      <PageHeader eyebrow={formatLongDate(now)} title="Training">
        Plan, Live-Training, Quick Training und Verlauf – alles lokal auf deinem Gerät.
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="flex flex-col gap-4 xl:col-span-2">
          {active && <ActiveBanner session={active} />}
          {plan ? <TodayCard today={today} tplById={tplById} index={index} /> : <NoPlanCard />}
          <QuickCard index={index} />
        </div>
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader icon="calendar" title="Diese Woche" meta={plan ? plan.name : 'Kein aktiver Plan'} />
            <ol className="grid grid-cols-7 gap-1.5">
              {days.map((d, i) => {
                const date = weekDays(now)[i]!;
                const isToday = isSameDay(date, now);
                const done = d.sessions.length > 0;
                const due = d.due.length > 0;
                return (
                  <li key={d.date} className={`flex flex-col items-center gap-1.5 rounded-xl py-2.5 ${isToday ? 'bg-accent/14 ring-1 ring-accent/40' : 'bg-bg/40'}`} aria-current={isToday ? 'date' : undefined}>
                    <span className={`text-[0.68rem] font-semibold ${isToday ? 'text-accent-2' : 'text-faint'}`}>{weekdayShort(date)}</span>
                    <span className="px-display text-lg">{date.getDate()}</span>
                    <span className={`size-1.5 rounded-full ${done ? 'bg-success' : d.pause ? 'bg-warning' : due ? 'bg-accent' : 'bg-line-strong'}`} aria-hidden="true" />
                    <span className="sr-only">{done ? 'trainiert' : d.pause ? PAUSE_LABEL[d.pause.reason] : due ? 'Training geplant' : 'frei'}</span>
                  </li>
                );
              })}
            </ol>
            <p className="mt-4 text-sm text-muted">
              <span className="px-display text-2xl text-text">{stats.completed}</span> erledigt · {stats.planned} geplant
              {stats.pausedDays ? ` · ${stats.pausedDays} Pausentag(e)` : ''}
            </p>
            <p className="mt-1 text-xs text-faint">Ruhetage und Pausen zählen nie negativ.</p>
          </Card>
          <nav aria-label="Trainingsbereiche" className="grid grid-cols-2 gap-2">
            <Tile to="/training/kalender" icon="calendar" label="Kalender" />
            <Tile to="/training/verlauf" icon="history" label="Verlauf" />
            <Tile to="/training/vorlagen" icon="list" label="Vorlagen" />
            <Tile to="/training/programme" icon="bolt" label="Programme" />
            <Tile to="/training/generator" icon="sparkle" label="Generator" />
            <Tile to="/training/tests" icon="target" label="Leistungstests" />
            <Tile to="/uebungen" icon="grid" label="Übungen" />
            <Tile to="/training/live" icon="play" label="Live-Training" />
          </nav>
        </div>
      </div>
    </div>
  );
}

function Tile({ to, icon, label }: { to: string; icon: IconName; label: string }) {
  return (
    <Link to={to} className="px-card flex min-h-16 items-center gap-3 p-3 text-sm font-semibold transition hover:border-accent/50">
      <Icon name={icon} size={20} className="text-accent-2" />
      {label}
    </Link>
  );
}

function ActiveBanner({ session }: { session: Session }) {
  const now = useNow(session.pausedAt === null, 1000);
  const name = session.name;
  const startedMs = activeMs(session, now);
  return (
    <Card className="ring-2 ring-accent/50">
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex size-11 items-center justify-center rounded-xl bg-accent/15 text-accent-2">
          <Icon name="play" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Training läuft: {name}</p>
          <p className="text-sm text-muted">Aktive Zeit bisher {formatClock(startedMs)}</p>
        </div>
        <ButtonLink to="/training/live" variant="primary" icon="play">
          Fortsetzen
        </ButtonLink>
      </div>
    </Card>
  );
}

function TemplateSummary({ tpl, index }: { tpl: WorkoutTemplate; index: Map<string, Exercise> }) {
  const main = tpl.items.filter((i) => i.block === 'main');
  return (
    <div>
      <p className="px-display text-2xl">{tpl.name}</p>
      <p className="mt-1 text-sm text-muted">
        {modeLabel(tpl.mode)} · ca. {estimateMinutes(tpl.items, index, tpl.interval)} min · {main.length} Hauptübungen
      </p>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {main.slice(0, 6).map((i) => (
          <li key={i.id}>
            <Badge tone="muted">{index.get(i.exerciseId)?.name ?? 'Unbekannte Übung'}</Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TodayCard({ today, tplById, index }: { today: ReturnType<typeof dayEntry>; tplById: Map<string, WorkoutTemplate>; index: Map<string, Exercise> }) {
  const [checkin, setCheckin] = useState<WorkoutTemplate | null>(null);
  const open = openDue(today);
  const doneToday = today.sessions.length;
  return (
    <Card className="overflow-hidden">
      <div className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-accent/20 blur-3xl" aria-hidden="true" />
      <CardHeader icon="training" title="Heute" meta={doneToday ? `${doneToday} Einheit(en) heute dokumentiert` : undefined} />
      {today.pause ? (
        <EmptyState icon="moon" title={`${PAUSE_LABEL[today.pause.reason]} eingetragen`}>
          Heute ist kein Training geplant. Gute Erholung! Die Pause kannst du im Kalender ändern.
        </EmptyState>
      ) : open.length === 0 ? (
        <EmptyState icon="check" title={doneToday ? 'Für heute ist alles erledigt' : 'Heute ist ein Ruhetag'}>
          {doneToday ? 'Stark! Erholung gehört zum Training.' : 'Erholung ist Teil des Plans. Wenn du magst: Quick Training oder Mobility.'}
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-5">
          {open.map((d) => {
            const tpl = tplById.get(d.templateId);
            if (!tpl) return null;
            return (
              <div key={d.templateId} className="flex flex-col gap-3">
                {d.source !== 'plan' && <Badge tone="muted">{d.source === 'moved' ? 'Verschoben auf heute' : 'Zusätzlich geplant'}</Badge>}
                <TemplateSummary tpl={tpl} index={index} />
                <div className="flex flex-wrap gap-2">
                  <Button icon="play" onClick={() => setCheckin(tpl)}>
                    Training starten
                  </Button>
                  <ButtonLink to={`/training/vorlagen/${tpl.id}`} icon="edit">
                    Ansehen & anpassen
                  </ButtonLink>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {checkin && <CheckinDialog tpl={checkin} index={index} planned date={today.date} onClose={() => setCheckin(null)} />}
    </Card>
  );
}

function NoPlanCard() {
  const profile = useProfile();
  const toast = useToast();
  const [draft, setDraft] = useState<PlanDraft | null>(null);
  const index = useExerciseIndex();
  if (!profile || !index) return null;
  const create = () => setDraft(generateStarterPlan(profile, new Date()));
  const apply = async () => {
    if (!draft) return;
    try {
      await applyPlanDraft(draft.plan, draft.templates);
      toast('Startplan gespeichert.', 'success');
      setDraft(null);
    } catch {
      toast('Plan konnte nicht gespeichert werden.', 'error');
    }
  };
  return (
    <Card className="overflow-hidden">
      <div className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-accent/20 blur-3xl" aria-hidden="true" />
      <CardHeader icon="training" title="Dein Startplan" />
      {!draft ? (
        <>
          <p className="text-sm text-muted">
            Aus deinem Profil ({profile.sessionsPerWeek}× pro Woche, ca. {profile.sessionMinutes} min, deine Ausrüstung und Ausgangswerte) wird ein persönlicher Wochenplan erstellt. Du siehst ihn vor dem Speichern.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button icon="sparkle" onClick={create}>
              Startplan erstellen
            </Button>
            <ButtonLink to="/training/programme" icon="bolt">
              Programm wählen
            </ButtonLink>
          </div>
        </>
      ) : (
        <PlanPreview draft={draft} index={index} onApply={() => void apply()} onCancel={() => setDraft(null)} onRegenerate={create} />
      )}
    </Card>
  );
}

const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

export function PlanPreview({ draft, index, onApply, onCancel, onRegenerate }: { draft: { plan: Plan; templates: WorkoutTemplate[]; notes: string[] }; index: Map<string, Exercise>; onApply: () => void; onCancel: () => void; onRegenerate?: () => void }) {
  const byId = new Map(draft.templates.map((t) => [t.id, t]));
  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col gap-1.5">
        {draft.plan.days.map((id, i) => {
          const t = id ? byId.get(id) : null;
          return (
            <li key={i} className="flex items-center gap-3 rounded-xl bg-bg/40 px-3 py-2 text-sm">
              <span className="w-24 shrink-0 text-faint">{WEEKDAYS[i]}</span>
              {t ? (
                <span className="font-medium">
                  {t.name} <span className="text-faint">· ca. {estimateMinutes(t.items, index, t.interval)} min</span>
                </span>
              ) : (
                <span className="text-faint">Ruhetag</span>
              )}
            </li>
          );
        })}
      </ol>
      {draft.templates.map((t) => (
        <details key={t.id} className="rounded-xl border border-line bg-bg/40 p-3 text-sm">
          <summary className="min-h-11 cursor-pointer content-center font-semibold">{t.name} – Übungen ansehen</summary>
          <ul className="mt-2 flex flex-col gap-1 text-muted">
            {t.items.map((i) => (
              <li key={i.id}>
                {i.block === 'main' ? '' : i.block === 'warmup' ? 'Aufwärmen: ' : 'Cooldown: '}
                {index.get(i.exerciseId)?.name} – {i.sets} × {i.reps ? `${i.reps[0]}–${i.reps[1]} Wdh.` : `${i.seconds} s`}
              </li>
            ))}
          </ul>
        </details>
      ))}
      {draft.notes.length > 0 && (
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-muted">
          {draft.notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        <Button icon="check" onClick={onApply}>
          Plan übernehmen
        </Button>
        {onRegenerate && (
          <Button variant="secondary" icon="swap" onClick={onRegenerate}>
            Neu erstellen
          </Button>
        )}
        <Button variant="ghost" onClick={onCancel}>
          Abbrechen
        </Button>
      </div>
    </div>
  );
}

function QuickCard({ index }: { index: Map<string, Exercise> }) {
  const profile = useProfile();
  const equipment = useEquipment();
  const start = useStartTraining();
  if (!profile) return null;
  const levels = estimateLevels(profile.baseline);
  const go = (p: (typeof QUICK_PRESETS)[number]) => {
    const tpl = generateWorkout({ focus: p.focus, minutes: p.minutes, mode: p.focus === 'mobility' ? 'mobility' : 'quick', equipment, levels, seed: `${p.id}:${dayKey(new Date())}`, name: `Quick · ${p.label}`, now: new Date() });
    void start({ template: { ...tpl, id: `quick-${p.id}` }, index });
  };
  return (
    <Card>
      <CardHeader icon="bolt" title="Quick Training" meta="Kurze Einheit, sofort startklar – mit deiner Ausrüstung" />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {QUICK_PRESETS.map((p) => (
          <Button key={p.id} variant="secondary" icon="play" className="justify-start" onClick={() => go(p)}>
            {p.label}
          </Button>
        ))}
        <Button variant="ghost" icon="plus" className="justify-start" onClick={() => void start({ empty: { mode: 'free', name: 'Freies Training' } })}>
          Freies Training
        </Button>
      </div>
      <p className="mt-3 text-xs text-faint">Quick Trainings werden spontan erzeugt und nicht als Vorlage gespeichert. Für Reisen ohne Geräte: Generator → Travel Mode.</p>
    </Card>
  );
}
