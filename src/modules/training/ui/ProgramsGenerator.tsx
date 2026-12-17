import { useState } from 'react';
import { useNavigate } from 'react-router';
import { dayKey, formatLongDate } from '@/core/dates';
import { createId } from '@/core/ids';
import { useProfile } from '@/db/hooks';
import { useTestResults } from '@/db/trainingHooks';
import { useExerciseIndex } from '@/db/exerciseHooks';
import { addTestResult, applyPlanDraft, deleteTestResult, saveTemplate } from '@/db/trainingRepository';
import { EQUIPMENT, type EquipmentId } from '@/validation/profile';
import { TRAINING_MODES, type TrainingMode, type WorkoutTemplate } from '@/validation/training';
import { Button } from '@/ui/Button';
import { Badge, Card, CardHeader, EmptyState } from '@/ui/Card';
import { Dialog } from '@/ui/Dialog';
import { ChipGroup, NumberField, Segmented, Switch, toggleIn } from '@/ui/Form';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { availableEquipment, isAvailable } from '@/modules/exercises/library';
import { equipmentLabel } from '@/modules/exercises/ui';
import { buildPlan } from '../plan';
import { PROGRAMS, type ProgramDef } from '../programs';
import { estimateLevels, estimateMinutes, FOCUSES, generateWorkout, TRAVEL_EQUIPMENT_OPTIONS, type Focus } from '../generator';
import { PERF_TESTS, testProgress } from '../perfTests';
import { PlanPreview } from './TrainingHome';
import { useEquipment, useStartTraining } from './common';

const Loading = () => <div className="h-40 animate-pulse rounded-3xl bg-surface/60" aria-busy="true" aria-label="Lädt" />;

/* ───────────── Programs ───────────── */

export function ProgramsPage() {
  const profile = useProfile();
  const index = useExerciseIndex();
  const equipment = useEquipment();
  const toast = useToast();
  const navigate = useNavigate();
  const [preview, setPreview] = useState<{ program: ProgramDef; draft: ReturnType<typeof buildPlan> & { notes: string[] } } | null>(null);
  if (!profile || !index) return <Loading />;

  const open = (p: ProgramDef, seed = p.id) => {
    const draft = buildPlan({ name: p.name, source: `program:${p.id}`, specs: p.sessions, days: p.days, minutes: p.minutes, equipment, baseline: profile.baseline, now: new Date(), seed: `${seed}:${profile.createdAt}` });
    setPreview({ program: p, draft: { ...draft, notes: [p.description, 'Die Übungen wurden aus der Bibliothek passend zu deiner Ausrüstung und deinen Ausgangswerten gewählt. Du kannst jede Vorlage danach anpassen.'] } });
  };

  return (
    <div>
      <PageHeader eyebrow="Training" title="Programme">
        Fertige Wochenstrukturen. Die konkreten Übungen werden für deine Ausrüstung erzeugt – vor dem Übernehmen siehst du alles.
      </PageHeader>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {PROGRAMS.map((p) => {
          const missing = p.needs.filter((n) => !equipment.includes(n));
          const days = p.days.filter(Boolean).length;
          return (
            <li key={p.id} className="px-card flex flex-col gap-3 p-5">
              <div className="flex flex-wrap gap-1.5">
                <Badge tone="muted">{p.level}</Badge>
                <Badge tone="muted">{days}× pro Woche</Badge>
                <Badge tone="muted">ca. {p.minutes} min</Badge>
              </div>
              <h2 className="px-display text-2xl">{p.name}</h2>
              <p className="flex-1 text-sm text-muted">{p.description}</p>
              {missing.length > 0 && <p className="text-xs text-warning">Benötigt: {missing.map(equipmentLabel).join(', ')} (laut Profil nicht vorhanden)</p>}
              <Button variant="secondary" disabled={missing.length > 0} onClick={() => open(p)}>
                Vorschau
              </Button>
            </li>
          );
        })}
      </ul>
      {preview && (
        <Dialog open onClose={() => setPreview(null)} title={preview.program.name}>
          <PlanPreview
            draft={preview.draft}
            index={index}
            onCancel={() => setPreview(null)}
            onRegenerate={() => open(preview.program, createId('seed'))}
            onApply={() =>
              void applyPlanDraft(preview.draft.plan, preview.draft.templates)
                .then(() => {
                  toast('Programm übernommen und als aktiver Plan gesetzt.', 'success');
                  navigate('/training');
                })
                .catch(() => toast('Speichern fehlgeschlagen.', 'error'))
            }
          />
        </Dialog>
      )}
    </div>
  );
}

/* ───────────── Generator & travel mode ───────────── */

