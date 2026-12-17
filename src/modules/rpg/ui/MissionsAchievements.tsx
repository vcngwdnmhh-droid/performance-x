import { useMemo } from 'react';
import { Badge, Card, CardHeader } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';
import { ProgressBar } from '@/ui/Progress';
import { evaluateAchievements } from '../achievements';
import { monthMissions, weekMissions, type MissionState } from '../missions';
import { useRpgData } from '../useRpg';

const Loading = () => <div className="h-40 animate-pulse rounded-3xl bg-surface/60" aria-busy="true" aria-label="Lädt" />;
const fmtDay = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString('de-DE');

const STATUS: Record<MissionState['status'], { label: string; tone: 'success' | 'muted' | 'accent' | 'warning' }> = {
  done: { label: 'geschafft', tone: 'success' },
  open: { label: 'läuft', tone: 'accent' },
  expired: { label: 'abgelaufen – kein Problem', tone: 'muted' },
  paused: { label: 'pausiert', tone: 'muted' },
};

function MissionList({ list }: { list: MissionState[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {list.map((m) => (
        <li key={m.key} className="rounded-2xl border border-line bg-bg/40 p-4">
          <p className="font-semibold break-words">{m.title}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {m.scope === 'season' && <Badge tone="warning">Saison-Event</Badge>}
            <Badge tone={STATUS[m.status].tone}>{STATUS[m.status].label}</Badge>
            <span className="text-sm font-semibold text-accent-2">+{m.xp} XP</span>
          </div>
          <p className="mt-1 text-sm text-muted">{m.description}</p>
          {m.target !== null ? (
            <div className="mt-2">
              <ProgressBar value={m.progress / m.target} label={`${m.progress} von ${m.target}`} />
              <p className="mt-1 text-xs text-faint">
                {m.progress} / {m.target}
              </p>
            </div>
          ) : (
            <p className="mt-2 text-xs text-faint">In dieser Zeit ist eine Pause eingetragen oder nichts geplant – die Mission entfällt ohne Nachteil.</p>
          )}
        </li>
      ))}
    </ul>
  );
}

export function MissionsPage() {
  const data = useRpgData();
  if (!data) return <Loading />;
  const { d, f } = data;
  const lastWeek = new Date(d.now.getFullYear(), d.now.getMonth(), d.now.getDate() - 7, 12);
  return (
    <div>
      <PageHeader eyebrow="RPG" title="Missionen">
        Wöchentlich und monatlich neu. Nie mehr als dein Plan, kein tägliches Training, keine Maximaltests. Verpasst? Dann läuft die Mission einfach ab.
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader icon="flag" title="Diese Woche" />
          <MissionList list={weekMissions(d, f, d.now)} />
        </Card>
        <Card className="min-w-0">
          <CardHeader icon="calendar" title="Dieser Monat" />
          <MissionList list={monthMissions(d, f, d.now)} />
        </Card>
        <Card className="min-w-0 xl:col-span-2">
          <CardHeader icon="history" title="Letzte Woche" />
          <MissionList list={weekMissions(d, f, lastWeek)} />
        </Card>
      </div>
    </div>
  );
}

export function AchievementsPage() {
  const data = useRpgData();
  const list = useMemo(() => (data ? evaluateAchievements(data.d, data.f) : null), [data]);
  if (!list) return <Loading />;
  const done = list.filter((a) => a.done).length;
  return (
    <div>
      <PageHeader eyebrow="RPG" title="Erfolge">
        {done} von {list.length} erreicht. Feste Bedingungen, keine Zufallsbelohnungen. Manche Erfolge schalten Titel oder Kleidung frei.
      </PageHeader>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((a) => (
          <li key={a.def.id} className={`px-card flex gap-4 p-5 ${a.done ? '' : 'opacity-75'}`}>
            <span className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${a.done ? 'bg-accent/20 text-accent-2' : 'bg-bg/60 text-faint'}`}>
              <Icon name={a.done ? a.def.icon : 'lock'} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{a.def.title}</p>
              <p className="text-sm text-muted">{a.def.description}</p>
              {a.done ? (
                <p className="mt-1 text-xs text-success">
                  Erreicht{a.at ? ` am ${fmtDay(a.at)}` : ''} · +{a.def.xp} XP{a.def.unlocksTitle ? ` · Titel „${a.def.unlocksTitle}“` : ''}
                </p>
              ) : (
                <div className="mt-2">
                  <ProgressBar value={a.current / a.target} label={`${a.current} von ${a.target}`} />
                  <p className="mt-1 text-xs text-faint">
                    {a.current.toLocaleString('de-DE')} / {a.target.toLocaleString('de-DE')} · +{a.def.xp} XP
                  </p>
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
