import { useMemo, useState, type ReactNode } from 'react';
import { EQUIPMENT, labelOf, type EquipmentId } from '@/validation/profile';
import { CATEGORIES, DIFFICULTY_LABELS, MUSCLES, PATTERNS, type CategoryId, type Exercise, type MuscleId } from '@/validation/training';
import { Badge } from '@/ui/Card';
import { Button } from '@/ui/Button';
import { Dialog } from '@/ui/Dialog';
import { Icon } from '@/ui/Icon';
import { emptyFilter, filterExercises, isAvailable, type ExerciseFilter } from './library';

export const muscleLabel = (id: string) => labelOf(MUSCLES, id);
export const categoryLabel = (id: string) => labelOf(CATEGORIES, id);
export const patternLabel = (id: string) => labelOf(PATTERNS, id);
export const equipmentLabel = (id: string) => labelOf(EQUIPMENT, id);
export const difficultyLabel = (d: number) => DIFFICULTY_LABELS[d] ?? String(d);

export function equipmentText(ex: Pick<Exercise, 'requires' | 'requiresAny'>): string {
  const all = ex.requires.filter((r) => r !== 'none').map(equipmentLabel);
  const any = ex.requiresAny.filter((r) => r !== 'none').map(equipmentLabel);
  const parts = [...all];
  if (any.length) parts.push(any.join(' oder '));
  return parts.length ? parts.join(' + ') : 'Keine Ausrüstung';
}

export function DifficultyDots({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1" role="img" aria-label={`Schwierigkeit ${value} von 5: ${difficultyLabel(value)}`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`size-1.5 rounded-full ${i <= value ? 'bg-accent' : 'bg-line-strong'}`} />
      ))}
    </span>
  );
}

const selectClass = 'min-h-11 w-full rounded-xl border border-line-strong bg-bg/60 px-3 text-sm text-text outline-none focus:border-accent focus:ring-2 focus:ring-accent/30';

