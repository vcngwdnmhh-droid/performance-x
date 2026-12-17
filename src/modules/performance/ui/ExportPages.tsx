import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { dayKey } from '@/core/dates';
import { useCompletedSessions, useTestResults } from '@/db/trainingHooks';
import { useExerciseIndex } from '@/db/exerciseHooks';
import { useGoals, useManualRecords, useTracks } from '@/db/performanceHooks';
import { Button, ButtonLink } from '@/ui/Button';
import { Card, CardHeader } from '@/ui/Card';
import { Segmented } from '@/ui/Form';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { downloadText, performanceJson, sessionsCsv, setsCsv } from '../exportData';
import { computeRecords, formatRecord, RECORD_KIND_LABEL, type RecordKind } from '../records';
import { goalProgress } from '../goals';
import { muscleDistribution, overview, PERIODS, rangeFor, sessionsIn, type Period } from '../stats';
import { summarize } from '@/modules/training/session';
import { Loading, fmtDay, fmtHold, fmtMin } from './common';

const REPORT_PERIODS = PERIODS.filter((p) => p.id !== 'custom');

export function ExportPage() {
  const sessions = useCompletedSessions();
  const manual = useManualRecords();
  const goals = useGoals();
  const tests = useTestResults();
  const tracks = useTracks();
  const toast = useToast();
  const [period, setPeriod] = useState<Period>('30');
  if (!sessions || !manual || !goals || !tests || !tracks) return <Loading />;
  const stamp = dayKey(new Date());
  const done = sessions.filter((s) => s.status === 'completed');
  const dl = (name: string, content: string, type: string) => {
    downloadText(name, content, type);
    toast('Datei erstellt.', 'success');
  };
  return (
    <div>
      <PageHeader eyebrow="Analyse" title="Export & Bericht">
        Alle Dateien werden direkt auf deinem Gerät erzeugt – nichts wird hochgeladen.
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="min-w-0">
          <CardHeader icon="list" title="CSV (Tabellen)" meta="Excel, Numbers, Google Sheets" />
          <p className="text-sm text-muted">{done.length} abgeschlossene Einheiten. Trennzeichen „;“, Dezimalkomma.</p>
          <div className="mt-3 flex flex-col gap-2">
            <Button variant="secondary" disabled={!done.length} onClick={() => dl(`performance-x-saetze-${stamp}.csv`, setsCsv(done), 'text/csv;charset=utf-8')}>
              Alle Sätze (CSV)
            </Button>
            <Button variant="secondary" disabled={!done.length} onClick={() => dl(`performance-x-einheiten-${stamp}.csv`, sessionsCsv(done), 'text/csv;charset=utf-8')}>
              Einheiten-Übersicht (CSV)
            </Button>
          </div>
        </Card>
        <Card className="min-w-0">
          <CardHeader icon="download" title="JSON (vollständig)" meta="Einheiten, Rekorde, Ziele, Tests, Strecken" />
          <p className="text-sm text-muted">Maschinenlesbar und versioniert. Für ein komplettes Backup aller App-Daten: Einstellungen → Daten & Speicher.</p>
          <Button
            variant="secondary"
            className="mt-3"
            disabled={!done.length && !goals.length && !manual.length && !tracks.length}
            onClick={() => dl(`performance-x-leistung-${stamp}.json`, JSON.stringify(performanceJson({ sessions: done, book: computeRecords(done), manual, goals, tests, tracks }, new Date()), null, 2), 'application/json')}
          >
            Leistungsdaten (JSON)
          </Button>
        </Card>
        <Card className="min-w-0">
          <CardHeader icon="analysis" title="PDF-Bericht" meta="Über die Druckfunktion" />
          <Segmented label="Zeitraum" options={REPORT_PERIODS} value={period} onChange={setPeriod} />
          <p className="mt-3 text-sm text-muted">Öffnet eine Druckansicht. Dort „Drucken“ → „Als PDF sichern“ (iPhone: Teilen → Drucken, dann mit zwei Fingern aufziehen und teilen).</p>
          <ButtonLink to={`/analyse/bericht?zeitraum=${period}`} className="mt-3" icon="analysis">
            Bericht öffnen
          </ButtonLink>
        </Card>
      </div>
    </div>
  );
}

