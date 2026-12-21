import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { createId } from '@/core/ids';
import { useProfile } from '@/db/hooks';
import { useCompletedSessions, useCustomExercises, useMedia } from '@/db/trainingHooks';
import { useExerciseIndex, useExerciseList } from '@/db/exerciseHooks';
import { addMedia, deleteMedia, removeCustomExercise, saveCustomExercise } from '@/db/trainingRepository';
import { EQUIPMENT, type EquipmentId } from '@/validation/profile';
import { CATEGORIES, MUSCLES, PATTERNS, customExerciseSchema, type CategoryId, type CustomExercise, type Exercise, type MediaAsset, type MuscleId, type PatternId } from '@/validation/training';
import { Button, ButtonLink, IconButton } from '@/ui/Button';
import { Card, CardHeader, EmptyState } from '@/ui/Card';
import { Dialog } from '@/ui/Dialog';
import { ChipGroup, Segmented, Switch, TextField, toggleIn } from '@/ui/Form';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { availableEquipment, emptyFilter, filterExercises, isAvailable, progressionOf, type ExerciseFilter } from './library';
import { ExerciseDetails, ExerciseRow, FilterBar } from './ui';
import { motionForExercise } from '@/modules/bodylab/motion/motions';
import { MotionViewer } from '@/modules/bodylab/ui/MotionViewer';

const Loading = () => <div className="h-40 animate-pulse rounded-3xl bg-surface/60" aria-busy="true" aria-label="Lädt" />;
const PAGE = 60;

export function LibraryPage() {
  const list = useExerciseList();
  const profile = useProfile();
  const [filter, setFilter] = useState<ExerciseFilter>(emptyFilter);
  const [limit, setLimit] = useState(PAGE);
  const equipment = useMemo(() => availableEquipment(profile?.equipment ?? []), [profile?.equipment]);
  const results = useMemo(() => (list ? filterExercises(list, filter) : []), [list, filter]);
  if (!list) return <Loading />;
  return (
    <div>
      <PageHeader
        eyebrow="Bibliothek"
        title="Übungen"
        action={
          <ButtonLink to="/uebungen/neu" variant="primary" icon="plus">
            Eigene Übung
          </ButtonLink>
        }
      >
        {list.length} Übungen mit Ausführung, typischen Fehlern, Sicherheitshinweisen und Progressionen.
      </PageHeader>
      <Card className="mb-4">
        <FilterBar
          filter={filter}
          onChange={(f) => {
            setFilter(f);
            setLimit(PAGE);
          }}
          equipment={equipment}
        />
      </Card>
      <p className="mb-2 text-sm text-muted" aria-live="polite">
        {results.length} Treffer
      </p>
      {results.length === 0 ? (
        <EmptyState icon="search" title="Keine Übung gefunden">
          Filter lockern oder eine eigene Übung anlegen.
        </EmptyState>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
            {results.slice(0, limit).map((ex) => (
              <li key={ex.id}>
                <Link to={`/uebungen/${ex.id}`} className="block">
                  <ExerciseRow ex={ex} available={isAvailable(ex, equipment)} />
                </Link>
              </li>
            ))}
          </ul>
          {results.length > limit && (
            <Button variant="secondary" className="mt-4" onClick={() => setLimit((l) => l + PAGE)}>
              Weitere {Math.min(PAGE, results.length - limit)} anzeigen
            </Button>
          )}
        </>
      )}
    </div>
  );
}