export function GeneratorPage() {
  const profile = useProfile();
  const index = useExerciseIndex();
  const ownEquipment = useEquipment();
  const start = useStartTraining();
  const toast = useToast();
  const navigate = useNavigate();
  const [focus, setFocus] = useState<Focus>('full');
  const [mode, setMode] = useState<TrainingMode>('standard');
  const [minutes, setMinutes] = useState<number | null>(30);
  const [intensity, setIntensity] = useState<'-1' | '0' | '1'>('0');
  const [travel, setTravel] = useState(false);
  const [travelEq, setTravelEq] = useState<EquipmentId[]>([]);
  const [seed, setSeed] = useState(() => createId('seed'));
  const [result, setResult] = useState<WorkoutTemplate | null>(null);
  if (!profile || !index) return <Loading />;

  const equipment = travel ? availableEquipment(travelEq) : ownEquipment;
  const modes = TRAINING_MODES.filter((m) => m.id !== 'free');
  const generate = (nextSeed = seed) => {
    const t = generateWorkout({
      focus,
      mode,
      minutes: minutes ?? 30,
      equipment,
      levels: estimateLevels(profile.baseline),
      intensity: Number(intensity) as -1 | 0 | 1,
      seed: nextSeed,
      now: new Date(),
      ...(travel ? { name: `Travel · ${FOCUSES.find((f) => f.id === focus)?.label} · ${minutes ?? 30} min` } : {}),
    });
    setResult(t);
  };

  return (
    <div>
      <PageHeader eyebrow="Training" title="Workout Generator">
        Regelbasiert und offline: wählt Übungen aus der Bibliothek, die zu deiner Ausrüstung und deinem Niveau passen. Keine KI, keine Internetverbindung.
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Schwerpunkt
            <select value={focus} onChange={(e) => setFocus(e.target.value as Focus)} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-4 text-text">
              {FOCUSES.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Trainingsart
            <select value={mode} onChange={(e) => setMode(e.target.value as TrainingMode)} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-4 text-text">
              {modes.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} – {m.hint}
                </option>
              ))}
            </select>
          </label>
          <NumberField label="Verfügbare Zeit" value={minutes} onChange={setMinutes} min={10} max={120} unit="min" />
          <Segmented label="Schwierigkeit" options={[{ id: '-1', label: 'Leichter' }, { id: '0', label: 'Passend' }, { id: '1', label: 'Etwas schwerer' }]} value={intensity} onChange={setIntensity} />
          <Switch label="Travel Mode" description="Nur Körpergewicht plus das, was du dabei hast." checked={travel} onChange={setTravel} />
          {travel && <ChipGroup label="Dabei" options={EQUIPMENT.filter((e) => TRAVEL_EQUIPMENT_OPTIONS.includes(e.id))} selected={travelEq} onToggle={(id) => setTravelEq((l) => toggleIn(l, id))} />}
          <Button icon="sparkle" onClick={() => generate()}>
            Workout erstellen
          </Button>
        </Card>
        <div className="min-w-0 xl:col-span-2">
          {!result ? (
            <EmptyState icon="sparkle" title="Noch kein Workout erstellt">
              Wähle Schwerpunkt, Art und Zeit und tippe auf „Workout erstellen“.
            </EmptyState>
          ) : (
            <Card>
              <CardHeader icon="list" title={result.name} meta={`ca. ${estimateMinutes(result.items, index, result.interval)} min${result.interval ? ` · ${result.interval.rounds} Runden ${result.interval.workSec}/${result.interval.restSec} s` : ''}`} />
              {result.items.length === 0 ? (
                <EmptyState icon="info" title="Keine passenden Übungen gefunden">Mit dieser Ausrüstung gibt es für den Schwerpunkt keine Übungen. Wähle einen anderen Schwerpunkt.</EmptyState>
              ) : (
                <ul className="flex flex-col gap-1.5 text-sm">
                  {result.items.map((i) => {
                    const ex = index.get(i.exerciseId);
                    return (
                      <li key={i.id} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 rounded-xl bg-bg/40 px-3 py-2">
                        <span className="w-20 shrink-0 text-xs text-faint">{i.block === 'warmup' ? 'Aufwärmen' : i.block === 'cooldown' ? 'Cooldown' : i.group ? `Gruppe ${i.group}` : 'Haupt'}</span>
                        <span className="min-w-0 flex-1 font-medium break-words">{ex?.name}</span>
                        <span className="text-xs text-muted">{result.interval && i.block === 'main' ? 'Intervall' : `${i.sets} × ${i.reps ? `${i.reps[0]}–${i.reps[1]}` : `${i.seconds} s`}`}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <Button icon="play" disabled={!result.items.length} onClick={() => void start({ template: result, index })}>
                  Jetzt starten
                </Button>
                <Button
                  variant="secondary"
                  icon="check"
                  disabled={!result.items.length}
                  onClick={() =>
                    void saveTemplate(result)
                      .then(() => {
                        toast('Als Vorlage gespeichert.', 'success');
                        navigate(`/training/vorlagen/${result.id}`);
                      })
                      .catch(() => toast('Speichern fehlgeschlagen.', 'error'))
                  }
                >
                  Als Vorlage speichern
                </Button>
                <Button
                  variant="ghost"
                  icon="swap"
                  onClick={() => {
                    const s = createId('seed');
                    setSeed(s);
                    generate(s);
                  }}
                >
                  Andere Übungen
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

/* ───────────── Performance tests ───────────── */

export function TestsPage() {
  const results = useTestResults();
  const equipment = useEquipment();
  const index = useExerciseIndex();
  const toast = useToast();
  const [active, setActive] = useState<string | null>(null);
  const [value, setValue] = useState<number | null>(null);
  const [rested, setRested] = useState(true);
  const [warm, setWarm] = useState(true);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  if (!results || !index) return <Loading />;
  const test = PERF_TESTS.find((t) => t.id === active);

  const save = async () => {
    if (!test || value === null) return;
    try {
      await addTestResult({ id: createId('test'), testId: test.id, date: dayKey(new Date()), value, rested, warmedUp: warm, note: '', createdAt: new Date().toISOString() });
      toast('Ergebnis gespeichert.', 'success');
      setActive(null);
      setValue(null);
    } catch {
      toast('Speichern fehlgeschlagen.', 'error');
    }
  };

  return (
    <div>
      <PageHeader eyebrow="Training" title="Leistungstests">
        Freiwillig. Kein Test bis zur Erschöpfung: Beende bei der ersten unsauberen Wiederholung. Verglichen wird nur mit deinen eigenen früheren Ergebnissen.
      </PageHeader>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {PERF_TESTS.map((t) => {
          const p = testProgress(results, t.id);
          const ex = index.get(t.exerciseId);
          const can = t.needs.every((n) => equipment.includes(n)) && (!ex || isAvailable(ex, equipment));
          const list = results.filter((r) => r.testId === t.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
          return (
            <li key={t.id} className="px-card flex flex-col gap-3 p-5">
              <h2 className="px-display text-2xl">{t.name}</h2>
              {p.count === 0 ? (
                <p className="text-sm text-faint">Noch kein Ergebnis.</p>
              ) : (
                <dl className="grid grid-cols-3 gap-2 text-sm">
                  <div className="rounded-xl bg-bg/40 p-2">
                    <dt className="text-xs text-faint">Erstes</dt>
                    <dd className="font-semibold">
                      {p.first!.value} {t.unit}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-bg/40 p-2">
                    <dt className="text-xs text-faint">Letztes</dt>
                    <dd className="font-semibold">
                      {p.last!.value} {t.unit}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-bg/40 p-2">
                    <dt className="text-xs text-faint">Bestes</dt>
                    <dd className="font-semibold">
                      {p.best!.value} {t.unit}
                    </dd>
                  </div>
                </dl>
              )}
              {list.length > 0 && (
                <details className="text-sm">
                  <summary className="min-h-11 cursor-pointer content-center text-muted">Alle {list.length} Ergebnisse</summary>
                  <ul className="mt-1 flex flex-col gap-1">
                    {list.map((r) => (
                      <li key={r.id} className="flex items-center gap-2">
                        <span className="flex-1">
                          {new Date(`${r.date}T12:00:00`).toLocaleDateString('de-DE')}: {r.value} {t.unit}
                          {!r.rested || !r.warmedUp ? <span className="text-xs text-faint"> ({[!r.rested && 'nicht ausgeruht', !r.warmedUp && 'nicht aufgewärmt'].filter(Boolean).join(', ')})</span> : null}
                        </span>
                        <Button variant="ghost" className="!px-3" onClick={() => setConfirmDel(r.id)}>
                          Löschen
                        </Button>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              {!can && <p className="text-xs text-warning">Benötigt: {t.needs.map(equipmentLabel).join(', ')}</p>}
              <Button variant="secondary" disabled={!can} onClick={() => setActive(t.id)}>
                Test eintragen
              </Button>
            </li>
          );
        })}
      </ul>
      {test && (
        <Dialog
          open
          onClose={() => setActive(null)}
          title={test.name}
          footer={
            <>
              <Button variant="ghost" onClick={() => setActive(null)}>
                Abbrechen
              </Button>
              <Button icon="check" disabled={value === null} onClick={() => void save()}>
                Speichern
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-4 text-sm">
            <ol className="flex list-decimal flex-col gap-1 pl-5 text-muted">
              {test.instructions.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
            <NumberField label={`Ergebnis (${test.unit})`} value={value} onChange={setValue} min={0} max={test.unit === 's' ? 3600 : 1000} unit={test.unit} />
            <Switch label="Ausgeruht" checked={rested} onChange={setRested} />
            <Switch label="Aufgewärmt" checked={warm} onChange={setWarm} />
            <p className="text-xs text-faint">{formatLongDate(new Date())}</p>
          </div>
        </Dialog>
      )}
      <Dialog
        open={confirmDel !== null}
        onClose={() => setConfirmDel(null)}
        title="Ergebnis löschen?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDel(null)}>
              Abbrechen
            </Button>
            <Button variant="danger" onClick={() => void deleteTestResult(confirmDel!).then(() => setConfirmDel(null))}>
              Löschen
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">Das Ergebnis wird dauerhaft gelöscht.</p>
      </Dialog>
    </div>
  );
}
