import type { ReactNode } from 'react';
import { Badge, Card, CardHeader, EmptyState } from '@/ui/Card';
import type { IconName } from '@/ui/Icon';
import { ProgressRing } from '@/ui/Progress';
import { Link } from 'react-router';
import { ButtonLink } from '@/ui/Button';
import { useActivePlan, useActiveSession, useCalendarEvents, useCompletedSessions, useTemplates } from '@/db/trainingHooks';
import { useDiary, useHealthDays, useSleepNights } from '@/db/healthHooks';
import { fmtHm, recovery } from '@/modules/health/analysis';
import { dayEntry, openDue, weekStreak } from '@/modules/training/calendar';
import { summarize } from '@/modules/training/session';
import { useMeals } from '@/db/nutritionHooks';
import { MEAL_SLOTS } from '@/validation/nutrition';
import { dayKey, estimateCurrentAge, isSameDay, weekDays, weekdayShort } from '@/core/dates';
import { labelOf, TRAINING_GOALS, GOAL_PRIORITIES, type Profile } from '@/validation/profile';
import type { Settings } from '@/validation/settings';
import { levelForXp, nextRank, rankForLevel } from '@/modules/rpg/progression';
import { PRIORITY_RANK } from '@/modules/profile/ProfileFields';

export interface WidgetContext {
  profile: Profile;
  settings: Settings;
  now: Date;
  /** Sum of the XP ledger (V5) – derived from documented training only. */
  totalXp: number;
}

export interface WidgetDefinition {
  id: string;
  title: string;
  icon: IconName;
  /** Grid width on large screens. */
  span: 1 | 2;
  render: (ctx: WidgetContext) => ReactNode;
}

const WidgetSkeleton = () => <div className="min-h-40 animate-pulse rounded-3xl bg-surface/60" aria-busy="true" aria-label="Lädt" />;

function NextTraining({ profile, now }: WidgetContext) {
  const plan = useActivePlan();
  const templates = useTemplates();
  const events = useCalendarEvents();
  const sessions = useCompletedSessions();
  const active = useActiveSession();
  if (plan === undefined || !templates || !events || !sessions || active === undefined) return <WidgetSkeleton />;
  const tplName = (id: string) => templates.find((t) => t.id === id)?.name ?? 'Einheit';
  let next: { date: Date; templateId: string } | null = null;
  for (let i = 0; i < 14 && !next; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12);
    const due = openDue(dayEntry(d, plan, events, sessions))[0];
    if (due) next = { date: d, templateId: due.templateId };
  }
  return (
    <Card className="overflow-hidden">
      <div className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-accent/20 blur-3xl" aria-hidden="true" />
      <CardHeader icon="training" title="Nächstes Training" />
      {active ? (
        <div className="flex flex-col gap-3">
          <p className="px-display text-3xl">{active.name}</p>
          <p className="text-sm text-muted">Läuft gerade.</p>
          <ButtonLink to="/training/live" variant="primary" icon="play">
            Weiter trainieren
          </ButtonLink>
        </div>
      ) : !plan ? (
        <EmptyState icon="calendar" title="Noch kein Trainingsplan eingerichtet">
          Erstelle deinen Startplan im Bereich Training – passend zu Ausrüstung und Zeit.
        </EmptyState>
      ) : next ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted">{isSameDay(next.date, now) ? 'Heute' : new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }).format(next.date)}</p>
          <p className="px-display text-3xl">{tplName(next.templateId)}</p>
          <ButtonLink to="/training" variant="primary" icon="training">
            Zum Training
          </ButtonLink>
        </div>
      ) : (
        <EmptyState icon="moon" title="In den nächsten 14 Tagen nichts geplant">
          Pause oder Ruhephase – das ist in Ordnung.
        </EmptyState>
      )}
      <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted">
        <Badge tone="muted">Ziel: {profile.sessionsPerWeek}× pro Woche</Badge>
        <Badge tone="muted">ca. {profile.sessionMinutes} min</Badge>
      </div>
    </Card>
  );
}

