import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { dayKey } from '@/core/dates';
import { useCompletedSessions, useTestResults } from '@/db/trainingHooks';
import { useExerciseIndex } from '@/db/exerciseHooks';
import { useGoals, useManualRecords, useStatsLayout, useTracks } from '@/db/performanceHooks';
import { saveStatsLayout, DEFAULT_STATS_LAYOUT } from '@/db/performanceRepository';
import { STAT_CARDS, type Goal, type ManualRecord, type StatCardId, type StatsLayout } from '@/validation/performance';
import type { Exercise, Session, TestResult } from '@/validation/training';
import { Button, IconButton } from '@/ui/Button';
import { Card, CardHeader, EmptyState } from '@/ui/Card';
import { BarChart, Heatmap, HBars, MiniRing } from '@/ui/charts';
import { Dialog } from '@/ui/Dialog';
import { Segmented, Switch } from '@/ui/Form';
import { Icon, type IconName } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { exercisesByCategory, heatmap, loadSeries, muscleDistribution, outdoorStats, overview, PERIODS, rangeFor, series, type Period, type Range, type SeriesMetric } from '../stats';
import { computeRecords, formatRecord, recentRecords, type RecordBook } from '../records';
import { goalProgress } from '../goals';
import { gapFor, trackStats } from '../gps';
import { Loading, Stat, fmtHold, fmtMin } from './common';

const LINKS: { to: string; icon: IconName; label: string }[] = [
  { to: '/analyse/rekorde', icon: 'trophy', label: 'Rekorde' },
  { to: '/analyse/ziele', icon: 'target', label: 'Ziele' },
  { to: '/analyse/rueckblick', icon: 'sparkle', label: 'Rückblick' },
  { to: '/analyse/strecken', icon: 'map', label: 'Strecken & GPS' },
  { to: '/analyse/export', icon: 'download', label: 'Export & Bericht' },
  { to: '/training/kalender', icon: 'calendar', label: 'Kalender' },
];

export function AnalysePage() {
  const sessions = useCompletedSessions();
  const index = useExerciseIndex();
  const tracks = useTracks();
  const layout = useStatsLayout();
  const goals = useGoals();
  const manual = useManualRecords();
  const tests = useTestResults();
  const [period, setPeriod] = useState<Period>('30');
  const [custom, setCustom] = useState(() => ({ from: dayKey(new Date(Date.now() - 29 * 86_400_000)), to: dayKey(new Date()) }));
  const [editing, setEditing] = useState(false);
  const [now] = useState(() => new Date());
  const range = useMemo(() => rangeFor(period, now, custom), [period, now, custom]);
  const book = useMemo(() => (sessions ? computeRecords(sessions) : null), [sessions]);
  const trackKm = useMemo(() => (tracks ?? []).filter((t) => !t.recording).map((t) => ({ date: dayKey(new Date(t.startedAt)), km: trackStats(t.points, gapFor(t.source)).distanceKm, sessionId: t.sessionId })), [tracks]);

  if (!sessions || !index || !tracks || !layout || !goals || !manual || !tests || !book) return <Loading />;

  const ctx: CardCtx = { sessions, index, range, book, trackKm, goals, manual, tests, now };
  const visible = layout.order.filter((id) => !layout.hidden.includes(id));

  return (
    <div>
      <PageHeader
        eyebrow="Performance Center"
        title="Analyse"
        action={
          <Button variant="secondary" icon="sliders" onClick={() => setEditing(true)}>
            Anpassen
          </Button>
        }
      >
        Auswertung deiner dokumentierten Einheiten. „–“ heißt: nicht erfasst – es wird nichts geschätzt.
      </PageHeader>

      <nav aria-label="Bereiche der Analyse" className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {LINKS.map((l) => (
          <Link key={l.to} to={l.to} className="px-card flex min-h-14 items-center gap-3 px-4 py-3 text-sm font-semibold transition hover:border-accent/50">
            <Icon name={l.icon} size={20} className="shrink-0 text-accent-2" />
            <span className="min-w-0">{l.label}</span>
          </Link>
        ))}
      </nav>

      <Card className="mb-4">
        <Segmented label="Zeitraum" options={PERIODS} value={period} onChange={setPeriod} />
        {period === 'custom' && (
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Von
              <input type="date" value={custom.from} max={custom.to} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-3 text-text" />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Bis
              <input type="date" value={custom.to} min={custom.from} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-3 text-text" />
            </label>
          </div>
        )}
      </Card>

      {sessions.length === 0 ? (
        <EmptyState icon="analysis" title="Noch keine abgeschlossenen Einheiten">
          Sobald du trainierst oder eine Einheit nachträgst, erscheinen hier Auswertungen.
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {visible.map((id) => (
            <div key={id} className={`min-w-0 ${id === 'overview' || id === 'heatmap' || id === 'trend' ? 'lg:col-span-2' : ''}`}>
              <StatCard id={id} ctx={ctx} />
            </div>
          ))}
        </div>
      )}
      {editing && <LayoutDialog layout={layout} onClose={() => setEditing(false)} />}
    </div>
  );
}

