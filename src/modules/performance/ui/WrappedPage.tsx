import { useMemo, useState, type ReactNode } from 'react';
import { dayKey } from '@/core/dates';
import { useCompletedSessions } from '@/db/trainingHooks';
import { useExerciseIndex } from '@/db/exerciseHooks';
import { Button, IconButton } from '@/ui/Button';
import { EmptyState } from '@/ui/Card';
import { Segmented } from '@/ui/Form';
import { PageHeader } from '@/ui/PageHeader';
import { computeRecords, formatRecord } from '../records';
import { buildWrapped, shiftPeriod, wrapPeriod, WRAP_KINDS, type WrapKind, type WrapPeriod } from '../wrapped';
import { Loading, fmtDay, fmtHold, fmtMin } from './common';

/** Performance Wrapped: animated review slides – only real data, no comparisons with others. */
export function WrappedPage() {
  const sessions = useCompletedSessions();
  const index = useExerciseIndex();
  const [now] = useState(() => new Date());
  const [period, setPeriod] = useState<WrapPeriod>(() => wrapPeriod('month', now));
  const [slide, setSlide] = useState(0);
  const book = useMemo(() => (sessions ? computeRecords(sessions) : null), [sessions]);
  if (!sessions || !index || !book) return <Loading />;
  const w = buildWrapped(sessions, index, book, period, now);
  const isFuture = period.range.from > dayKey(now);

  const slides: { key: string; node: ReactNode }[] = [];
  if (w.stats.sessions > 0) {
    slides.push({
      key: 'count',
      node: (
        <Big title={w.running ? 'Bisher in diesem Zeitraum' : 'In diesem Zeitraum'} value={String(w.stats.sessions)} unit={w.stats.sessions === 1 ? 'Einheit' : 'Einheiten'}>
          an {w.stats.activeDays} {w.stats.activeDays === 1 ? 'Tag' : 'Tagen'}
          {w.stats.logged ? ` · ${w.stats.logged} nachgetragen` : ''}
        </Big>
      ),
    });
    slides.push({
      key: 'time',
      node: (
        <Big title="Trainingszeit" value={fmtMin(w.stats.minutes)}>
          {w.longest ? `Längste Einheit: ${w.longest.name} (${fmtMin(w.longest.minutes)}, ${fmtDay(w.longest.date)})` : null}
        </Big>
      ),
    });
    slides.push({
      key: 'work',
      node: (
        <Grid
          title="Geleistet"
          items={[
            ['Sätze', String(w.stats.sets)],
            ['Wiederholungen', w.stats.reps === null ? '–' : w.stats.reps.toLocaleString('de-DE')],
            ['Haltezeit', fmtHold(w.stats.holdSec)],
            ['Strecke', w.stats.distanceKm === null ? '–' : `${w.stats.distanceKm.toLocaleString('de-DE')} km`],
          ]}
        />
      ),
    });
    if (w.topExercises.length)
      slides.push({
        key: 'top',
        node: (
          <List title="Deine meisten Sätze" items={w.topExercises.map((e) => `${e.name} – ${e.sets} Sätze`)}>
            {w.topMuscle ? `Am häufigsten trainiert: ${w.topMuscle.label}` : null}
          </List>
        ),
      });
    slides.push({
      key: 'records',
      node: w.records.length ? (
        <List title={`${w.records.length} ${w.records.length === 1 ? 'Rekord' : 'Rekorde'} verbessert`} items={w.records.slice(-5).reverse().map((e) => `${e.exerciseName}: ${formatRecord(e.kind, e.value, e.reps)}`)} />
      ) : (
        <Big title="Rekorde" value="–">
          Kein Rekord verbessert – Technik und Regelmäßigkeit zählen genauso.
        </Big>
      ),
    });
    slides.push({
      key: 'compare',
      node: w.previous ? (
        <Grid
          title="Im Vergleich zum Zeitraum davor"
          items={[
            ['Einheiten', `${w.previous.sessions} → ${w.stats.sessions}`],
            ['Minuten', `${w.previous.minutes ?? '–'} → ${w.stats.minutes ?? '–'}`],
          ]}
        >
          Mehr ist nicht automatisch besser – Erholung gehört dazu.
        </Grid>
      ) : (
        <Big title="Vergleich" value="–">
          Im Zeitraum davor gab es keine dokumentierten Einheiten – kein Vergleich möglich.
        </Big>
      ),
    });
  }
  const current = slides[Math.min(slide, slides.length - 1)];

  const changePeriod = (p: WrapPeriod) => {
    setPeriod(p);
    setSlide(0);
  };

  return (
    <div>
      <PageHeader eyebrow="Analyse" title="Rückblick">
        Deine Woche, dein Monat, dein Jahr – nur aus dokumentierten Daten.
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="w-full max-w-xs">
          <Segmented label="Zeitraum" options={WRAP_KINDS} value={period.kind} onChange={(k: WrapKind) => changePeriod(wrapPeriod(k, now))} />
        </div>
        <div className="flex items-center gap-1">
          <IconButton icon="chevronLeft" label="Vorheriger Zeitraum" onClick={() => changePeriod(shiftPeriod(period, -1))} />
          <span className="min-w-40 text-center text-sm font-semibold" aria-live="polite">
            {period.label}
          </span>
          <IconButton icon="chevronRight" label="Nächster Zeitraum" disabled={isFuture || w.running} onClick={() => changePeriod(shiftPeriod(period, 1))} />
        </div>
      </div>
      {!current ? (
        <EmptyState icon="sparkle" title="Keine Einheiten in diesem Zeitraum">
          Ruhephasen sind in Ordnung. Wähle einen anderen Zeitraum.
        </EmptyState>
      ) : (
        <section aria-roledescription="Präsentation" aria-label={`Rückblick ${period.label}`} className="px-card relative overflow-hidden p-6 sm:p-10">
          <div className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-accent/25 blur-3xl" aria-hidden="true" />
          <div key={`${period.anchor}-${current.key}`} className="px-rise relative min-h-64" aria-live="polite">
            {current.node}
          </div>
          <div className="relative mt-6 flex items-center justify-between gap-3">
            <Button variant="ghost" icon="chevronLeft" disabled={slide === 0} onClick={() => setSlide((s) => s - 1)}>
              Zurück
            </Button>
            <span className="flex shrink-0 gap-1" role="img" aria-label={`Folie ${slide + 1} von ${slides.length}`}>
              {slides.map((s, i) => (
                <span key={s.key} className={`size-1.5 rounded-full ${i === slide ? 'bg-accent-2' : 'bg-line-strong'}`} aria-hidden="true" />
              ))}
            </span>
            <Button variant="secondary" iconRight="chevronRight" disabled={slide >= slides.length - 1} onClick={() => setSlide((s) => s + 1)}>
              Weiter
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}

function Big({ title, value, unit, children }: { title: string; value: string; unit?: string; children?: ReactNode }) {
  return (
    <div>
      <p className="px-eyebrow">{title}</p>
      <p className="px-display mt-4 text-7xl break-words sm:text-8xl">
        {value}
        {unit && <span className="ml-3 text-3xl text-muted">{unit}</span>}
      </p>
      {children && <p className="mt-4 text-muted">{children}</p>}
    </div>
  );
}

function Grid({ title, items, children }: { title: string; items: [string, string][]; children?: ReactNode }) {
  return (
    <div>
      <p className="px-eyebrow">{title}</p>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        {items.map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-bg/40 p-4">
            <dt className="text-xs text-faint">{k}</dt>
            <dd className="px-display mt-1 text-3xl break-words">{v}</dd>
          </div>
        ))}
      </dl>
      {children && <p className="mt-4 text-sm text-muted">{children}</p>}
    </div>
  );
}

function List({ title, items, children }: { title: string; items: string[]; children?: ReactNode }) {
  return (
    <div>
      <p className="px-eyebrow">{title}</p>
      <ol className="mt-4 flex flex-col gap-2">
        {items.map((t, i) => (
          <li key={i} className="flex items-baseline gap-3">
            <span className="px-display text-3xl text-accent-2">{i + 1}</span>
            <span className="text-lg break-words">{t}</span>
          </li>
        ))}
      </ol>
      {children && <p className="mt-4 text-sm text-muted">{children}</p>}
    </div>
  );
}
