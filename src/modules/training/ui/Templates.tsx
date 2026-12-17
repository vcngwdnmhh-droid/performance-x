import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { createId } from '@/core/ids';
import { dayKey, formatDateTime } from '@/core/dates';
import { useActivePlan, useChangeLog, usePlans, useTemplate, useTemplates } from '@/db/trainingHooks';
import { useExerciseIndex, useExerciseList } from '@/db/exerciseHooks';
import { deleteTemplate, saveTemplate, setActivePlan, deletePlan, savePlan, undoChange } from '@/db/trainingRepository';
import { BLOCKS, TRAINING_MODES, type Block, type Exercise, type TemplateItem, type TrainingMode, type WorkoutTemplate } from '@/validation/training';
import { Button, ButtonLink, IconButton } from '@/ui/Button';
import { Badge, Card, CardHeader, EmptyState } from '@/ui/Card';
import { Dialog } from '@/ui/Dialog';
import { NumberField, TextField } from '@/ui/Form';
import { Icon } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { ExercisePicker } from '@/modules/exercises/ui';
import { estimateMinutes } from '../generator';
import { CheckinDialog } from './CheckinDialog';
import { modeLabel, useEquipment } from './common';

const Loading = () => <div className="h-40 animate-pulse rounded-3xl bg-surface/60" aria-busy="true" aria-label="Lädt" />;
const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export function TemplatesPage() {
  const templates = useTemplates();
  const plans = usePlans();
  const active = useActivePlan();
  const index = useExerciseIndex();
  const navigate = useNavigate();
  const toast = useToast();
  if (!templates || !plans || active === undefined || !index) return <Loading />;

  const createNew = async () => {
    const iso = new Date().toISOString();
    const tpl: WorkoutTemplate = { id: createId('tpl'), name: 'Neue Vorlage', mode: 'standard', description: '', items: [], interval: null, source: 'user', createdAt: iso, updatedAt: iso, schemaVersion: 1 };
    try {
      await saveTemplate(tpl);
      navigate(`/training/vorlagen/${tpl.id}`);
    } catch {
      toast('Vorlage konnte nicht angelegt werden.', 'error');
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Training"
        title="Vorlagen & Pläne"
        action={
          <Button icon="plus" onClick={() => void createNew()}>
            Neue Vorlage
          </Button>
        }
      >
        Vorlagen sind wiederverwendbare Einheiten. Ein Plan ordnet Vorlagen den Wochentagen zu.
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          {templates.length === 0 ? (
            <EmptyState icon="list" title="Noch keine Vorlagen">
              Erstelle einen Startplan im Training, wähle ein Programm oder lege eine eigene Vorlage an.
            </EmptyState>
          ) : (
            <ul className="flex flex-col gap-2">
              {templates.map((t) => (
                <li key={t.id}>
                  <Link to={`/training/vorlagen/${t.id}`} className="px-card flex min-h-16 items-center gap-4 p-4 transition hover:border-accent/50">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{t.name}</span>
                      <span className="block text-xs text-muted">
                        {modeLabel(t.mode)} · {t.items.length} Übungen · ca. {estimateMinutes(t.items, index, t.interval)} min
                        {active?.days.includes(t.id) ? ' · im aktiven Plan' : ''}
                      </span>
                    </span>
                    <Icon name="chevronRight" size={18} className="text-faint" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex flex-col gap-4">
          {plans.length === 0 ? (
            <Card>
              <CardHeader icon="calendar" title="Pläne" />
              <p className="text-sm text-muted">Noch kein Plan. Erstelle ihn auf der Trainingsseite oder über ein Programm.</p>
            </Card>
          ) : (
            plans.map((p) => <PlanCard key={p.id} planId={p.id} isActive={active?.id === p.id} templates={templates} />)
          )}
        </div>
      </div>
    </div>
  );
}

function PlanCard({ planId, isActive, templates }: { planId: string; isActive: boolean; templates: WorkoutTemplate[] }) {
  const plans = usePlans();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const plan = plans?.find((p) => p.id === planId);
  if (!plan) return null;
  const setDay = (i: number, v: string) => {
    const days = plan.days.map((d, j) => (j === i ? v || null : d));
    if (days.filter(Boolean).length === 7) return toast('Mindestens ein Ruhetag pro Woche bleibt frei.', 'info');
    void savePlan({ ...plan, days }).catch(() => toast('Speichern fehlgeschlagen.', 'error'));
  };
  return (
    <Card>
      <CardHeader icon="calendar" title={plan.name} meta={isActive ? 'Aktiver Plan' : 'Nicht aktiv'} action={isActive ? <Badge tone="success">aktiv</Badge> : undefined} />
      <ul className="flex flex-col gap-1.5">
        {plan.days.map((d, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="w-8 text-xs font-semibold text-faint">{WEEKDAYS[i]}</span>
            <select aria-label={`Vorlage am ${WEEKDAYS[i]}`} value={d ?? ''} onChange={(e) => setDay(i, e.target.value)} className="min-h-11 flex-1 rounded-xl border border-line-strong bg-bg/60 px-3 text-sm text-text">
              <option value="">Ruhetag</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        {!isActive && (
          <Button variant="secondary" onClick={() => void setActivePlan(plan.id).then(() => toast('Plan aktiviert.', 'success'))}>
            Aktivieren
          </Button>
        )}
        {isActive && (
          <Button variant="ghost" onClick={() => void setActivePlan(null).then(() => toast('Kein Plan aktiv.', 'info'))}>
            Deaktivieren
          </Button>
        )}
        <Button variant="ghost" icon="trash" onClick={() => setConfirm(true)}>
          Löschen
        </Button>
      </div>
      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Plan löschen?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Abbrechen
            </Button>
            <Button variant="danger" onClick={() => void deletePlan(plan.id).then(() => setConfirm(false))}>
              Plan löschen
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">Der Plan „{plan.name}“ wird gelöscht. Vorlagen und bisherige Einheiten bleiben erhalten.</p>
      </Dialog>
    </Card>
  );
}

export function TemplateEditor() {
  const { id } = useParams();
  const tpl = useTemplate(id);
  const index = useExerciseIndex();
  const list = useExerciseList();
  if (tpl === undefined || !index || !list) return <Loading />;
  if (tpl === null) return <EmptyState icon="list" title="Vorlage nicht gefunden">Sie wurde eventuell gelöscht.</EmptyState>;
  return <EditorView key={tpl.id + tpl.updatedAt} tpl={tpl} index={index} list={list} />;
}

function EditorView({ tpl, index, list }: { tpl: WorkoutTemplate; index: Map<string, Exercise>; list: Exercise[] }) {
  const toast = useToast();
  const navigate = useNavigate();
  const equipment = useEquipment();
  const [draft, setDraft] = useState(tpl);
  const [picker, setPicker] = useState<Block | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [checkin, setCheckin] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(tpl);

  const patchItem = (itemId: string, p: Partial<TemplateItem>) => setDraft({ ...draft, items: draft.items.map((i) => (i.id === itemId ? { ...i, ...p } : i)) });
  const move = (itemId: string, dir: -1 | 1) => {
    const i = draft.items.findIndex((x) => x.id === itemId);
    const j = i + dir;
    if (j < 0 || j >= draft.items.length) return;
    const items = [...draft.items];
    [items[i], items[j]] = [items[j]!, items[i]!];
    setDraft({ ...draft, items });
  };
  const save = async () => {
    try {
      await saveTemplate(draft);
      toast('Vorlage gespeichert.', 'success');
    } catch {
      toast('Ungültige Eingaben – bitte prüfen (Name, Wiederholungsbereiche).', 'error');
    }
  };

  return (
    <div>
      <PageHeader eyebrow="Vorlage" title={draft.name || 'Ohne Namen'}>
        ca. {estimateMinutes(draft.items, index, draft.interval)} min · {draft.items.length} Übungen
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="flex flex-col gap-4 xl:col-span-2">
          <Card className="flex flex-col gap-4">
            <TextField label="Name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} maxLength={80} />
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Trainingsart
              <select value={draft.mode} onChange={(e) => setDraft({ ...draft, mode: e.target.value as TrainingMode, interval: e.target.value === 'hiit' ? (draft.interval ?? { workSec: 30, restSec: 30, rounds: 8 }) : null })} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-4 text-text">
                {TRAINING_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label} – {m.hint}
                  </option>
                ))}
              </select>
            </label>
            {draft.interval && (
              <div className="grid grid-cols-3 gap-3">
                <NumberField label="Belastung" unit="s" value={draft.interval.workSec} min={5} max={600} onChange={(v) => v !== null && setDraft({ ...draft, interval: { ...draft.interval!, workSec: v } })} />
                <NumberField label="Pause" unit="s" value={draft.interval.restSec} min={0} max={600} onChange={(v) => v !== null && setDraft({ ...draft, interval: { ...draft.interval!, restSec: v } })} />
                <NumberField label="Runden" value={draft.interval.rounds} min={1} max={50} onChange={(v) => v !== null && setDraft({ ...draft, interval: { ...draft.interval!, rounds: v } })} />
              </div>
            )}
            {(draft.mode === 'superset' || draft.mode === 'circuit') && <p className="text-xs text-muted">Übungen mit gleichem Gruppenbuchstaben (z. B. A) werden im Wechsel ausgeführt; die Pause folgt nach jeder Runde.</p>}
          </Card>
          {BLOCKS.map((b) => {
            const items = draft.items.filter((i) => i.block === b.id);
            return (
              <Card key={b.id}>
                <CardHeader title={b.label} action={<Button variant="ghost" icon="plus" onClick={() => setPicker(b.id)}>Übung</Button>} />
                {items.length === 0 && <p className="text-sm text-faint">Keine Übungen.</p>}
                <ul className="flex flex-col gap-3">
                  {items.map((it) => {
                    const ex = index.get(it.exerciseId);
                    const pos = draft.items.indexOf(it);
                    return (
                      <li key={it.id} className="rounded-xl border border-line bg-bg/40 p-3">
                        <div className="flex items-center gap-1">
                          <p className="min-w-0 flex-1 truncate font-semibold">{ex?.name ?? 'Unbekannte Übung'}</p>
                          <IconButton icon="chevronUp" label="Nach oben" disabled={pos === 0} onClick={() => move(it.id, -1)} />
                          <IconButton icon="chevronDown" label="Nach unten" disabled={pos === draft.items.length - 1} onClick={() => move(it.id, 1)} />
                          <IconButton icon="trash" label={`${ex?.name ?? 'Übung'} entfernen`} onClick={() => setDraft({ ...draft, items: draft.items.filter((x) => x.id !== it.id) })} />
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                          <NumberField label="Sätze" value={it.sets} min={1} max={20} onChange={(v) => v !== null && patchItem(it.id, { sets: v })} />
                          {ex?.measure === 'time' ? (
                            <NumberField label="Sekunden" value={it.seconds} min={5} max={3600} onChange={(v) => v !== null && patchItem(it.id, { seconds: v })} />
                          ) : (
                            <>
                              <NumberField label="Wdh. von" value={it.reps?.[0] ?? null} min={1} max={200} onChange={(v) => v !== null && patchItem(it.id, { reps: [v, Math.max(v, it.reps?.[1] ?? v)] })} />
                              <NumberField label="Wdh. bis" value={it.reps?.[1] ?? null} min={1} max={200} onChange={(v) => v !== null && patchItem(it.id, { reps: [Math.min(v, it.reps?.[0] ?? v), v] })} />
                            </>
                          )}
                          <NumberField label="Pause" unit="s" value={it.restSec} min={0} max={600} onChange={(v) => v !== null && patchItem(it.id, { restSec: v })} />
                          <label className="flex flex-col gap-1.5 text-sm font-medium">
                            Gruppe
                            <select value={it.group ?? ''} onChange={(e) => patchItem(it.id, { group: e.target.value || null })} className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-3 text-text">
                              <option value="">–</option>
                              {['A', 'B', 'C', 'D', 'E'].map((g) => (
                                <option key={g} value={g}>
                                  {g}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            );
          })}
        </div>
        <div className="flex flex-col gap-4">
          <Card>
            <div className="flex flex-col gap-2">
              <Button icon="check" disabled={!dirty} onClick={() => void save()}>
                {dirty ? 'Änderungen speichern' : 'Gespeichert'}
              </Button>
              {dirty && (
                <Button variant="ghost" onClick={() => setDraft(tpl)}>
                  Änderungen verwerfen
                </Button>
              )}
              <Button variant="secondary" icon="play" disabled={dirty || draft.items.length === 0} onClick={() => setCheckin(true)}>
                Jetzt trainieren
              </Button>
              <Button
                variant="ghost"
                icon="copy"
                onClick={() => {
                  const iso = new Date().toISOString();
                  const copy = { ...tpl, id: createId('tpl'), name: `${tpl.name} (Kopie)`.slice(0, 80), source: 'user', createdAt: iso, updatedAt: iso, items: tpl.items.map((i) => ({ ...i, id: createId('ti') })) };
                  void saveTemplate(copy).then(() => navigate(`/training/vorlagen/${copy.id}`));
                }}
              >
                Duplizieren
              </Button>
              <Button variant="ghost" icon="trash" onClick={() => setConfirmDelete(true)}>
                Vorlage löschen
              </Button>
            </div>
            {dirty && <p className="mt-3 text-xs text-warning">Ungespeicherte Änderungen.</p>}
          </Card>
          <ChangeLog templateId={tpl.id} />
          <ButtonLink to="/training/vorlagen" icon="chevronLeft">
            Alle Vorlagen
          </ButtonLink>
        </div>
      </div>
      <ExercisePicker
        open={picker !== null}
        onClose={() => setPicker(null)}
        list={list}
        equipment={equipment}
        onPick={(ex) => {
          const item: TemplateItem = { id: createId('ti'), exerciseId: ex.id, block: picker ?? 'main', sets: picker === 'main' ? 3 : 1, reps: ex.measure === 'reps' ? [8, 12] : null, seconds: ex.measure === 'time' ? 30 : null, restSec: picker === 'main' ? 90 : 0, group: null, note: '' };
          setDraft({ ...draft, items: [...draft.items, item] });
          setPicker(null);
        }}
      />
      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Vorlage löschen?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Abbrechen
            </Button>
            <Button variant="danger" icon="trash" onClick={() => void deleteTemplate(tpl.id).then(() => navigate('/training/vorlagen'))}>
              Löschen
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">Tage im Plan mit dieser Vorlage werden zu Ruhetagen. Bereits absolvierte Einheiten bleiben im Verlauf erhalten.</p>
      </Dialog>
      {checkin && <CheckinDialog tpl={tpl} index={index} planned={false} date={dayKey(new Date())} onClose={() => setCheckin(false)} />}
    </div>
  );
}

function ChangeLog({ templateId }: { templateId: string }) {
  const log = useChangeLog();
  const toast = useToast();
  const entries = (log ?? []).filter((e) => e.targetId === templateId);
  return (
    <Card>
      <CardHeader icon="history" title="Änderungsprotokoll" meta="Übernommene Vorschläge – rückgängig machbar" />
      {entries.length === 0 ? (
        <p className="text-sm text-faint">Noch keine automatischen Änderungen.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {entries.map((e) => (
            <li key={e.id} className="rounded-xl bg-bg/40 p-3 text-sm">
              <p className="font-semibold">{e.title}</p>
              <p className="text-xs text-muted">
                {formatDateTime(e.at)} · {e.reason}
              </p>
              {e.undone ? (
                <Badge tone="muted">rückgängig gemacht</Badge>
              ) : (
                <Button variant="ghost" className="mt-1" onClick={() => void undoChange(e.id).then((ok) => toast(ok ? 'Änderung rückgängig gemacht.' : 'Nicht möglich.', ok ? 'success' : 'error'))}>
                  Rückgängig
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