function MediaThumb({ asset, onDelete }: { asset: MediaAsset; onDelete?: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const u = URL.createObjectURL(asset.blob);
    // An object URL is an external resource: created and revoked with the effect lifecycle.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [asset.blob]);
  return (
    <figure className="relative overflow-hidden rounded-xl bg-bg/40">
      {url && (asset.kind === 'image' ? <img src={url} alt={asset.name} className="aspect-video w-full object-cover" /> : <video src={url} controls playsInline className="aspect-video w-full bg-black" aria-label={asset.name} />)}
      <figcaption className="flex items-center gap-2 px-3 py-1.5 text-xs text-muted">
        <span className="flex-1 truncate">{asset.name}</span>
        {onDelete && <IconButton icon="trash" label={`${asset.name} löschen`} onClick={onDelete} />}
      </figcaption>
    </figure>
  );
}

export function ExercisePage() {
  const { id } = useParams();
  const index = useExerciseIndex();
  const profile = useProfile();
  const media = useMedia(id);
  const navigate = useNavigate();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  if (!index || media === undefined) return <Loading />;
  const ex = id ? index.get(id) : undefined;
  if (!ex) return <EmptyState icon="grid" title="Übung nicht gefunden">Vielleicht wurde sie gelöscht.</EmptyState>;
  const equipment = availableEquipment(profile?.equipment ?? []);
  const prog = progressionOf(ex, index, equipment);
  const archived = ex.custom && (ex as CustomExercise).archived;
  const motion = motionForExercise(ex.id);
  return (
    <div>
      <PageHeader eyebrow={ex.custom ? 'Eigene Übung' : 'Übung'} title={ex.name}>
        {ex.nameEn && ex.nameEn !== ex.name ? ex.nameEn : null}
        {archived ? ' · archiviert' : ''}
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          {motion && (
            <section className="mb-6">
              <h3 className="px-eyebrow mb-2">Animation</h3>
              <MotionViewer motion={motion} exercise={ex} />
            </section>
          )}
          <ExerciseDetails ex={ex} />
          {media.length === 0 && motion ? null : media.length === 0 ? (
            <p className="mt-5 rounded-xl border border-dashed border-line-strong px-4 py-3 text-xs text-faint">
              Keine Fotos oder Videos hinterlegt – die Ausführung ist nur als Text beschrieben. {ex.custom ? 'Medien kannst du beim Bearbeiten hinzufügen.' : 'Für diese Übung gibt es noch keine geprüfte 3D-Animation.'}
            </p>
          ) : (
            <section className="mt-5">
              <h3 className="px-eyebrow mb-2">Eigene Fotos & Videos</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {media.map((m) => (
                  <MediaThumb key={m.id} asset={m} />
                ))}
              </div>
            </section>
          )}
        </Card>
        <div className="flex flex-col gap-4">
          <ExerciseHistory exerciseId={ex.id} measure={ex.measure} />
          <Card>
            <CardHeader icon="analysis" title="Progression" />
            <ProgList title="Leichter" list={prog.easier} />
            <ProgList title="Schwerer" list={prog.harder} />
            {!prog.easier.length && !prog.harder.length && <p className="text-sm text-faint">Keine Varianten mit deiner Ausrüstung hinterlegt.</p>}
          </Card>
          {ex.custom && (
            <Card>
              <div className="flex flex-col gap-2">
                <ButtonLink to={`/uebungen/${ex.id}/bearbeiten`} icon="edit">
                  Bearbeiten
                </ButtonLink>
                <Button variant="ghost" icon="trash" onClick={() => setConfirm(true)}>
                  Löschen
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>
      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Übung löschen?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Abbrechen
            </Button>
            <Button
              variant="danger"
              onClick={() =>
                void removeCustomExercise(ex.id).then((r) => {
                  toast(r === 'archived' ? 'Übung archiviert – sie wird in Verlauf oder Vorlagen noch verwendet.' : 'Übung gelöscht.', 'success');
                  navigate('/uebungen');
                })
              }
            >
              Löschen
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">Wird die Übung in Vorlagen oder im Verlauf verwendet, wird sie nur archiviert (ausgeblendet), damit dein Verlauf lesbar bleibt. Sonst werden Übung und Medien dauerhaft gelöscht.</p>
      </Dialog>
    </div>
  );
}

function ExerciseHistory({ exerciseId, measure }: { exerciseId: string; measure: 'reps' | 'time' }) {
  const sessions = useCompletedSessions();
  if (!sessions) return null;
  const rows = sessions
    .map((s) => ({ s, sets: s.items.filter((i) => i.exerciseId === exerciseId).flatMap((i) => i.sets.filter((x) => x.done)) }))
    .filter((r) => r.sets.length > 0);
  const fmt = (x: { reps: number | null; seconds: number | null; weightKg: number | null }) => {
    const v = measure === 'reps' ? (x.reps !== null ? `${x.reps}` : '–') : x.seconds !== null ? `${x.seconds} s` : '–';
    return x.weightKg ? `${v} (+${x.weightKg} kg)` : v;
  };
  return (
    <Card>
      <CardHeader icon="history" title="Dein Verlauf" meta={rows.length ? `${rows.length} Einheit(en)` : undefined} />
      {rows.length === 0 ? (
        <p className="text-sm text-faint">Noch nicht trainiert.</p>
      ) : (
        <ul className="flex flex-col gap-1.5 text-sm">
          {rows.slice(0, 6).map(({ s, sets }) => (
            <li key={s.id}>
              <Link to={`/training/einheit/${s.id}`} className="flex min-h-11 flex-wrap items-center gap-x-3 rounded-xl bg-bg/40 px-3 py-2 hover:bg-surface-2">
                <span className="text-xs text-faint">{new Date(s.startedAt).toLocaleDateString('de-DE')}</span>
                <span className="flex-1">{sets.map(fmt).join(' · ')}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function ProgList({ title, list }: { title: string; list: Exercise[] }) {
  if (!list.length) return null;
  return (
    <section className="mb-3">
      <h3 className="mb-1.5 text-xs font-semibold text-faint">{title}</h3>
      <ul className="flex flex-col gap-1.5">
        {list.map((e) => (
          <li key={e.id}>
            <Link to={`/uebungen/${e.id}`} className="flex min-h-11 items-center rounded-xl bg-bg/40 px-3 text-sm font-medium hover:bg-surface-2">
              {e.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ───────────── Editor for own exercises ───────────── */

const lines = (s: string) =>
  s
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

export function ExerciseEditorPage() {
  const { id } = useParams();
  const custom = useCustomExercises();
  if (!custom) return <Loading />;
  const existing = id ? custom.find((c) => c.id === id) : undefined;
  if (id && !existing) return <EmptyState icon="grid" title="Nur eigene Übungen sind bearbeitbar">Eingebaute Übungen kannst du als Vorlage für eine eigene Übung nutzen.</EmptyState>;
  return <Editor key={existing?.id ?? 'new'} existing={existing} />;
}

function Editor({ existing }: { existing: CustomExercise | undefined }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [id] = useState(() => existing?.id ?? createId('custom').toLowerCase().replace(/[^a-z0-9-_]/g, '-').slice(0, 60));
  const media = useMedia(id);
  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [category, setCategory] = useState<CategoryId>(existing?.category ?? 'core');
  const [pattern, setPattern] = useState<PatternId>(existing?.pattern ?? 'isolation');
  const [primary, setPrimary] = useState<MuscleId[]>(existing?.primary ?? []);
  const [secondary, setSecondary] = useState<MuscleId[]>(existing?.secondary ?? []);
  const [requires, setRequires] = useState<EquipmentId[]>(existing?.requires ?? []);
  const [measure, setMeasure] = useState<'reps' | 'time'>(existing?.measure ?? 'reps');
  const [perSide, setPerSide] = useState(existing?.perSide ?? false);
  const [difficulty, setDifficulty] = useState(String(existing?.difficulty ?? 2) as '1' | '2' | '3' | '4' | '5');
  const [steps, setSteps] = useState(existing?.steps.join('\n') ?? '');
  const [mistakes, setMistakes] = useState(existing?.mistakes.join('\n') ?? '');
  const [safety, setSafety] = useState(existing?.safety.join('\n') ?? '');
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    const iso = new Date().toISOString();
    const candidate = {
      id,
      name,
      nameEn: '',
      description,
      difficulty: Number(difficulty),
      category,
      pattern,
      primary,
      secondary: secondary.filter((m) => !primary.includes(m)),
      requires: requires.filter((r) => r !== 'none'),
      requiresAny: [],
      measure,
      perSide,
      steps: lines(steps),
      mistakes: lines(mistakes),
      safety: lines(safety),
      easier: [],
      harder: [],
      family: 'custom',
      level: 1,
      sources: ['Eigene Übung (vom Nutzer angelegt)'],
      custom: true,
      mediaIds: (media ?? []).map((m) => m.id),
      archived: false,
      createdAt: existing?.createdAt ?? iso,
      updatedAt: iso,
      schemaVersion: 1,
    };
    const r = customExerciseSchema.safeParse(candidate);
    if (!r.success) {
      setError('Bitte ausfüllen: Name, Beschreibung, mindestens ein Hauptmuskel, mindestens zwei Ausführungsschritte, ein typischer Fehler und ein Sicherheitshinweis (je Zeile einer).');
      return;
    }
    try {
      await saveCustomExercise(r.data);
      toast('Übung gespeichert.', 'success');
      navigate(`/uebungen/${id}`);
    } catch {
      toast('Speichern fehlgeschlagen.', 'error');
    }
  };

  const upload = async (files: FileList | null) => {
    if (!files) return;
    for (const f of Array.from(files)) {
      try {
        await addMedia(id, f);
      } catch (e) {
        toast(e instanceof Error ? e.message : 'Upload fehlgeschlagen.', 'error');
      }
    }
  };

  const area = 'w-full rounded-2xl border border-line-strong bg-bg/60 px-4 py-3 text-text placeholder:text-faint outline-none focus:border-accent focus:ring-2 focus:ring-accent/30';

  return (
    <div>
      <PageHeader eyebrow="Eigene Übung" title={existing ? 'Übung bearbeiten' : 'Neue Übung'}>
        Wird nur lokal gespeichert. Fotos und Videos verlassen dein Gerät nicht.
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <TextField label="Name" value={name} onChange={setName} maxLength={80} />
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Beschreibung
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={600} rows={2} className={area} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Kategorie
              <select value={category} onChange={(e) => setCategory(e.target.value as CategoryId)} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-3 text-text">
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Bewegungsmuster
              <select value={pattern} onChange={(e) => setPattern(e.target.value as PatternId)} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-3 text-text">
                {PATTERNS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Segmented label="Schwierigkeit" options={['1', '2', '3', '4', '5'].map((d) => ({ id: d as '1', label: d }))} value={difficulty} onChange={setDifficulty} />
          <Segmented label="Messung" options={[{ id: 'reps', label: 'Wiederholungen' }, { id: 'time', label: 'Zeit' }]} value={measure} onChange={setMeasure} />
          <Switch label="Pro Seite" description="z. B. einbeinige oder einarmige Übungen" checked={perSide} onChange={setPerSide} />
          <ChipGroup label="Hauptmuskeln" options={MUSCLES} selected={primary} onToggle={(m) => setPrimary((l) => (l.includes(m) || l.length < 6 ? toggleIn(l, m) : l))} />
          <ChipGroup label="Unterstützende Muskeln" options={MUSCLES.filter((m) => !primary.includes(m.id))} selected={secondary} onToggle={(m) => setSecondary((l) => (l.includes(m) || l.length < 8 ? toggleIn(l, m) : l))} />
          <ChipGroup label="Benötigte Ausrüstung" options={EQUIPMENT.filter((e) => e.id !== 'none')} selected={requires} onToggle={(m) => setRequires((l) => (l.includes(m) || l.length < 4 ? toggleIn(l, m) : l))} />
        </Card>
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Ausführung (ein Schritt pro Zeile, mind. 2)
              <textarea value={steps} onChange={(e) => setSteps(e.target.value)} rows={4} className={area} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Typische Fehler (einer pro Zeile)
              <textarea value={mistakes} onChange={(e) => setMistakes(e.target.value)} rows={2} className={area} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Sicherheitshinweise (einer pro Zeile)
              <textarea value={safety} onChange={(e) => setSafety(e.target.value)} rows={2} className={area} />
            </label>
          </Card>
          <Card>
            <CardHeader icon="image" title="Fotos & Videos" meta="Nur lokal · max. 50 MB je Datei · nicht im JSON-Backup enthalten" />
            {media && media.length > 0 && (
              <div className="mb-3 grid gap-3 sm:grid-cols-2">
                {media.map((m) => (
                  <MediaThumb key={m.id} asset={m} onDelete={() => void deleteMedia(m.id)} />
                ))}
              </div>
            )}
            <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl border border-line-strong bg-surface-2 px-5 font-semibold hover:border-accent/60 focus-within:ring-2 focus-within:ring-accent/40">
              Datei auswählen
              <input type="file" accept="image/*,video/*" multiple className="sr-only" onChange={(e) => void upload(e.target.files).then(() => (e.target.value = ''))} />
            </label>
          </Card>
          {error && (
            <p role="alert" className="rounded-2xl bg-danger/10 p-4 text-sm text-danger">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <Button icon="check" onClick={() => void save()}>
              Speichern
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                // Media of a never-saved exercise would be orphaned – remove it.
                if (!existing) for (const m of media ?? []) void deleteMedia(m.id);
                navigate(-1);
              }}
            >
              Abbrechen
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
