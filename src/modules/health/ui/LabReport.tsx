import { useState } from 'react';
import { dayKey, estimateCurrentAge } from '@/core/dates';
import { useProfile } from '@/db/hooks';
import { useCompletedSessions } from '@/db/trainingHooks';
import { useDiary, useHealthDays, useHealthWorkouts, useSleepNights } from '@/db/healthHooks';
import { Button, ButtonLink } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { BarChart } from '@/ui/charts';
import { Segmented } from '@/ui/Form';
import { PageHeader } from '@/ui/PageHeader';
import { fmtHm, LAB_METRICS, labSeries, recovery, sleepRecommendation, sleepStats, type LabMetric } from '../analysis';
import { Loading } from './HealthHome';

const PERIODS = [
  { id: '14', label: '14 Tage' },
  { id: '30', label: '30 Tage' },
  { id: '90', label: '90 Tage' },
] as const;

export function LabPage() {
  const days = useHealthDays();
  const nights = useSleepNights();
  const diary = useDiary();
  const sessions = useCompletedSessions();
  const [a, setA] = useState<LabMetric>('sleep');
  const [b, setB] = useState<LabMetric | ''>('energy');
  const [period, setPeriod] = useState<'14' | '30' | '90'>('30');
  const [now] = useState(() => new Date());
  if (!days || !nights || !diary || !sessions) return <Loading />;
  const input = { days, nights, diary, sessions };
  const n = Number(period);
  const sa = labSeries(a, input, now, n);
  const sb = b ? labSeries(b, input, now, n) : null;
  const both = sb ? sa.filter((x, i) => x.value !== null && sb[i]!.value !== null).length : null;
  const meta = (id: LabMetric) => LAB_METRICS.find((m) => m.id === id)!;
  const select = (label: string, value: string, onChange: (v: string) => void, allowNone: boolean) => (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-3 text-text">
        {allowNone && <option value="">– keiner –</option>}
        {LAB_METRICS.map((m) => (
          <option key={m.id} value={m.id}>
            {m.label}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div>
      <PageHeader eyebrow="Gesundheit" title="Analyselabor">
        Zwei Messwerte nebeneinander, jeder mit eigener Skala. Ein gemeinsamer Verlauf ist kein Beweis für Ursache und Wirkung.
      </PageHeader>
      <Card className="mb-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {select('Messwert A', a, (v) => setA(v as LabMetric), false)}
          {select('Messwert B (optional)', b, (v) => setB(v as LabMetric | ''), true)}
          <Segmented label="Zeitraum" options={PERIODS} value={period} onChange={setPeriod} />
        </div>
      </Card>
      <div className="flex flex-col gap-4">
        <Card className="min-w-0">
          <p className="mb-2 font-semibold">{meta(a).label}</p>
          <BarChart data={sa.map((p) => ({ label: p.date.slice(5).split('-').reverse().join('.'), value: p.value }))} title={meta(a).label} unit={meta(a).unit} />
        </Card>
        {sb && b && (
          <Card className="min-w-0">
            <p className="mb-2 font-semibold">{meta(b).label}</p>
            <BarChart data={sb.map((p) => ({ label: p.date.slice(5).split('-').reverse().join('.'), value: p.value }))} title={meta(b).label} unit={meta(b).unit} />
          </Card>
        )}
        {both !== null && (
          <p className="text-sm text-muted">
            An {both} von {n} Tagen gibt es beide Werte. {both < 7 ? 'Für Muster sind das noch zu wenige Tage.' : 'Achte auf wiederkehrende Muster – sie sind Hinweise, keine Beweise.'}
          </p>
        )}
      </div>
    </div>
  );
}

export function HealthReportPage() {
  const profile = useProfile();
  const days = useHealthDays();
  const nights = useSleepNights();
  const diary = useDiary();
  const sessions = useCompletedSessions();
  const workouts = useHealthWorkouts();
  const [now] = useState(() => new Date());
  if (!profile || !days || !nights || !diary || !sessions || !workouts) return <Loading />;
  const age = estimateCurrentAge(profile.age, profile.ageRecordedAt, now);
  const rec = sleepRecommendation(age);
  const to = dayKey(now);
  const from = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29, 12));
  const st = sleepStats(nights, from, to, rec);
  const r = recovery({ days, nights, diary, sessions, age, now });
  const avg = (metric: 'restingHr' | 'hrv' | 'steps') => {
    const v = days.filter((d) => d.metric === metric && d.date >= from).map((d) => d.value);
    return v.length ? Math.round(v.reduce((x, y) => x + y, 0) / v.length) : null;
  };
  const sick = diary.filter((d) => d.date >= from && d.sick).length;
  const w = workouts.filter((x) => x.date >= from);
  const rows: [string, string][] = [
    ['Nächte erfasst', String(st.nights)],
    ['Ø Schlaf', fmtHm(st.avgAsleepMin)],
    ['Ø eingeschlafen / aufgewacht', `${st.avgBedtime ?? '–'} / ${st.avgWake ?? '–'}`],
    ['Nächte in der Empfehlung', `${st.inRecommendation} von ${st.nights} (${rec.label})`],
    ['Regelmäßigkeit', st.regularity ?? '–'],
    ['Ø Ruhepuls', avg('restingHr') === null ? '–' : `${avg('restingHr')} bpm`],
    ['Ø HRV', avg('hrv') === null ? '–' : `${avg('hrv')} ms`],
    ['Ø Schritte pro erfasstem Tag', avg('steps') === null ? '–' : avg('steps')!.toLocaleString('de-DE')],
    ['Workouts aus Apple Health', String(w.length)],
    ['Tage krank (Tagebuch)', String(sick)],
    ['Erholung heute', r.status],
  ];
  return (
    <div className="px-report">
      <div className="px-no-print mb-4 flex flex-wrap gap-2">
        <Button icon="download" onClick={() => window.print()}>
          Drucken / Als PDF sichern
        </Button>
        <ButtonLink to="/gesundheit" variant="ghost" icon="chevronLeft">
          Zurück
        </ButtonLink>
      </div>
      <header className="mb-6 border-b border-line pb-4">
        <p className="px-eyebrow">PERFORMANCE X · Gesundheitsbericht</p>
        <h1 className="px-display mt-1 text-4xl">
          30 Tage: {new Date(`${from}T12:00:00`).toLocaleDateString('de-DE')} – {new Date(`${to}T12:00:00`).toLocaleDateString('de-DE')}
        </h1>
        <p className="mt-1 text-sm text-muted">Erstellt am {now.toLocaleString('de-DE')}. Nur erfasste Werte; „–“ = nicht erfasst. Keine medizinische Bewertung.</p>
      </header>
      <table className="w-full border-collapse text-sm">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k} className="border-b border-line">
              <th scope="row" className="py-1.5 pr-4 text-left font-normal text-muted">
                {k}
              </th>
              <td className="py-1.5 font-semibold">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {r.signals.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-lg font-semibold">Signale der Erholungs-Einschätzung</h2>
          <ul className="list-disc pl-5 text-sm">
            {r.signals.map((s) => (
              <li key={s.label}>
                {s.label}: {s.text}
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="mt-8 text-xs text-muted">Dieser Bericht enthält persönliche Gesundheitsdaten. Weitergabe nur, wenn du das möchtest (z. B. an Ärztin/Arzt oder Trainer).</p>
    </div>
  );
}
