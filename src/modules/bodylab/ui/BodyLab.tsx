import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { dayKey } from '@/core/dates';
import { useSettings } from '@/db/hooks';
import { useExerciseIndex, useExerciseList } from '@/db/exerciseHooks';
import { useCompletedSessions } from '@/db/trainingHooks';
import type { MuscleId } from '@/validation/training';
import { Button, ButtonLink, IconButton } from '@/ui/Button';
import { Card, CardHeader, EmptyState } from '@/ui/Card';
import { ChipGroup, Segmented, TextField, toggleIn } from '@/ui/Form';
import { PageHeader } from '@/ui/PageHeader';
import { loadAnatomy, type Detail } from '../anatomyFile';
import { LEVELS, levelOf, maxSets, muscleUse, type MuscleUse } from '../muscleMap';
import { LAYERS, searchStructures, structureById, STRUCTURES, type LayerId, type Structure } from '../structures';
import type { AnatomyScene, AnatomyView } from './anatomyScene';
import { resolveQuality } from './quality';

const Loading = () => <div className="h-40 animate-pulse rounded-3xl bg-surface/60" aria-busy="true" aria-label="Lädt" />;
const fmtDay = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
const NONE: ReadonlySet<string> = new Set();

/* ───────────── 3D viewer ───────────── */

const DETAIL: Record<'performance' | 'balanced' | 'ultra', Detail> = { performance: 'low', balanced: 'medium', ultra: 'high' };

function AnatomyViewer({ view, onPick, focus }: { view: AnatomyView; onPick: (id: string | null) => void; focus: ReadonlySet<string> | null }) {
  const settings = useSettings();
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const scene = useRef<AnatomyScene | null>(null);
  const viewRef = useRef(view);
  const pick = useRef(onPick);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);
  useEffect(() => {
    viewRef.current = view;
    scene.current?.apply(view);
  }, [view]);
  useEffect(() => {
    if (focus?.size) scene.current?.focus(focus);
  }, [focus]);

  useEffect(() => {
    const ctrl = new AbortController();
    let observer: ResizeObserver | null = null;
    const quality = resolveQuality(settings.graphics);
    const fail = (text: string) => {
      if (ctrl.signal.aborted) return;
      setMessage(text);
      setState('error');
    };
    Promise.all([import('./anatomyScene'), loadAnatomy(DETAIL[quality], ctrl.signal)])
      .then(([m, anatomy]) => {
        if (ctrl.signal.aborted || !canvas.current || !box.current) return;
        const el = box.current;
        const s = m.createAnatomyScene(canvas.current, anatomy, quality, (id) => pick.current(id), () => fail('Die 3D-Ansicht wurde vom Gerät beendet, wahrscheinlich wegen zu wenig Speicher.'));
        scene.current = s;
        const size = () => s.stage.resize(el.clientWidth, el.clientHeight);
        size();
        s.resetCamera();
        s.apply(viewRef.current);
        observer = new ResizeObserver(size);
        observer.observe(el);
        setState('ready');
      })
      .catch((e: unknown) => fail(e instanceof TypeError ? 'Das 3D-Modell ist noch nicht geladen. Beim ersten Mal ist eine Internetverbindung nötig.' : e instanceof Error && e.message.includes('WebGL') ? 'Dein Browser zeigt keine 3D-Inhalte an.' : e instanceof Error ? e.message : 'Das 3D-Modell konnte nicht geladen werden.'));
    return () => {
      ctrl.abort();
      observer?.disconnect();
      scene.current?.dispose();
      scene.current = null;
    };
  }, [settings.graphics, attempt]);

  const cam = (azimuth: number) => scene.current?.resetCamera(azimuth);
  return (
    <Card className="min-w-0 !p-3">
      <div ref={box} className="relative h-[62dvh] min-h-80 lg:h-[72dvh]">
        {/* A new key gives a fresh canvas after a lost context. */}
        <canvas key={attempt} ref={canvas} role="img" aria-label="3D-Anatomiemodell. Ziehen zum Drehen, zwei Finger zum Zoomen und Verschieben, Antippen zum Auswählen. Alle Strukturen stehen auch in der Liste." className={`h-full w-full touch-none ${state === 'ready' ? '' : 'opacity-0'}`} />
        {state === 'loading' && (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-muted" role="status">
            3D-Modell wird geladen …
          </p>
        )}
        {state === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-sm" role="alert">
            <p>{message}</p>
            <p className="text-muted">Die Liste mit Erklärungen funktioniert trotzdem.</p>
            <Button
              variant="secondary"
              onClick={() => {
                setState('loading');
                setAttempt((a) => a + 1);
              }}
            >
              Noch einmal versuchen
            </Button>
          </div>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-1">
        {(
          [
            ['Vorn', 0],
            ['Hinten', 180],
            ['Links', 90],
            ['Rechts', 270],
          ] as const
        ).map(([label, a]) => (
          <Button key={label} variant="ghost" className="!min-h-11 !px-3" disabled={state !== 'ready'} onClick={() => cam(a)}>
            {label}
          </Button>
        ))}
        <IconButton icon="plus" label="Vergrößern" disabled={state !== 'ready'} onClick={() => scene.current?.stage.zoom(0.75)} />
        <IconButton icon="minus" label="Verkleinern" disabled={state !== 'ready'} onClick={() => scene.current?.stage.zoom(1.33)} />
      </div>
    </Card>
  );
}