interface CardCtx {
  sessions: Session[];
  index: Map<string, Exercise>;
  range: Range;
  book: RecordBook;
  trackKm: { date: string; km: number; sessionId: string | null }[];
  goals: Goal[];
  manual: ManualRecord[];
  tests: TestResult[];
  now: Date;
}

function StatCard({ id, ctx }: { id: StatCardId; ctx: CardCtx }) {
  switch (id) {
    case 'overview':
      return <OverviewCard ctx={ctx} />;
    case 'trend':
      return <TrendCard ctx={ctx} />;
    case 'muscles':
      return <MusclesCard ctx={ctx} />;
    case 'skills':
      return <SkillsCard ctx={ctx} />;
    case 'outdoor':
      return <OutdoorCard ctx={ctx} />;
    case 'load':
      return <LoadCard ctx={ctx} />;
    case 'heatmap':
      return (
        <Card>
          <CardHeader icon="calendar" title="Trainingstage" meta="Letzte 12 Monate – unabhängig vom Zeitraum" />
          <Heatmap weeks={heatmap(ctx.sessions, ctx.now)} title="Trainingstage der letzten 12 Monate" />
        </Card>
      );
    case 'records':
      return <RecordsCard ctx={ctx} />;
    case 'goals':
      return <GoalsCard ctx={ctx} />;
    case 'xp':
      return (
        <Card>
          <CardHeader icon="trophy" title="XP" />
          <p className="text-sm text-muted">XP, Level und Missionen kommen mit V5 (RPG-System). Bis dahin werden keine Punkte angezeigt oder erfunden.</p>
        </Card>
      );
  }
}

function OverviewCard({ ctx }: { ctx: CardCtx }) {
  const o = overview(ctx.sessions, ctx.range);
  return (
    <Card>
      <CardHeader icon="analysis" title="Übersicht" meta={o.logged ? `${o.logged} davon nachgetragen` : undefined} />
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Einheiten" value={String(o.sessions)} />
        <Stat label="Trainingszeit" value={fmtMin(o.minutes)} />
        <Stat label="Pro Woche" value={o.perWeek === null ? '–' : o.perWeek.toLocaleString('de-DE')} />
        <Stat label="Trainingstage" value={String(o.activeDays)} />
        <Stat label="Sätze" value={String(o.sets)} />
        <Stat label="Wiederholungen" value={o.reps === null ? '–' : o.reps.toLocaleString('de-DE')} />
        <Stat label="Haltezeit" value={fmtHold(o.holdSec)} />
        <Stat label="Volumen (Zusatzgewicht)" value={o.volumeKg === null ? '–' : `${o.volumeKg.toLocaleString('de-DE')} kg`} />
      </dl>
      {o.perWeek === null && o.sessions > 0 && <p className="mt-3 text-xs text-faint">„Pro Woche“ erst ab einem Zeitraum von 7 Tagen.</p>}
    </Card>
  );
}