export function ReportPage() {
  const [params] = useSearchParams();
  const raw = params.get('zeitraum');
  const period: Period = REPORT_PERIODS.some((p) => p.id === raw) ? (raw as Period) : '30';
  const sessions = useCompletedSessions();
  const index = useExerciseIndex();
  const goals = useGoals();
  const manual = useManualRecords();
  const tests = useTestResults();
  const [now] = useState(() => new Date());
  const book = useMemo(() => (sessions ? computeRecords(sessions) : null), [sessions]);
  if (!sessions || !index || !goals || !manual || !tests || !book) return <Loading />;
  const range = rangeFor(period, now);
  const o = overview(sessions, range);
  const list = sessionsIn(sessions, range);
  const muscles = muscleDistribution(sessions, range, index).slice(0, 8);
  const records = [...book.byExercise.values()].filter((r) => list.some((s) => s.items.some((i) => i.exerciseId === r.exerciseId)));
  const label = REPORT_PERIODS.find((p) => p.id === period)!.label;
  const active = goals.filter((g) => g.status === 'active');
  return (
    <div className="px-report">
      <div className="px-no-print mb-4 flex flex-wrap gap-2">
        <Button icon="download" onClick={() => window.print()}>
          Drucken / Als PDF sichern
        </Button>
        <ButtonLink to="/analyse/export" variant="ghost" icon="chevronLeft">
          Zurück
        </ButtonLink>
      </div>
      <header className="mb-6 border-b border-line pb-4">
        <p className="px-eyebrow">PERFORMANCE X · Leistungsbericht</p>
        <h1 className="px-display mt-1 text-4xl">
          {label}: {range.from ? fmtDay(range.from) : 'Beginn'} – {fmtDay(range.to)}
        </h1>
        <p className="mt-1 text-sm text-muted">Erstellt am {now.toLocaleString('de-DE')}. Nur dokumentierte Daten; „–“ = nicht erfasst.</p>
      </header>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold">Übersicht</h2>
        <table className="w-full border-collapse text-sm">
          <tbody>
            {(
              [
                ['Einheiten', `${o.sessions}${o.logged ? ` (davon ${o.logged} nachgetragen)` : ''}`],
                ['Trainingstage', String(o.activeDays)],
                ['Trainingszeit', fmtMin(o.minutes)],
                ['Einheiten pro Woche', o.perWeek === null ? '–' : o.perWeek.toLocaleString('de-DE')],
                ['Sätze', String(o.sets)],
                ['Wiederholungen', o.reps === null ? '–' : o.reps.toLocaleString('de-DE')],
                ['Haltezeit', fmtHold(o.holdSec)],
                ['Volumen (Zusatzgewicht)', o.volumeKg === null ? '–' : `${o.volumeKg} kg`],
                ['Strecke (in Sätzen eingetragen)', o.distanceKm === null ? '–' : `${o.distanceKm} km`],
                ['Ø RPE', o.avgRpe === null ? '–' : String(o.avgRpe)],
              ] as const
            ).map(([k, v]) => (
              <tr key={k} className="border-b border-line">
                <th scope="row" className="py-1.5 pr-4 text-left font-normal text-muted">
                  {k}
                </th>
                <td className="py-1.5 font-semibold">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {muscles.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 text-lg font-semibold">Muskelgruppen (Sätze)</h2>
          <p className="text-sm">{muscles.map((m) => `${m.label} ${m.sets}`).join(' · ')}</p>
        </section>
      )}

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold">Bestwerte der trainierten Übungen</h2>
        {records.length === 0 ? (
          <p className="text-sm text-muted">Keine.</p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-left text-muted">
                <th className="py-1.5 pr-3 font-normal">Übung</th>
                <th className="py-1.5 pr-3 font-normal">Bestwert</th>
                <th className="py-1.5 font-normal">Datum</th>
              </tr>
            </thead>
            <tbody>
              {records.flatMap((r) =>
                (['reps', 'hold', 'weight'] as RecordKind[])
                  .filter((k) => r[k])
                  .map((k) => (
                    <tr key={`${r.exerciseId}-${k}`} className="border-b border-line">
                      <td className="py-1.5 pr-3">{r.exerciseName}</td>
                      <td className="py-1.5 pr-3">
                        {formatRecord(k, r[k]!.value, r[k]!.reps)} <span className="text-xs text-muted">({RECORD_KIND_LABEL[k]})</span>
                      </td>
                      <td className="py-1.5">{fmtDay(r[k]!.date)}</td>
                    </tr>
                  )),
              )}
            </tbody>
          </table>
        )}
      </section>

      {active.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 text-lg font-semibold">Aktive Ziele</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {active.map((g) => {
              const p = goalProgress(g, { book, manual, sessions, tests, now });
              return (
                <li key={g.id}>
                  {g.title}: {p.current === null ? 'noch keine Daten' : `${p.current} / ${g.target ?? '–'} ${p.unit}`}
                  {p.percent !== null ? ` (${p.percent} %)` : ''}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-lg font-semibold">Einheiten</h2>
        {list.length === 0 ? (
          <p className="text-sm text-muted">Keine Einheiten in diesem Zeitraum.</p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-left text-muted">
                <th className="py-1.5 pr-3 font-normal">Datum</th>
                <th className="py-1.5 pr-3 font-normal">Einheit</th>
                <th className="py-1.5 pr-3 font-normal">Dauer</th>
                <th className="py-1.5 font-normal">Sätze</th>
              </tr>
            </thead>
            <tbody>
              {[...list].reverse().map((s) => {
                const m = summarize(s, new Date(s.endedAt ?? s.startedAt).getTime());
                return (
                  <tr key={s.id} className="border-b border-line">
                    <td className="py-1.5 pr-3 whitespace-nowrap">{fmtDay(s.date)}</td>
                    <td className="py-1.5 pr-3">
                      {s.name}
                      {s.logged ? ' (nachgetragen)' : ''}
                      {s.painReported ? ' · Schmerz gemeldet' : ''}
                    </td>
                    <td className="py-1.5 pr-3 whitespace-nowrap">{fmtMin(m.durationMin)}</td>
                    <td className="py-1.5">{m.setsDone}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
      <p className="mt-8 text-xs text-muted">Dieser Bericht enthält persönliche Trainingsdaten. Keine medizinische Bewertung.</p>
    </div>
  );
}
