import { useState } from 'react';
import { Link } from 'react-router';
import { dayKey, estimateCurrentAge } from '@/core/dates';
import { useProfile } from '@/db/hooks';
import { useCompletedSessions } from '@/db/trainingHooks';
import { useDiary, useHealthDays, useSleepNights } from '@/db/healthHooks';
import { saveManualNight, saveManualValue } from '@/db/healthRepository';
import { Button } from '@/ui/Button';
import { Badge, Card, CardHeader, EmptyState } from '@/ui/Card';
import { BarChart } from '@/ui/charts';
import { Dialog } from '@/ui/Dialog';
import { NumberField, Segmented } from '@/ui/Form';
import { Icon, type IconName } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { fmtHm, labSeries, recovery, sleepRecommendation, type RecoveryStatus } from '../analysis';

export const Loading = () => <div className="h-40 animate-pulse rounded-3xl bg-surface/60" aria-busy="true" aria-label="Lädt" />;

const LINKS: { to: string; icon: IconName; label: string }[] = [
  { to: '/gesundheit/schlaf', icon: 'moon', label: 'Sleep Lab' },
  { to: '/gesundheit/tagebuch', icon: 'edit', label: 'Tagebuch' },
  { to: '/gesundheit/import', icon: 'upload', label: 'Apple Health' },
  { to: '/gesundheit/labor', icon: 'analysis', label: 'Analyselabor' },
  { to: '/gesundheit/bericht', icon: 'list', label: 'Bericht' },
];

const STATUS_TONE: Record<RecoveryStatus, string> = {
  'gut erholt': 'text-success',
  normal: 'text-accent-2',
  'eher erschöpft': 'text-warning',
  'zu wenig Daten': 'text-muted',
};