const METRICS: { id: SeriesMetric; label: string; unit: string }[] = [
  { id: 'minutes', label: 'Minuten', unit: 'min' },
  { id: 'sessions', label: 'Einheiten', unit: '' },
  { id: 'sets', label: 'Sätze', unit: '' },
];

function TrendCard({ ctx }: { ctx: CardCtx }) {
  const [metric, setMetric] = useState<SeriesMetric>('minutes');
  const m = METRICS.find((x) => x.id === metric)!;
  return (
    <Card>
      <CardHeader icon="analysis" title="Verlauf" />
      <div className="mb-3 max-w-sm">
        <Segmented label="Kennzahl" options={METRICS} value={metric} onChange={setMetric} />
      </div>
      <BarChart data={series(ctx.sessions, ctx.range, metric)} title={`Verlauf: ${m.label}`} unit={m.unit} />
    </Card>
  );
}

function MusclesCard({ ctx }: { ctx: CardCtx }) {
  const d = muscleDistribution(ctx.sessions, ctx.range, ctx.index);
  return (
    <Card>
      <CardHeader icon="target" title="Muskelgruppen" meta="Erledigte Sätze je Hauptmuskel" />
      {d.length ? <HBars data={d.map((x) => ({ label: x.label, value: x.sets }))} title="Sätze je Muskelgruppe" unit="Sätze" /> : <Empty />}
    </Card>
  );
}

