import { useState } from 'react';
import { dayKey, estimateCurrentAge } from '@/core/dates';
import { useProfile } from '@/db/hooks';
import { useDiary, useSleepNights } from '@/db/healthHooks';
import { deleteDiary, deleteNight, saveDiary } from '@/db/healthRepository';
import type { DiaryEntry, SleepNight } from '@/validation/health';
import { Button, IconButton } from '@/ui/Button';
import { Badge, Card, CardHeader, EmptyState } from '@/ui/Card';
import { BarChart } from '@/ui/charts';
import { Dialog } from '@/ui/Dialog';
import { Segmented, Switch, TextField } from '@/ui/Form';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { fmtHm, sleepRecommendation, sleepStats } from '../analysis';
import { Loading } from './HealthHome';

const fmtDay = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' });
const back = (now: Date, n: number) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - n, 12));

/* ───────────── Sleep Lab ───────────── */

export function SleepPage() {
  const nights = useSleepNights();
  const profile = useProfile();
  const toast = useToast();
  const [period, setPeriod] = useState<'7' | '30' | '90'>('30');
  const [now] = useState(() => new Date());
  const [del, setDel] = useState<SleepNight | null>(null);
  if (!nights || !profile) return <Loading />;
  const rec = sleepRecommendation(estimateCurrentAge(profile.age, profile.ageRecordedAt, now));
  const days = Number(period);
  const from = back(now, days - 1);
  const to = dayKey(now);
  const st = sleepStats(nights, from, to, rec);
  const byDate = new Map(nights.map((n) => [n.date, n]));
  const series = Array.from({ length: days }, (_, i) => {
    const d = back(now, days - 1 - i);
    const n = byDate.get(d);
    return { label: d.slice(8), value: n ? Math.round((n.asleepMin / 60) * 10) / 10 : null };
  });
  const list = nights.filter((n) => n.date >= from).reverse();

  return (
    <div>
      <PageHeader eyebrow="Gesundheit" title="Sleep Lab">
        Schlafdauer, Zeiten und Regelmäßigkeit. Empfehlung für dich: {rec.label}. Schlafphasen sind Schätzungen der Uhr.
      </PageHeader>
      <Card className="mb-4">
        <Segmented
          label="Zeitraum"
          options={[
            { id: '7', label: '7 Nächte' },
            { id: '30', label: '30 Nächte' },
            { id: '90', label: '90 Nächte' },
          ]}
          value={period}
          onChange={setPeriod}
        />
      </Card>
      {st.nights === 0 ? (
        <EmptyState icon="moon" title="Keine Nächte in diesem Zeitraum">
          Importiere Apple Health oder trag Nächte auf der Gesundheitsseite manuell ein.
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="min-w-0 lg:col-span-2">
            <CardHeader icon="moon" title="Schlafdauer" meta={`Stunden pro Nacht · Empfehlung ${rec.min}–${rec.max} h`} />
            <BarChart data={series} title="Schlafdauer pro Nacht" unit="h" />
          </Card>
          <Card className="min-w-0">
            <dl className="grid grid-cols-2 gap-2">
              {(
                [
                  ['Ø Schlaf', fmtHm(st.avgAsleepMin)],
                  ['Nächte', String(st.nights)],
                  ['Ø eingeschlafen', st.avgBedtime ?? '–'],
                  ['Ø aufgewacht', st.avgWake ?? '–'],
                  ['Regelmäßigkeit', st.regularity ?? '–'],
                  ['In der Empfehlung', `${st.inRecommendation} von ${st.nights}`],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="min-w-0 rounded-xl bg-bg/40 p-3">
                  <dt className="text-[0.7rem] text-faint">{k}</dt>
                  <dd className="mt-1 font-semibold break-words">{v}</dd>
                </div>
              ))}
            </dl>
            {st.bedtimeSpreadMin !== null && <p className="mt-3 text-xs text-faint">Regelmäßigkeit: Schlafenszeiten streuen um etwa ±{st.bedtimeSpreadMin} min. Gleiche Zeiten – auch am Wochenende – helfen Erholung und Laune.</p>}
          </Card>
          <Card className="min-w-0 lg:col-span-3">
            <CardHeader icon="list" title="Nächte" />
            <ul className="flex flex-col gap-2">
              {list.map((n) => {
                const total = n.stages ? n.stages.core + n.stages.deep + n.stages.rem : 0;
                return (
                  <li key={n.date} className="rounded-xl bg-bg/40 p-3 text-sm">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="w-24 font-semibold">{fmtDay(n.date)}</span>
                      <span className="px-display text-xl">{fmtHm(n.asleepMin)}</span>
                      <span className="text-muted">
                        {n.start.slice(11)} – {n.end.slice(11)}
                      </span>
                      <Badge tone="muted">{n.origin === 'manual' ? 'manuell' : n.source}</Badge>
                      {n.quality !== null && <Badge tone="muted">erholsam {n.quality}/5</Badge>}
                      <span className="flex-1" />
                      <IconButton icon="trash" label={`Nacht ${fmtDay(n.date)} löschen`} onClick={() => setDel(n)} />
                    </div>
                    {n.stages && total > 0 && (
                      <div className="mt-2">
                        <div className="flex h-3 overflow-hidden rounded-full" aria-hidden="true">
                          <span className="bg-accent/50" style={{ width: `${(n.stages.core / total) * 100}%` }} />
                          <span className="bg-accent" style={{ width: `${(n.stages.deep / total) * 100}%` }} />
                          <span className="bg-accent-2" style={{ width: `${(n.stages.rem / total) * 100}%` }} />
                        </div>
                        <p className="mt-1 text-xs text-faint">
                          Schätzung der Uhr: Kern {fmtHm(n.stages.core)} · Tief {fmtHm(n.stages.deep)} · REM {fmtHm(n.stages.rem)}
                          {n.awakeMin ? ` · wach ${n.awakeMin} min` : ''}
                        </p>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      )}
      <Dialog
        open={del !== null}
        onClose={() => setDel(null)}
        title="Nacht löschen?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDel(null)}>
              Abbrechen
            </Button>
            <Button variant="danger" onClick={() => void deleteNight(del!.date).then(() => { setDel(null); toast('Nacht gelöscht.', 'info'); })}>
              Löschen
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">Die Nacht vom {del ? fmtDay(del.date) : ''} wird gelöscht. Ein späterer Import kann sie wieder hinzufügen.</p>
      </Dialog>
    </div>
  );
}

/* ───────────── Diary ───────────── */

type Scale = '-' | '1' | '2' | '3' | '4' | '5';
const SCALE = (['-', '1', '2', '3', '4', '5'] as const).map((id) => ({ id, label: id === '-' ? '–' : id }));
const toScale = (v: number | null): Scale => (v === null ? '-' : (String(v) as Scale));
const fromScale = (v: Scale) => (v === '-' ? null : Number(v));

export function DiaryPage() {
  const diary = useDiary();
  const [now] = useState(() => new Date());
  const [date, setDate] = useState(() => dayKey(new Date()));
  if (!diary) return <Loading />;
  const current = diary.find((d) => d.date === date) ?? null;
  return (
    <div>
      <PageHeader eyebrow="Gesundheit" title="Tagebuch">
        Alles freiwillig. Hilft dir, Muster zu erkennen – z. B. ob du nach kurzen Nächten weniger Energie hast. Keine Bewertung, keine Diagnose.
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <label className="flex max-w-xs flex-col gap-1.5 text-sm font-medium">
            Tag
            <input type="date" value={date} max={dayKey(now)} onChange={(e) => e.target.value && setDate(e.target.value)} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-3 text-text" />
          </label>
          <DiaryForm key={`${date}-${current?.updatedAt ?? 'neu'}`} date={date} entry={current} />
        </Card>
        <Card className="min-w-0">
          <CardHeader icon="history" title="Letzte Einträge" />
          {diary.length === 0 ? (
            <p className="text-sm text-faint">Noch keine Einträge.</p>
          ) : (
            <ul className="flex flex-col gap-1.5 text-sm">
              {[...diary]
                .reverse()
                .slice(0, 14)
                .map((d) => (
                  <li key={d.date}>
                    <button type="button" onClick={() => setDate(d.date)} className="flex min-h-11 w-full flex-wrap items-center gap-x-2 rounded-xl bg-bg/40 px-3 py-2 text-left hover:bg-surface-2">
                      <span className="w-24 font-medium">{fmtDay(d.date)}</span>
                      <span className="text-xs text-muted">
                        {d.sick ? 'krank · ' : ''}
                        {d.energy !== null ? `Energie ${d.energy} · ` : ''}
                        {d.mood !== null ? `Stimmung ${d.mood}` : ''}
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function DiaryForm({ date, entry }: { date: string; entry: DiaryEntry | null }) {
  const toast = useToast();
  const [energy, setEnergy] = useState<Scale>(toScale(entry?.energy ?? null));
  const [mood, setMood] = useState<Scale>(toScale(entry?.mood ?? null));
  const [stress, setStress] = useState<Scale>(toScale(entry?.stress ?? null));
  const [soreness, setSoreness] = useState<Scale>(toScale(entry?.soreness ?? null));
  const [sick, setSick] = useState(entry?.sick ?? false);
  const [symptoms, setSymptoms] = useState(entry?.symptoms ?? '');
  const [note, setNote] = useState(entry?.note ?? '');
  const save = async () => {
    try {
      await saveDiary({ date, energy: fromScale(energy), mood: fromScale(mood), stress: fromScale(stress), soreness: fromScale(soreness), sick, symptoms: sick ? symptoms : '', note });
      toast('Tagebuch gespeichert.', 'success');
    } catch {
      toast('Speichern fehlgeschlagen.', 'error');
    }
  };
  return (
    <div className="mt-4 flex flex-col gap-4">
      <Segmented label="Energie (1 = sehr wenig, 5 = sehr viel)" options={SCALE} value={energy} onChange={setEnergy} />
      <Segmented label="Stimmung" options={SCALE} value={mood} onChange={setMood} />
      <Segmented label="Stress (Schule, Arbeit, Alltag)" options={SCALE} value={stress} onChange={setStress} />
      <Segmented label="Muskelkater" options={SCALE} value={soreness} onChange={setSoreness} />
      <Switch label="Ich bin krank" description="Dann hat Erholung Vorrang – Serien und Missionen werden nicht bestraft." checked={sick} onChange={setSick} />
      {sick && <TextField label="Beschwerden (optional)" value={symptoms} onChange={setSymptoms} maxLength={300} />}
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Notiz (optional)
        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={3} className="w-full rounded-2xl border border-line-strong bg-bg/60 px-4 py-3 text-text" />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button icon="check" onClick={() => void save()}>
          Speichern
        </Button>
        {entry && (
          <Button variant="ghost" icon="trash" onClick={() => void deleteDiary(date).then(() => toast('Eintrag gelöscht.', 'info'))}>
            Eintrag löschen
          </Button>
        )}
      </div>
      {sick && <p className="rounded-xl bg-warning/10 p-3 text-xs">Gute Besserung! Trag im Trainingskalender eine Pause ein. Bei Fieber, starken oder anhaltenden Beschwerden bitte ärztlich abklären lassen.</p>}
    </div>
  );
}