export function HealthHome() {
  const profile = useProfile();
  const days = useHealthDays();
  const nights = useSleepNights();
  const diary = useDiary();
  const sessions = useCompletedSessions();
  const [now] = useState(() => new Date());
  const [entry, setEntry] = useState(false);
  if (!profile || !days || !nights || !diary || !sessions) return <Loading />;
  const age = estimateCurrentAge(profile.age, profile.ageRecordedAt, now);
  const rec = recovery({ days, nights, diary, sessions, age, now });
  const recSleep = sleepRecommendation(age);
  const lastNight = nights.at(-1) ?? null;
  const today = dayKey(now);
  const value = (metric: 'restingHr' | 'hrv' | 'steps') => days.filter((d) => d.metric === metric).at(-1) ?? null;
  const input = { days, nights, diary, sessions };
  const empty = days.length === 0 && nights.length === 0 && diary.length === 0;

  return (
    <div>
      <PageHeader
        eyebrow="Health Center"
        title="Gesundheit"
        action={
          <Button variant="secondary" icon="plus" onClick={() => setEntry(true)}>
            Eintragen
          </Button>
        }
      >
        Schlaf, Erholung und Tagebuch – alles freiwillig, alles nur auf diesem Gerät. Keine Diagnosen, keine erfundenen Werte.
      </PageHeader>
      <nav aria-label="Bereiche Gesundheit" className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {LINKS.map((l) => (
          <Link key={l.to} to={l.to} className="px-card flex min-h-14 items-center gap-3 px-4 py-3 text-sm font-semibold transition hover:border-accent/50">
            <Icon name={l.icon} size={20} className="shrink-0 text-accent-2" />
            {l.label}
          </Link>
        ))}
      </nav>
      {empty && (
        <EmptyState icon="heart" title="Noch keine Gesundheitsdaten">
          Importiere deinen Apple-Health-Export, trag Schlaf manuell ein oder starte mit dem Tagebuch. Fehlende Werte werden nie als 0 angezeigt.
        </EmptyState>
      )}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader icon="heart" title="Erholung heute" meta="Vergleich mit deinen eigenen Werten" />
          <p className={`px-display text-4xl ${STATUS_TONE[rec.status]}`}>{rec.status}</p>
          <p className="mt-2 text-sm text-muted">{rec.advice}</p>
          {rec.signals.length > 0 && (
            <ul className="mt-3 flex flex-col gap-1.5 text-sm">
              {rec.signals.map((s) => (
                <li key={s.label} className="flex flex-wrap items-center gap-2 rounded-xl bg-bg/40 px-3 py-2">
                  <Badge tone={s.state === 'good' ? 'success' : s.state === 'bad' ? 'warning' : 'muted'}>{s.state === 'good' ? 'gut' : s.state === 'bad' ? 'auffällig' : 'normal'}</Badge>
                  <span className="font-medium">{s.label}</span>
                  <span className="min-w-0 flex-1 text-muted">{s.text}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-faint">Grobe Einschätzung, keine medizinische Bewertung. Bei Beschwerden ärztlich abklären lassen.</p>
        </Card>
        <Card className="min-w-0">
          <CardHeader icon="moon" title="Letzte Nacht" meta={`Empfehlung: ${recSleep.label}`} />
          {lastNight ? (
            <>
              <p className="px-display text-4xl">{fmtHm(lastNight.asleepMin)}</p>
              <p className="mt-1 text-sm text-muted">
                {lastNight.start.slice(11)} – {lastNight.end.slice(11)} · {new Date(`${lastNight.date}T12:00:00`).toLocaleDateString('de-DE')}
                {lastNight.date !== today ? ' (nicht von heute)' : ''} · {lastNight.source}
              </p>
              <Link to="/gesundheit/schlaf" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-accent-2">
                Zum Sleep Lab
              </Link>
            </>
          ) : (
            <p className="text-sm text-faint">Noch keine Nacht erfasst.</p>
          )}
        </Card>
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader icon="analysis" title="Werte" meta="Letzter vorhandener Wert" />
          <dl className="grid grid-cols-3 gap-3">
            {(
              [
                ['restingHr', 'Ruhepuls', 'bpm'],
                ['hrv', 'HRV', 'ms'],
                ['steps', 'Schritte', ''],
              ] as const
            ).map(([m, label, unit]) => {
              const v = value(m);
              return (
                <div key={m} className="min-w-0 rounded-xl bg-bg/40 p-3">
                  <dt className="text-[0.7rem] text-faint">{label}</dt>
                  <dd className="px-display mt-1 text-2xl">{v ? `${Math.round(v.value).toLocaleString('de-DE')} ${unit}` : '–'}</dd>
                  {v && <dd className="text-xs text-muted">{new Date(`${v.date}T12:00:00`).toLocaleDateString('de-DE')}</dd>}
                </div>
              );
            })}
          </dl>
          <div className="mt-4">
            <p className="mb-1 text-xs text-faint">Ruhepuls, letzte 14 Tage</p>
            <BarChart data={labSeries('restingHr', input, now, 14).map((p) => ({ label: p.date.slice(8), value: p.value }))} title="Ruhepuls der letzten 14 Tage" unit="bpm" height={110} />
          </div>
        </Card>
      </div>
      {entry && <EntryDialog onClose={() => setEntry(false)} today={today} />}
    </div>
  );
}

function EntryDialog({ onClose, today }: { onClose: () => void; today: string }) {
  const toast = useToast();
  const [kind, setKind] = useState<'sleep' | 'restingHr' | 'hrv'>('sleep');
  const [date, setDate] = useState(today);
  const [bed, setBed] = useState('22:30');
  const [wake, setWake] = useState('07:00');
  const [quality, setQuality] = useState<'-' | '1' | '2' | '3' | '4' | '5'>('-');
  const [value, setValue] = useState<number | null>(null);
  const prev = (key: string) => {
    const d = new Date(`${key}T12:00:00`);
    return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 12));
  };
  const save = async () => {
    try {
      if (kind === 'sleep') {
        const bedDay = bed >= '12:00' ? prev(date) : date;
        const mins = (new Date(`${date}T${wake}:00`).getTime() - new Date(`${bedDay}T${bed}:00`).getTime()) / 60_000;
        if (!(mins > 0 && mins < 20 * 60)) throw new Error('range');
        await saveManualNight({ date, start: `${bedDay} ${bed}`, end: `${date} ${wake}`, asleepMin: Math.round(mins), inBedMin: null, awakeMin: null, stages: null, quality: quality === '-' ? null : Number(quality), note: '' });
      } else {
        if (value === null) throw new Error('empty');
        await saveManualValue(kind, date, value);
      }
      toast('Gespeichert.', 'success');
      onClose();
    } catch {
      toast(kind === 'sleep' ? 'Bitte Schlafens- und Aufwachzeit prüfen.' : 'Bitte einen gültigen Wert eingeben.', 'error');
    }
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title="Manuell eintragen"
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
      <div className="flex flex-col gap-4 text-sm">
        <Segmented
          label="Was"
          options={[
            { id: 'sleep', label: 'Schlaf' },
            { id: 'restingHr', label: 'Ruhepuls' },
            { id: 'hrv', label: 'HRV' },
          ]}
          value={kind}
          onChange={setKind}
        />
        <label className="flex flex-col gap-1.5 font-medium">
          {kind === 'sleep' ? 'Aufgewacht am' : 'Datum'}
          <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-3 text-text" />
        </label>
        {kind === 'sleep' ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5 font-medium">
                Eingeschlafen
                <input type="time" value={bed} onChange={(e) => setBed(e.target.value)} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-3 text-text" />
              </label>
              <label className="flex flex-col gap-1.5 font-medium">
                Aufgewacht
                <input type="time" value={wake} onChange={(e) => setWake(e.target.value)} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-3 text-text" />
              </label>
            </div>
            <Segmented
              label="Wie erholsam? (optional)"
              options={(['-', '1', '2', '3', '4', '5'] as const).map((id) => ({ id, label: id === '-' ? '–' : id }))}
              value={quality}
              onChange={setQuality}
            />
            <p className="text-xs text-faint">Manuelle Einträge werden von späteren Importen nicht überschrieben.</p>
          </>
        ) : (
          <NumberField label={kind === 'restingHr' ? 'Ruhepuls' : 'HRV (SDNN)'} unit={kind === 'restingHr' ? 'bpm' : 'ms'} value={value} onChange={setValue} min={kind === 'restingHr' ? 25 : 5} max={kind === 'restingHr' ? 150 : 300} />
        )}
      </div>
    </Dialog>
  );
}