export function FilterBar({ filter, onChange, equipment, showCustomToggle = true }: { filter: ExerciseFilter; onChange: (f: ExerciseFilter) => void; equipment: readonly EquipmentId[]; showCustomToggle?: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <label className="relative block">
        <span className="sr-only">Übung suchen</span>
        <Icon name="search" size={18} className="pointer-events-none absolute inset-y-0 left-3.5 my-auto text-faint" />
        <input
          type="search"
          value={filter.query}
          onChange={(e) => onChange({ ...filter, query: e.target.value })}
          placeholder="Übung suchen (deutsch oder englisch)"
          className="min-h-12 w-full rounded-2xl border border-line-strong bg-bg/60 pr-4 pl-10 text-text placeholder:text-faint outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
        />
      </label>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <label className="text-xs text-faint">
          Kategorie
          <select className={selectClass} value={filter.category ?? ''} onChange={(e) => onChange({ ...filter, category: (e.target.value || null) as CategoryId | null })}>
            <option value="">Alle</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-faint">
          Muskel
          <select className={selectClass} value={filter.muscle ?? ''} onChange={(e) => onChange({ ...filter, muscle: (e.target.value || null) as MuscleId | null })}>
            <option value="">Alle</option>
            {MUSCLES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-faint">
          Schwierigkeit
          <select className={selectClass} value={filter.difficulty ?? ''} onChange={(e) => onChange({ ...filter, difficulty: e.target.value ? Number(e.target.value) : null })}>
            <option value="">Alle</option>
            {[1, 2, 3, 4, 5].map((d) => (
              <option key={d} value={d}>
                {d} – {difficultyLabel(d)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-faint">
          Messung
          <select className={selectClass} value={filter.measure ?? ''} onChange={(e) => onChange({ ...filter, measure: (e.target.value || null) as ExerciseFilter['measure'] })}>
            <option value="">Alle</option>
            <option value="reps">Wiederholungen</option>
            <option value="time">Zeit</option>
          </select>
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <FilterChip active={filter.equipment !== null} onClick={() => onChange({ ...filter, equipment: filter.equipment ? null : equipment })}>
          Nur mit meiner Ausrüstung
        </FilterChip>
        {showCustomToggle && (
          <FilterChip active={filter.onlyCustom} onClick={() => onChange({ ...filter, onlyCustom: !filter.onlyCustom })}>
            Nur eigene Übungen
          </FilterChip>
        )}
      </div>
    </div>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-11 rounded-full px-4 text-sm font-medium ring-1 transition ${active ? 'bg-accent/18 text-accent-2 ring-accent/50' : 'bg-surface-2 text-muted ring-line-strong hover:text-text'}`}
    >
      {active && <Icon name="check" size={14} className="mr-1 inline" />}
      {children}
    </button>
  );
}

export function ExerciseRow({ ex, available, onClick, trailing }: { ex: Exercise; available: boolean; onClick?: () => void; trailing?: ReactNode }) {
  const body = (
    <>
      <span className="min-w-0 flex-1 text-left">
        <span className="flex items-center gap-2">
          <span className="truncate font-semibold">{ex.name}</span>
          {ex.custom && <Badge tone="muted">Eigene</Badge>}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          <DifficultyDots value={ex.difficulty} />
          <span>{categoryLabel(ex.category)}</span>
          <span>{ex.primary.slice(0, 2).map(muscleLabel).join(', ')}</span>
          {!available && <span className="text-warning">{equipmentText(ex)}</span>}
        </span>
      </span>
      {trailing ?? <Icon name="chevronRight" size={18} className="shrink-0 text-faint" />}
    </>
  );
  const cls = 'flex min-h-16 w-full items-center gap-3 rounded-2xl border border-line bg-bg/40 px-4 py-3 transition hover:border-accent/50';
  return onClick ? (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Dialog to choose one exercise (template editor, live session, logging). */
export function ExercisePicker({
  open,
  onClose,
  onPick,
  list,
  equipment,
  title = 'Übung auswählen',
  suggestions,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (ex: Exercise) => void;
  list: readonly Exercise[];
  equipment: readonly EquipmentId[];
  title?: string;
  suggestions?: readonly Exercise[];
}) {
  const [filter, setFilter] = useState<ExerciseFilter>(() => ({ ...emptyFilter(), equipment }));
  const results = useMemo(() => filterExercises(list, filter), [list, filter]);
  const shown = results.slice(0, 80);
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      {suggestions && suggestions.length > 0 && (
        <section className="mb-5">
          <h3 className="px-eyebrow mb-2">Passende Alternativen</h3>
          <ul className="flex flex-col gap-2">
            {suggestions.map((ex) => (
              <li key={ex.id}>
                <ExerciseRow ex={ex} available onClick={() => onPick(ex)} trailing={<Icon name="plus" size={18} className="text-accent-2" />} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <FilterBar filter={filter} onChange={setFilter} equipment={equipment} />
      <p className="mt-4 mb-2 text-xs text-faint" aria-live="polite">
        {results.length} Übungen{results.length > shown.length ? ` · die ersten ${shown.length} werden angezeigt, Suche verfeinern` : ''}
      </p>
      <ul className="flex flex-col gap-2">
        {shown.map((ex) => (
          <li key={ex.id}>
            <ExerciseRow ex={ex} available={isAvailable(ex, equipment)} onClick={() => onPick(ex)} trailing={<Icon name="plus" size={18} className="text-accent-2" />} />
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

/** Technique details: steps, mistakes, safety, muscles, source. */
export function ExerciseDetails({ ex }: { ex: Exercise }) {
  return (
    <div className="flex flex-col gap-5 text-sm">
      <p className="text-muted">{ex.description}</p>
      <dl className="grid grid-cols-2 gap-3">
        <Info label="Schwierigkeit">
          <span className="flex items-center gap-2">
            <DifficultyDots value={ex.difficulty} /> {difficultyLabel(ex.difficulty)}
          </span>
        </Info>
        <Info label="Ausrüstung">{equipmentText(ex)}</Info>
        <Info label="Hauptmuskeln">{ex.primary.map(muscleLabel).join(', ')}</Info>
        <Info label="Unterstützend">{ex.secondary.length ? ex.secondary.map(muscleLabel).join(', ') : '–'}</Info>
        <Info label="Bewegungsmuster">{patternLabel(ex.pattern)}</Info>
        <Info label="Messung">
          {ex.measure === 'reps' ? 'Wiederholungen' : 'Zeit'}
          {ex.perSide ? ' · pro Seite' : ''}
        </Info>
      </dl>
      <section>
        <h3 className="px-eyebrow mb-2">Ausführung</h3>
        <ol className="flex list-decimal flex-col gap-1.5 pl-5">
          {ex.steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      </section>
      <section>
        <h3 className="px-eyebrow mb-2">Typische Fehler</h3>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-muted">
          {ex.mistakes.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </section>
      <section className="rounded-2xl border border-warning/30 bg-warning/8 p-4">
        <h3 className="px-eyebrow mb-2 !text-warning">Sicherheit</h3>
        <ul className="flex list-disc flex-col gap-1.5 pl-5">
          {ex.safety.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </section>
      <p className="text-xs text-faint">Quelle: {ex.sources.join(' · ')}</p>
    </div>
  );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-xl bg-bg/40 p-3">
      <dt className="text-xs text-faint">{label}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
  );
}

export function ExerciseInfoButton({ ex }: { ex: Exercise }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" icon="info" onClick={() => setOpen(true)}>
        Technik
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={ex.name}>
        <ExerciseDetails ex={ex} />
      </Dialog>
    </>
  );
}