const Source = () => (
  <p className="mt-4 text-xs text-faint">
    3D-Daten: „BodyParts3D“, ©{' '}
    <a className="underline" href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html" target="_blank" rel="noreferrer noopener">
      The Database Center for Life Science
    </a>
    , Lizenz{' '}
    <a className="underline" href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noreferrer noopener">
      CC BY 4.0
    </a>
    , verkleinert und eine Körperhälfte gespiegelt. Allgemeines Modell, nicht dein Körper.
  </p>
);

/* ───────────── Anatomy ───────────── */

export function AnatomyPage() {
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('teil');
  const selected = selectedId ? (structureById(selectedId) ?? null) : null;
  const [layers, setLayers] = useState<LayerId[]>(['muscle', 'bone', 'tendon']);
  const [isolate, setIsolate] = useState(false);
  const [query, setQuery] = useState('');
  const group = useMemo(() => {
    if (!selected) return NONE;
    return new Set([selected.id]);
  }, [selected]);
  const [wholeGroup, setWholeGroup] = useState(false);
  const shown = useMemo(() => (wholeGroup && selected?.muscle ? new Set(STRUCTURES.filter((s) => s.muscle === selected.muscle).map((s) => s.id)) : group), [wholeGroup, selected, group]);
  const view = useMemo<AnatomyView>(() => ({ layers: new Set(layers), isolated: isolate && shown.size ? shown : null, selected: shown, colors: null }), [layers, isolate, shown]);
  const [focus, setFocus] = useState<ReadonlySet<string> | null>(null);
  const results = searchStructures(query);

  const select = (id: string | null, move = false) => {
    setIsolate(false);
    setWholeGroup(false);
    setParams(id ? { teil: id } : {}, { replace: true });
    if (id && move) setFocus(new Set([id]));
  };

  return (
    <div>
      <PageHeader eyebrow="Body Lab" title="3D-Anatomie">
        Drehen, zoomen und antippen. Muskeln, Knochen, Sehnen und Gelenke einzeln ein- und ausblenden.
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        <ButtonLink to="/bodylab/muskelkarte" icon="flame">
          Muskelkarte
        </ButtonLink>
        <ButtonLink to="/bodylab/animationen" icon="play">
          Übungsanimationen
        </ButtonLink>
        <ButtonLink to="/bodylab/technik" icon="target">
          Techniklabor
        </ButtonLink>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-3">
          <AnatomyViewer view={view} onPick={select} focus={focus} />
          <Card className="mt-4">
            <ChipGroup label="Ebenen" options={LAYERS} selected={layers} onToggle={(l) => setLayers(toggleIn(layers, l))} />
            <p className="mt-2 text-xs text-faint">Tiefe Muskeln siehst du, wenn du sie in der Liste wählst oder allein zeigst. Gelenke sind als blaue Kugeln vereinfacht.</p>
          </Card>
        </div>
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          {selected ? (
            <StructureCard
              s={selected}
              isolate={isolate}
              wholeGroup={wholeGroup}
              onIsolate={() => {
                setIsolate(!isolate);
                setFocus(new Set(shown));
              }}
              onGroup={() => setWholeGroup(!wholeGroup)}
              onClose={() => select(null)}
            />
          ) : (
            <EmptyState icon="target" title="Nichts ausgewählt">
              Tippe im Modell auf eine Stelle oder wähle unten aus der Liste.
            </EmptyState>
          )}
          <Card className="min-w-0">
            <CardHeader icon="list" title="Alle Strukturen" meta={`${results.length} von ${STRUCTURES.length}`} />
            <TextField label="Suche" value={query} onChange={setQuery} maxLength={40} placeholder="z. B. Schulter oder Bizeps" />
            <div className="mt-3 flex max-h-96 flex-col gap-4 overflow-y-auto">
              {LAYERS.map((l) => {
                const list = results.filter((s) => s.layer === l.id);
                if (!list.length) return null;
                return (
                  <section key={l.id}>
                    <h3 className="px-eyebrow mb-1.5">{l.label}</h3>
                    <ul className="flex flex-col gap-1">
                      {list.map((s) => (
                        <li key={s.id}>
                          <button type="button" aria-pressed={s.id === selectedId} onClick={() => select(s.id, true)} className={`flex min-h-11 w-full flex-col justify-center rounded-xl px-3 py-1.5 text-left text-sm transition ${s.id === selectedId ? 'bg-accent/20 ring-1 ring-accent/50' : 'bg-bg/40 hover:bg-surface-2'}`}>
                            <span className="font-medium">{s.name}</span>
                            <span className="text-xs text-faint italic">{s.latin}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
              {!results.length && <p className="text-sm text-muted">Nichts gefunden.</p>}
            </div>
          </Card>
        </div>
      </div>
      <Source />
    </div>
  );
}

function StructureCard({ s, isolate, wholeGroup, onIsolate, onGroup, onClose }: { s: Structure; isolate: boolean; wholeGroup: boolean; onIsolate: () => void; onGroup: () => void; onClose: () => void }) {
  const siblings = s.muscle ? STRUCTURES.filter((x) => x.muscle === s.muscle).length : 1;
  return (
    <Card className="min-w-0">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1" aria-live="polite">
          <h2 className="px-display text-2xl break-words">{s.name}</h2>
          <p className="text-sm text-faint italic">{s.latin}</p>
        </div>
        <IconButton icon="close" label="Auswahl aufheben" onClick={onClose} />
      </div>
      <p className="mt-3 text-sm">{s.text}</p>
      {s.schematic && <p className="mt-2 text-xs text-faint">Im Modell nur als Markierung gezeigt.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="secondary" icon={isolate ? 'eyeOff' : 'eye'} aria-pressed={isolate} onClick={onIsolate}>
          {isolate ? 'Alles zeigen' : 'Allein zeigen'}
        </Button>
        {siblings > 1 && (
          <Button variant="ghost" aria-pressed={wholeGroup} onClick={onGroup}>
            {wholeGroup ? 'Nur diesen Muskel' : 'Ganze Muskelgruppe'}
          </Button>
        )}
      </div>
      {s.muscle ? <MuscleInfo muscle={s.muscle} /> : s.layer === 'muscle' ? <p className="mt-4 text-xs text-faint">Dieser Muskel wird in der Übungsbibliothek nicht einzeln geführt. Deshalb zeigt die App dafür keinen Trainingsverlauf.</p> : null}
    </Card>
  );
}

function MuscleInfo({ muscle }: { muscle: MuscleId }) {
  const list = useExerciseList();
  const index = useExerciseIndex();
  const sessions = useCompletedSessions();
  const [today] = useState(() => dayKey(new Date()));
  const use = useMemo(() => (sessions && index ? muscleUse(sessions, null, today, index).get(muscle) : undefined), [sessions, index, today, muscle]);
  if (!list || !use) return <Loading />;
  const exercises = list.filter((e) => e.primary.includes(muscle)).sort((a, b) => a.difficulty - b.difficulty);
  return (
    <>
      <section className="mt-5">
        <h3 className="px-eyebrow mb-2">Dein Training: {use.label}</h3>
        <UseText use={use} />
      </section>
      <section className="mt-5">
        <h3 className="px-eyebrow mb-2">Passende Übungen</h3>
        <ul className="flex flex-col gap-1">
          {exercises.slice(0, 6).map((e) => (
            <li key={e.id}>
              <Link to={`/uebungen/${e.id}`} className="flex min-h-11 items-center rounded-xl bg-bg/40 px-3 text-sm hover:bg-surface-2">
                {e.name}
              </Link>
            </li>
          ))}
        </ul>
        {exercises.length > 6 && <p className="mt-2 text-xs text-faint">{exercises.length - 6} weitere in der Übungsbibliothek.</p>}
      </section>
    </>
  );
}

function UseText({ use }: { use: MuscleUse }) {
  if (!use.sets) return <p className="text-sm text-muted">{use.assistSets ? `Noch keine Übung mit diesem Schwerpunkt eingetragen. In ${use.assistSets} Sätzen hat die Gruppe unterstützt.` : 'Noch kein Training dafür eingetragen.'}</p>;
  return (
    <div className="text-sm">
      <p>
        {use.sets} {use.sets === 1 ? 'Satz' : 'Sätze'} an {use.days} {use.days === 1 ? 'Tag' : 'Tagen'}
        {use.assistSets ? `, dazu ${use.assistSets} unterstützend` : ''}. Zuletzt am {fmtDay(use.last!)}.
      </p>
      <ul className="mt-2 flex flex-col gap-1">
        {use.exercises.slice(0, 5).map((e) => (
          <li key={e.id} className="flex justify-between gap-3 text-muted">
            <span className="min-w-0 break-words">{e.name}</span>
            <span className="shrink-0">{e.sets} Sätze</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────────── Muscle map ───────────── */

const PERIODS = [
  { id: '7', label: '7 Tage' },
  { id: '30', label: '30 Tage' },
  { id: '90', label: '90 Tage' },
  { id: 'all', label: 'Alles' },
] as const;
const MAP_LAYERS: ReadonlySet<LayerId> = new Set(['muscle', 'bone']);

export function MuscleMapPage() {
  const sessions = useCompletedSessions();
  const index = useExerciseIndex();
  const [now] = useState(() => new Date());
  const [period, setPeriod] = useState<(typeof PERIODS)[number]['id']>('30');
  const [muscle, setMuscle] = useState<MuscleId | null>(null);
  const use = useMemo(() => {
    if (!sessions || !index) return null;
    const from = period === 'all' ? null : dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - Number(period) + 1, 12));
    return muscleUse(sessions, from, dayKey(now), index);
  }, [sessions, index, period, now]);
  const max = use ? maxSets(use) : 0;
  const view = useMemo<AnatomyView>(() => {
    const colors = new Map<string, string>();
    for (const s of STRUCTURES) if (s.muscle && use) colors.set(s.id, LEVELS[levelOf(use.get(s.muscle)!.sets, max)].color);
    return { layers: MAP_LAYERS, isolated: null, selected: muscle ? new Set(STRUCTURES.filter((s) => s.muscle === muscle).map((s) => s.id)) : NONE, colors };
  }, [use, max, muscle]);
  if (!use) return <Loading />;
  const rows = [...use.values()].filter((u) => u.id !== 'cardio').sort((a, b) => b.sets - a.sets || a.label.localeCompare(b.label, 'de'));
  const current = muscle ? use.get(muscle)! : null;
  return (
    <div>
      <PageHeader eyebrow="Body Lab" title="Muskelkarte">
        Zeigt, wie sich deine eingetragenen Sätze auf die Muskelgruppen verteilen. Gezählt wird jede Übung bei ihren Hauptmuskeln.
      </PageHeader>
      <Card className="mb-4">
        <Segmented label="Zeitraum" options={PERIODS} value={period} onChange={setPeriod} />
      </Card>
      {max === 0 && (
        <div className="mb-4">
          <EmptyState icon="training" title="In diesem Zeitraum ist nichts eingetragen">
            Nach dem ersten Training färbt sich die Karte.
          </EmptyState>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-3">
          <AnatomyViewer view={view} onPick={(id) => setMuscle(id ? (structureById(id)?.muscle ?? null) : null)} focus={null} />
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted" aria-label="Legende">
            {LEVELS.map((l) => (
              <li key={l.label} className="flex items-center gap-1.5">
                <span className="size-3 rounded-full" style={{ background: l.color }} aria-hidden="true" />
                {l.label}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-faint">Verglichen wird mit deiner meisttrainierten Gruppe in diesem Zeitraum. Die Karte misst keine Muskelaktivierung, Muskelmasse oder Erholung.</p>
        </div>
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          {current && (
            <Card>
              <CardHeader icon="target" title={current.label} action={<IconButton icon="close" label="Auswahl aufheben" onClick={() => setMuscle(null)} />} />
              <UseText use={current} />
            </Card>
          )}
          <Card className="min-w-0">
            <CardHeader icon="analysis" title="Verteilung" meta="Sätze als Hauptmuskel" />
            <ul className="flex flex-col gap-1">
              {rows.map((u) => (
                <li key={u.id}>
                  <button type="button" aria-pressed={muscle === u.id} onClick={() => setMuscle(muscle === u.id ? null : u.id)} className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm ${muscle === u.id ? 'bg-accent/20 ring-1 ring-accent/50' : 'bg-bg/40 hover:bg-surface-2'}`}>
                    <span className="size-3 shrink-0 rounded-full" style={{ background: LEVELS[levelOf(u.sets, max)].color }} aria-hidden="true" />
                    <span className="min-w-0 flex-1 break-words">{u.label}</span>
                    <span className={u.sets ? 'font-semibold' : 'text-faint'}>{u.sets || 'nichts eingetragen'}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      <Source />
    </div>
  );
}
