import type { ReactNode } from 'react';
import { Badge, Card, CardHeader, EmptyState } from '@/ui/Card';
import type { IconName } from '@/ui/Icon';
import { ProgressRing } from '@/ui/Progress';
import { ButtonLink } from '@/ui/Button';
import { isSameDay, weekDays, weekdayShort } from '@/core/dates';
import { labelOf, TRAINING_GOALS, GOAL_PRIORITIES, type Profile } from '@/validation/profile';
import type { Settings } from '@/validation/settings';
import { levelForXp, nextRank, rankForLevel } from '@/modules/rpg/progression';
import { PRIORITY_RANK } from '@/modules/profile/ProfileFields';

export interface WidgetContext {
  profile: Profile;
  settings: Settings;
  now: Date;
  /** Sum of booked XP. No XP transactions exist before V5, so this is 0. */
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

function NextTraining({ profile }: WidgetContext) {
  return (
    <Card className="overflow-hidden">
      <div className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-accent/20 blur-3xl" aria-hidden="true" />
      <CardHeader icon="training" title="Nächstes Training" />
      <EmptyState icon="calendar" title="Noch kein Trainingsplan eingerichtet">
        Dein persönlicher Startplan, das Live-Training und Quick Training kommen mit <strong className="text-text">V2 – Training Engine</strong>.
      </EmptyState>
      <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted">
        <Badge tone="muted">Ziel: {profile.sessionsPerWeek}× pro Woche</Badge>
        <Badge tone="muted">ca. {profile.sessionMinutes} min</Badge>
      </div>
    </Card>
  );
}

function WeekOverview({ profile, now }: WidgetContext) {
  const days = weekDays(now);
  return (
    <Card>
      <CardHeader icon="calendar" title="Diese Woche" meta="Dokumentierte Einheiten" />
      <ol className="grid grid-cols-7 gap-1.5">
        {days.map((d) => {
          const today = isSameDay(d, now);
          return (
            <li key={d.toISOString()} className={`flex flex-col items-center gap-1.5 rounded-xl py-2.5 ${today ? 'bg-accent/14 ring-1 ring-accent/40' : 'bg-bg/40'}`} aria-current={today ? 'date' : undefined}>
              <span className={`text-[0.68rem] font-semibold ${today ? 'text-accent-2' : 'text-faint'}`}>{weekdayShort(d)}</span>
              <span className="px-display text-lg">{d.getDate()}</span>
              <span className="size-1.5 rounded-full bg-line-strong" aria-hidden="true" />
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-sm text-muted">
        <span className="px-display text-2xl text-text">0</span> / {profile.sessionsPerWeek} Einheiten · Trainingsaufzeichnung ab V2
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
      <p className="mt-4 text-xs text-faint">XP gibt es ab V5 ausschließlich für dokumentierte Trainings, Rekorde und geplante Regeneration.</p>
    </Card>
  );
}

function StreakWidget() {
  return (
    <Card>
      <CardHeader icon="flame" title="Trainingsserie" />
      <p>
        <span className="px-display text-5xl">0</span>
        <span className="ml-2 text-sm text-muted">Wochen in Folge</span>
      </p>
      <p className="mt-3 text-xs text-faint">Die Serie zählt Wochen, in denen du deine geplante Routine erreichst. Ruhetage, Krankheit und Pausen werden nie bestraft.</p>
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
      <p className="mt-3 text-xs text-faint">Persönliche Rekorde werden ab V2 aus deinen echten Trainingseinheiten berechnet.</p>
    </Card>
  );
}

function RecentWidget() {
  return (
    <Card>
      <CardHeader icon="analysis" title="Letzte Einheiten" />
      <EmptyState icon="training" title="Noch keine Trainingseinheiten">
        Abgeschlossene Trainings erscheinen hier automatisch – ab V2.
      </EmptyState>
    </Card>
  );
}

function HealthWidget() {
  return (
    <Card>
      <CardHeader icon="heart" title="Gesundheit & Regeneration" />
      <EmptyState icon="moon" title="Keine Gesundheitsdaten vorhanden">
        Apple-Health-Import, Sleep Lab und Regenerationsanalyse folgen mit V6. Fehlende Werte werden nie als 0 angezeigt.
      </EmptyState>
    </Card>
  );
}

function NutritionWidget() {
  return (
    <Card>
      <CardHeader icon="food" title="Ernährungsplanung" />
      <EmptyState icon="food" title="Noch keine Mahlzeiten geplant">
        Kochbuch, Wochenplanung und Einkaufsliste folgen mit V7.
      </EmptyState>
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
  { id: 'streak', title: 'Trainingsserie', icon: 'flame', span: 1, render: () => <StreakWidget /> },
  { id: 'recent', title: 'Letzte Einheiten', icon: 'analysis', span: 1, render: () => <RecentWidget /> },
  { id: 'health', title: 'Gesundheit & Regeneration', icon: 'heart', span: 1, render: () => <HealthWidget /> },
  { id: 'nutrition', title: 'Ernährungsplanung', icon: 'food', span: 1, render: () => <NutritionWidget /> },
  { id: 'coach', title: 'Coach', icon: 'coach', span: 1, render: (c) => <CoachWidget {...c} /> },
];

export const WIDGET_IDS = WIDGETS.map((w) => w.id);
export const widgetById = (id: string) => WIDGETS.find((w) => w.id === id);