function SkillsCard({ ctx }: { ctx: CardCtx }) {
  const d = exercisesByCategory(ctx.sessions, ctx.range, ctx.index, 'skills');
  return (
    <Card>
      <CardHeader icon="sparkle" title="Skills" meta="Handstand, Planche, Lever, Muscle-up …" />
      {d.length ? (
        <ul className="flex flex-col gap-1.5 text-sm">
          {d.slice(0, 6).map((x) => (
            <li key={x.exerciseId} className="flex flex-wrap items-center gap-x-3 rounded-xl bg-bg/40 px-3 py-2">
              <Link to={`/uebungen/${x.exerciseId}`} className="min-w-0 flex-1 font-medium hover:text-accent-2">
                {x.name}
              </Link>
              <span className="text-xs text-muted">
                {x.sets} Sätze · bestes: {x.bestHoldSec !== null ? `${x.bestHoldSec} s` : x.bestReps !== null ? `${x.bestReps} Wdh.` : '–'}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty text="Keine Skill-Übungen in diesem Zeitraum." />
      )}
    </Card>
  );
}

function OutdoorCard({ ctx }: { ctx: CardCtx }) {
  const o = outdoorStats(ctx.sessions, ctx.range, ctx.index, ctx.trackKm);
  return (
    <Card>
      <CardHeader icon="map" title="Outdoor & Ausdauer" />
      <dl className="grid grid-cols-3 gap-3">
        <Stat label="Einheiten" value={String(o.sessions)} />
        <Stat label="Zeit" value={fmtMin(o.minutes)} />
        <Stat label="Strecke" value={o.distanceKm === null ? '–' : `${o.distanceKm.toLocaleString('de-DE')} km`} />
      </dl>
      <p className="mt-3 text-xs text-faint">Strecke aus eingetragenen km und GPS-/GPX-Strecken (ohne Doppelzählung).</p>
    </Card>
  );
}

function LoadCard({ ctx }: { ctx: CardCtx }) {
  const d = loadSeries(ctx.sessions, ctx.range);
  const known = d.some((p) => p.value !== null && p.value > 0);
  return (
    <Card>
      <CardHeader icon="bolt" title="Belastung" meta="Ø RPE × Minuten (Session-RPE)" />
      {known ? <BarChart data={d} title="Belastung" unit="AU" height={130} /> : <Empty text="Nur berechenbar, wenn du im Training RPE einträgst (unter „RPE, RIR, Tempo …“)." />}
      <p className="mt-2 text-xs text-faint">Ein Richtwert für deine eigene Steuerung – keine medizinische Aussage.</p>
    </Card>
  );
}

function RecordsCard({ ctx }: { ctx: CardCtx }) {
  const list = recentRecords(ctx.book, 5);
  return (
    <Card>
      <CardHeader icon="trophy" title="Neueste Rekorde" action={<Link to="/analyse/rekorde" className="text-sm font-semibold text-accent-2">Alle</Link>} />
      {list.length ? (
        <ul className="flex flex-col gap-1.5 text-sm">
          {list.map((e) => (
            <li key={`${e.exerciseId}-${e.kind}-${e.at}`} className="flex flex-wrap items-center gap-x-3 rounded-xl bg-bg/40 px-3 py-2">
              <span className="min-w-0 flex-1 font-medium">{e.exerciseName}</span>
              <span className="text-xs text-muted">
                {formatRecord(e.kind, e.value, e.reps)} · {new Date(`${e.date}T12:00:00`).toLocaleDateString('de-DE')}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty text="Noch kein Rekord verbessert – der erste Wert einer Übung zählt als Startwert." />
      )}
    </Card>
  );
}

function GoalsCard({ ctx }: { ctx: CardCtx }) {
  const active = ctx.goals.filter((g) => g.status === 'active').slice(0, 4);
  return (
    <Card>
      <CardHeader icon="target" title="Ziele" action={<Link to="/analyse/ziele" className="text-sm font-semibold text-accent-2">Alle</Link>} />
      {active.length ? (
        <ul className="flex flex-col gap-2">
          {active.map((g) => {
            const p = goalProgress(g, { book: ctx.book, manual: ctx.manual, sessions: ctx.sessions, tests: ctx.tests, now: ctx.now });
            return (
              <li key={g.id} className="flex items-center gap-3 rounded-xl bg-bg/40 px-3 py-2">
                <MiniRing percent={p.percent} label={p.percent === null ? 'Noch keine Daten' : `${p.percent} Prozent`} />
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block font-medium">{g.title}</span>
                  <span className="block text-xs text-muted">{p.current === null ? 'noch keine Daten' : `${p.current.toLocaleString('de-DE')} / ${g.target?.toLocaleString('de-DE') ?? '–'} ${p.unit}`}</span>
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty text="Noch keine aktiven Ziele." />
      )}
    </Card>
  );
}

function Empty({ text = 'Keine Daten in diesem Zeitraum.' }: { text?: ReactNode }) {
  return <p className="text-sm text-faint">{text}</p>;
}

function LayoutDialog({ layout, onClose }: { layout: StatsLayout; onClose: () => void }) {
  const [draft, setDraft] = useState(layout);
  const toast = useToast();
  const move = (i: number, d: -1 | 1) => {
    const order = [...draft.order];
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j]!, order[i]!];
    setDraft({ ...draft, order });
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title="Analyse anpassen"
      footer={
        <>
          <Button variant="ghost" onClick={() => setDraft(DEFAULT_STATS_LAYOUT)}>
            Standard
          </Button>
          <Button
            icon="check"
            onClick={() =>
              void saveStatsLayout(draft)
                .then(onClose)
                .catch(() => toast('Speichern fehlgeschlagen.', 'error'))
            }
          >
            Speichern
          </Button>
        </>
      }
    >
      <ul className="flex flex-col gap-2">
        {draft.order.map((id, i) => {
          const label = STAT_CARDS.find((c) => c.id === id)?.label ?? id;
          const shown = !draft.hidden.includes(id);
          return (
            <li key={id} className="flex items-center gap-1 rounded-xl border border-line px-3 py-1">
              <div className="min-w-0 flex-1">
                <Switch label={label} checked={shown} onChange={(v) => setDraft({ ...draft, hidden: v ? draft.hidden.filter((h) => h !== id) : [...draft.hidden, id] })} />
              </div>
              <IconButton icon="chevronUp" label={`${label} nach oben`} disabled={i === 0} onClick={() => move(i, -1)} />
              <IconButton icon="chevronDown" label={`${label} nach unten`} disabled={i === draft.order.length - 1} onClick={() => move(i, 1)} />
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}
