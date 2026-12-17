import { ChipGroup, NumberField, Segmented, Stepper, TextField, toggleIn } from '@/ui/Form';
import { Icon } from '@/ui/Icon';
import {
  ACTIVITIES,
  EQUIPMENT,
  GOAL_PRIORITIES,
  TRAINING_GOALS,
  WORKLOAD_LEVELS,
  type GoalId,
  type Priority,
  type ProfileInput,
} from '@/validation/profile';

export interface SectionProps {
  draft: ProfileInput;
  onChange: (next: ProfileInput) => void;
  errors?: Partial<Record<keyof ProfileInput, string>>;
}

export function AboutSection({ draft, onChange, errors }: SectionProps) {
  return (
    <div className="flex flex-col gap-5">
      <TextField label="Name" value={draft.name} onChange={(name) => onChange({ ...draft, name })} placeholder="Wie soll dich die App nennen?" error={errors?.name} maxLength={40} autoComplete="given-name" />
      <NumberField
        label="Alter (optional)"
        value={draft.age}
        onChange={(age) => onChange({ ...draft, age })}
        min={10}
        max={99}
        unit="Jahre"
        hint="Wird für altersgerechte Empfehlungen genutzt, z. B. Schlaf und Belastung im Jugendalter."
      />
      <TextField label="Beruf / Alltag (optional)" value={draft.occupation} onChange={(occupation) => onChange({ ...draft, occupation })} placeholder="z. B. Ausbildung, Schule, Büro" maxLength={60} />
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-text/90">Körperliche Belastung im Alltag</span>
        <Segmented label="Körperliche Belastung im Alltag" options={WORKLOAD_LEVELS} value={draft.workload} onChange={(workload) => onChange({ ...draft, workload })} />
        <p className="text-xs text-faint">{WORKLOAD_LEVELS.find((w) => w.id === draft.workload)?.hint}. Wird später bei Planung und Regeneration berücksichtigt.</p>
      </div>
    </div>
  );
}

export function TrainingSection({ draft, onChange }: SectionProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <Stepper label="Zeit pro Einheit" value={draft.sessionMinutes} onChange={(sessionMinutes) => onChange({ ...draft, sessionMinutes })} min={5} max={180} step={5} unit="min" />
        <Stepper label="Einheiten pro Woche" value={draft.sessionsPerWeek} onChange={(sessionsPerWeek) => onChange({ ...draft, sessionsPerWeek })} min={1} max={7} unit="×" />
      </div>
      <ChipGroup label="Verfügbare Ausrüstung" options={EQUIPMENT} selected={draft.equipment} onToggle={(id) => onChange({ ...draft, equipment: toggleIn(draft.equipment, id) })} />
      <ChipGroup label="Weitere Aktivitäten" options={ACTIVITIES} selected={draft.activities} onToggle={(id) => onChange({ ...draft, activities: toggleIn(draft.activities, id) })} />
    </div>
  );
}

export function BaselineSection({ draft, onChange }: SectionProps) {
  const set = (key: keyof ProfileInput['baseline'], v: number | null) => onChange({ ...draft, baseline: { ...draft.baseline, [key]: v } });
  return (
    <div className="flex flex-col gap-5">
      <p className="rounded-2xl bg-accent/8 p-4 text-sm text-muted ring-1 ring-accent/20">
        Trage nur ein, was du sicher weißt – leere Felder sind völlig in Ordnung. Es wird <strong className="text-text">kein Maximaltest</strong> verlangt. Diese Werte sind deine selbst angegebenen Ausgangswerte, keine gemessenen Rekorde.
      </p>
      <div className="grid gap-5 sm:grid-cols-3">
        <NumberField label="Saubere Liegestütze" value={draft.baseline.pushUps} onChange={(v) => set('pushUps', v)} min={0} max={500} unit="Wdh." />
        <NumberField label="Saubere Klimmzüge" value={draft.baseline.pullUps} onChange={(v) => set('pullUps', v)} min={0} max={200} unit="Wdh." />
        <NumberField label="Plank" value={draft.baseline.plankSeconds} onChange={(v) => set('plankSeconds', v)} min={0} max={3600} unit="Sek." />
      </div>
    </div>
  );
}

const PRIORITY_ORDER: Priority[] = ['high', 'medium', 'low'];

export function GoalsSection({ draft, onChange }: SectionProps) {
  const selected = new Map(draft.goals.map((g) => [g.id, g.priority]));
  const toggle = (id: GoalId) => {
    if (selected.has(id)) onChange({ ...draft, goals: draft.goals.filter((g) => g.id !== id) });
    else onChange({ ...draft, goals: [...draft.goals, { id, priority: 'medium' }] });
  };
  const setPriority = (id: GoalId, priority: Priority) =>
    onChange({ ...draft, goals: draft.goals.map((g) => (g.id === id ? { ...g, priority } : g)) });

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">Wähle beliebig viele Ziele und lege ihre Priorität fest. Du kannst das jederzeit im Profil ändern.</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {TRAINING_GOALS.map((goal) => {
          const priority = selected.get(goal.id);
          const on = priority !== undefined;
          return (
            <li key={goal.id} className={`rounded-2xl border p-3 transition ${on ? 'border-accent/60 bg-accent/10' : 'border-line-strong bg-bg/40'}`}>
              <button type="button" aria-pressed={on} onClick={() => toggle(goal.id)} className="flex min-h-10 w-full items-center gap-3 text-left">
                <span className={`flex size-6 shrink-0 items-center justify-center rounded-lg border ${on ? 'border-accent bg-accent text-accent-ink' : 'border-line-strong'}`}>
                  {on && <Icon name="check" size={15} strokeWidth={2.5} />}
                </span>
                <span className="text-sm font-medium">{goal.label}</span>
              </button>
              {on && (
                <div className="mt-2 flex gap-1" role="radiogroup" aria-label={`Priorität: ${goal.label}`}>
                  {PRIORITY_ORDER.map((p) => (
                    <button
                      key={p}
                      type="button"
                      role="radio"
                      aria-checked={priority === p}
                      onClick={() => setPriority(goal.id, p)}
                      className={`min-h-9 flex-1 rounded-lg text-xs font-semibold transition ${priority === p ? 'bg-accent text-accent-ink' : 'bg-bg/60 text-muted hover:text-text'}`}
                    >
                      {GOAL_PRIORITIES.find((x) => x.id === p)?.label}
                    </button>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