function WeekOverview({ profile, now }: WidgetContext) {
  const plan = useActivePlan();
  const events = useCalendarEvents();
  const sessions = useCompletedSessions();
  if (plan === undefined || !events || !sessions) return <WidgetSkeleton />;
  const days = weekDays(now);
  const entries = days.map((d) => dayEntry(d, plan, events, sessions));
  const done = entries.reduce((n, e) => n + e.sessions.length, 0);
  const planned = plan ? entries.reduce((n, e) => n + e.due.length, 0) : profile.sessionsPerWeek;
  return (
    <Card>
      <CardHeader icon="calendar" title="Diese Woche" meta="Dokumentierte Einheiten" />
      <ol className="grid grid-cols-7 gap-1.5">
        {days.map((d, i) => {
          const today = isSameDay(d, now);
          const e = entries[i]!;
          const dot = e.sessions.length ? 'bg-success' : e.pause ? 'bg-warning' : e.due.length ? 'bg-accent' : 'bg-line-strong';
          return (
            <li key={d.toISOString()} className={`flex flex-col items-center gap-1.5 rounded-xl py-2.5 ${today ? 'bg-accent/14 ring-1 ring-accent/40' : 'bg-bg/40'}`} aria-current={today ? 'date' : undefined}>
              <span className={`text-[0.68rem] font-semibold ${today ? 'text-accent-2' : 'text-faint'}`}>{weekdayShort(d)}</span>
              <span className="px-display text-lg">{d.getDate()}</span>
              <span className={`size-1.5 rounded-full ${dot}`} aria-hidden="true" />
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-sm text-muted">
        <span className="px-display text-2xl text-text">{done}</span> / {planned} Einheiten{plan ? ' geplant' : ' (Wochenziel)'}
      </p>
    </Card>
  );
}

function RankWidget({ totalXp }: WidgetContext) {
  const state = levelForXp(totalXp);
  const rank = rankForLevel(state.level);
  const upcoming = nextRank(state.level);
  return (
    <Card>
      <CardHeader icon="trophy" title="Rang & Level" meta="Spielerischer Fortschritt – keine Leistungsbewertung" />
      <div className="flex items-center gap-5">
        <ProgressRing value={state.progress} label={`Level ${state.level}, ${Math.round(state.progress * 100)} % bis zum nächsten Level`}>
          <span className="px-eyebrow !text-[0.6rem]">Level</span>
          <span className="px-display text-3xl">{state.level}</span>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <p className="px-display text-3xl tracking-wide">{rank.name}</p>
          <p className="mt-1 text-sm text-muted">
            {state.xpIntoLevel} / {state.xpForNext} XP
          </p>
          {upcoming && <p className="mt-1 text-xs text-faint">Nächster Rang: {upcoming.name} ab Level {upcoming.minLevel}</p>}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-faint">XP nur für dokumentiertes Training, Rekorde, Missionen und Skills – Pausen kosten nichts.</p>
        <ButtonLink to="/rpg" variant="ghost" className="!min-h-10 !px-3 text-xs">
          Zum Charakter
        </ButtonLink>
      </div>
    </Card>
  );
}

function StreakWidget({ profile, now }: WidgetContext) {
  const plan = useActivePlan();
  const events = useCalendarEvents();
  const sessions = useCompletedSessions();
  if (plan === undefined || !events || !sessions) return <WidgetSkeleton />;
  const streak = weekStreak(now, plan, events, sessions, profile.sessionsPerWeek);
  return (
    <Card>
      <CardHeader icon="flame" title="Trainingsserie" />
      <p>
        <span className="px-display text-5xl">{streak}</span>
        <span className="ml-2 text-sm text-muted">{streak === 1 ? 'Woche' : 'Wochen'} in Folge</span>
      </p>
      <p className="mt-3 text-xs text-faint">Zählt Wochen, in denen du deine geplante Routine erreichst. Wochen mit eingetragener Pause (Krankheit, Urlaub) unterbrechen die Serie nicht.</p>
    </Card>
  );
}

function GoalsWidget({ profile }: WidgetContext) {
  const goals = [...profile.goals].sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  return (
    <Card>
      <CardHeader icon="target" title="Trainingsziele" action={<ButtonLink to="/profil" variant="ghost" className="!min-h-10 !px-3 text-xs">Bearbeiten</ButtonLink>} />
      {goals.length === 0 ? (
        <EmptyState icon="target" title="Noch keine Ziele gewählt">
          Lege im Profil fest, woran du arbeiten möchtest.
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-2">
          {goals.slice(0, 6).map((g) => (
            <li key={g.id} className="flex items-center justify-between gap-3 rounded-xl bg-bg/40 px-3 py-2.5 text-sm">
              <span>{labelOf(TRAINING_GOALS, g.id)}</span>
              <Badge tone={g.priority === 'high' ? 'accent' : 'muted'}>{labelOf(GOAL_PRIORITIES, g.priority)}</Badge>
            </li>
          ))}
          {goals.length > 6 && <li className="text-xs text-faint">+ {goals.length - 6} weitere</li>}
        </ul>
      )}
    </Card>
  );
}

function BaselineWidget({ profile }: WidgetContext) {
  const items: { label: string; value: number | null; unit: string }[] = [
    { label: 'Liegestütze', value: profile.baseline.pushUps, unit: 'Wdh.' },
    { label: 'Klimmzüge', value: profile.baseline.pullUps, unit: 'Wdh.' },
    { label: 'Plank', value: profile.baseline.plankSeconds, unit: 'Sek.' },
  ];
  return (
    <Card>
      <CardHeader icon="bolt" title="Ausgangswerte" meta="Selbst angegeben – keine Rekorde" />
      <dl className="grid grid-cols-3 gap-2">
        {items.map((i) => (
          <div key={i.label} className="rounded-xl bg-bg/40 p-3">
            <dt className="text-[0.7rem] text-faint">{i.label}</dt>
            <dd className="mt-1">
              {i.value === null ? (
                <span className="text-sm text-faint">nicht angegeben</span>
              ) : (
                <>
                  <span className="px-display text-3xl">{i.value}</span>
                  <span className="ml-1 text-xs text-muted">{i.unit}</span>
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-faint">
        Deine echten Bestwerte findest du unter{' '}
        <Link to="/analyse/rekorde" className="text-accent-2">
          Analyse → Rekorde
        </Link>
        .
      </p>
    </Card>
  );
}

function RecentWidget() {
  const sessions = useCompletedSessions();
  if (!sessions) return <WidgetSkeleton />;
  return (
    <Card>
      <CardHeader icon="analysis" title="Letzte Einheiten" action={sessions.length ? <ButtonLink to="/training/verlauf" variant="ghost" className="!min-h-10 !px-3 text-xs">Verlauf</ButtonLink> : undefined} />
      {sessions.length === 0 ? (
        <EmptyState icon="training" title="Noch keine Trainingseinheiten">
          Abgeschlossene Trainings erscheinen hier automatisch.
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-2">
          {sessions.slice(0, 4).map((s) => {
            const sum = summarize(s);
            return (
              <li key={s.id}>
                <Link to={`/training/einheit/${s.id}`} className="flex min-h-11 items-center gap-3 rounded-xl bg-bg/40 px-3 py-2 text-sm hover:bg-surface-2">
                  <span className="min-w-0 flex-1 truncate font-medium">{s.name}</span>
                  <span className="text-xs text-muted">
                    {new Date(s.startedAt).toLocaleDateString('de-DE')} · {sum.setsDone} Sätze
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function HealthWidget({ profile, now }: WidgetContext) {
  const days = useHealthDays();
  const nights = useSleepNights();
  const diary = useDiary();
  const sessions = useCompletedSessions();
  if (!days || !nights || !diary || !sessions) return <WidgetSkeleton />;
  const lastNight = nights.at(-1) ?? null;
  if (!lastNight && days.length === 0 && diary.length === 0)
    return (
      <Card>
        <CardHeader icon="heart" title="Gesundheit & Regeneration" />
        <EmptyState icon="moon" title="Keine Gesundheitsdaten vorhanden">
          Importiere Apple Health oder trag Schlaf und Tagebuch ein. Fehlende Werte werden nie als 0 angezeigt.
        </EmptyState>
        <ButtonLink to="/gesundheit" variant="ghost" className="mt-2 !min-h-10 !px-3 text-xs">
          Zum Health Center
        </ButtonLink>
      </Card>
    );
  const r = recovery({ days, nights, diary, sessions, age: estimateCurrentAge(profile.age, profile.ageRecordedAt, now), now });
  return (
    <Card>
      <CardHeader icon="heart" title="Gesundheit & Regeneration" action={<ButtonLink to="/gesundheit" variant="ghost" className="!min-h-10 !px-3 text-xs">Öffnen</ButtonLink>} />
      <p className="px-display text-3xl">{r.status}</p>
      <p className="mt-1 text-sm text-muted">{lastNight ? `Letzte Nacht: ${fmtHm(lastNight.asleepMin)} (${new Date(`${lastNight.date}T12:00:00`).toLocaleDateString('de-DE')})` : 'Noch keine Nacht erfasst.'}</p>
      <p className="mt-3 text-xs text-faint">Grobe Einschätzung gegen deine eigenen Werte – keine Diagnose.</p>
    </Card>
  );
}

function NutritionWidget({ now }: WidgetContext) {
  const today = dayKey(now);
  const meals = useMeals(today, today);
  return (
    <Card>
      <CardHeader icon="food" title="Ernährungsplanung" meta="Heute" action={<ButtonLink to="/ernaehrung" variant="ghost" className="!min-h-10 !px-3 text-xs">Öffnen</ButtonLink>} />
      {!meals ? null : meals.length === 0 ? (
        <EmptyState icon="food" title="Heute keine Mahlzeiten geplant">
          Planen ist freiwillig. Ideen findest du im Kochbuch.
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-1.5 text-sm">
          {MEAL_SLOTS.flatMap((s) => meals.filter((m) => m.slot === s.id).map((m) => (
            <li key={m.id} className="flex gap-2">
              <span className="w-24 shrink-0 text-muted">{s.label}</span>
              <span className="min-w-0 flex-1 font-medium break-words">{m.title}</span>
            </li>
          )))}
        </ul>
      )}
    </Card>
  );
}

function CoachWidget({ settings }: WidgetContext) {
  return (
    <Card>
      <CardHeader icon="coach" title={settings.coachName} meta="Wird nur auf deine Anfrage aktiv" />
      <p className="text-sm text-muted">Regelbasierter Offline Coach und optionale lokale PC-KI über Ollama – geplant für V8.</p>
      <ButtonLink to="/coach" className="mt-4 w-full" iconRight="chevronRight">
        Zum Coach-Bereich
      </ButtonLink>
    </Card>
  );
}

export const WIDGETS: readonly WidgetDefinition[] = [
  { id: 'next-training', title: 'Nächstes Training', icon: 'training', span: 2, render: (c) => <NextTraining {...c} /> },
  { id: 'week', title: 'Diese Woche', icon: 'calendar', span: 1, render: (c) => <WeekOverview {...c} /> },
  { id: 'rank', title: 'Rang & Level', icon: 'trophy', span: 1, render: (c) => <RankWidget {...c} /> },
  { id: 'goals', title: 'Trainingsziele', icon: 'target', span: 1, render: (c) => <GoalsWidget {...c} /> },
  { id: 'baseline', title: 'Ausgangswerte', icon: 'bolt', span: 1, render: (c) => <BaselineWidget {...c} /> },
  { id: 'streak', title: 'Trainingsserie', icon: 'flame', span: 1, render: (c) => <StreakWidget {...c} /> },
  { id: 'recent', title: 'Letzte Einheiten', icon: 'analysis', span: 1, render: () => <RecentWidget /> },
  { id: 'health', title: 'Gesundheit & Regeneration', icon: 'heart', span: 1, render: (c) => <HealthWidget {...c} /> },
  { id: 'nutrition', title: 'Ernährungsplanung', icon: 'food', span: 1, render: (c) => <NutritionWidget {...c} /> },
  { id: 'coach', title: 'Coach', icon: 'coach', span: 1, render: (c) => <CoachWidget {...c} /> },
];

export const WIDGET_IDS = WIDGETS.map((w) => w.id);
export const widgetById = (id: string) => WIDGETS.find((w) => w.id === id);
