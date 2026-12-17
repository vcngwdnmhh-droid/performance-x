import { createId } from '@/core/ids';
import { weekdayIndex } from './calendar';
export { weekdayIndex };
import type { EquipmentId, Profile } from '@/validation/profile';
import type { Plan, TrainingMode, WorkoutTemplate } from '@/validation/training';
import { availableEquipment } from '@/modules/exercises/library';
import { estimateLevels, generateWorkout, type Focus } from './generator';

/** Weekday index 0 = Monday … 6 = Sunday. */

/** Spread training days with rest days in between. Never 7 days in a row. */
export function trainingDays(perWeek: number): number[] {
  const n = Math.min(6, Math.max(1, perWeek));
  const layouts: Record<number, number[]> = {
    1: [2],
    2: [1, 4],
    3: [0, 2, 4],
    4: [0, 1, 3, 4],
    5: [0, 1, 3, 4, 5],
    6: [0, 1, 2, 3, 4, 5],
  };
  return layouts[n]!;
}

export interface SessionSpec {
  key: string;
  name: string;
  focus: Focus;
  mode: TrainingMode;
  minutes?: number;
}

export interface PlanDraft {
  plan: Plan;
  templates: WorkoutTemplate[];
  notes: string[];
}

interface BuildOptions {
  name: string;
  source: string;
  specs: SessionSpec[];
  /** Spec key per weekday, null = rest. */
  days: (string | null)[];
  minutes: number;
  equipment: readonly EquipmentId[];
  baseline: Profile['baseline'] | null;
  now: Date;
  seed: string;
  ids?: (prefix: string) => string;
}

export function buildPlan(o: BuildOptions): { plan: Plan; templates: WorkoutTemplate[] } {
  const ids = o.ids ?? ((p: string) => createId(p));
  const levels = estimateLevels(o.baseline);
  const byKey = new Map<string, WorkoutTemplate>();
  for (const spec of o.specs) {
    byKey.set(
      spec.key,
      generateWorkout({
        focus: spec.focus,
        mode: spec.mode,
        minutes: spec.minutes ?? o.minutes,
        equipment: o.equipment,
        levels,
        seed: `${o.seed}:${spec.key}`,
        name: spec.name,
        now: o.now,
        ids,
      }),
    );
  }
  const templates = [...byKey.values()].map((t) => ({ ...t, source: o.source }));
  const idByKey = new Map([...byKey.entries()].map(([k, t]) => [k, t.id]));
  const iso = o.now.toISOString();
  const plan: Plan = {
    id: ids('plan'),
    name: o.name,
    days: o.days.map((k) => (k ? (idByKey.get(k) ?? null) : null)),
    source: o.source,
    createdAt: iso,
    updatedAt: iso,
    schemaVersion: 1,
  };
  return { plan, templates };
}

/**
 * Personal starter plan from the profile (V2). Decisions are explained in
 * `notes` so the user sees why the plan looks the way it does.
 */
export function generateStarterPlan(profile: Profile, now: Date, ids?: (prefix: string) => string): PlanDraft {
  const notes: string[] = [];
  const wanted = profile.sessionsPerWeek;
  let strength = Math.min(wanted, 6);
  if (wanted === 7) notes.push('Sieben Einheiten pro Woche sind ohne Ruhetag nicht sinnvoll – der Plan enthält mindestens einen freien Tag.');
  const heavyWork = profile.workload === 'high';
  const wantsMobility = profile.goals.some((g) => g.id === 'mobility' || g.id === 'recovery');
  let mobilityDays = 0;
  if (heavyWork && strength >= 4) {
    strength -= 1;
    mobilityDays = 1;
    notes.push('Wegen deiner körperlich anstrengenden Arbeit ist eine der Einheiten eine lockere Mobility-Einheit.');
  } else if (wantsMobility && strength >= 4) {
    strength -= 1;
    mobilityDays = 1;
    notes.push('Für dein Ziel Beweglichkeit/Regeneration ist eine Einheit als Mobility-Einheit geplant.');
  }
  const total = strength + mobilityDays;
  const slots = trainingDays(total);
  const split: 'full' | 'upper-lower' = strength >= 4 ? 'upper-lower' : 'full';
  const specs: SessionSpec[] =
    split === 'full'
      ? [
          { key: 'A', name: 'Ganzkörper A', focus: 'full', mode: 'standard' },
          { key: 'B', name: 'Ganzkörper B', focus: 'full', mode: 'standard' },
        ]
      : [
          { key: 'U', name: 'Oberkörper', focus: 'upper', mode: 'standard' },
          { key: 'L', name: 'Unterkörper & Rumpf', focus: 'lower', mode: 'standard' },
        ];
  if (mobilityDays) specs.push({ key: 'M', name: 'Mobility & Regeneration', focus: 'mobility', mode: 'mobility', minutes: Math.min(25, profile.sessionMinutes) });
  const order = split === 'full' ? ['A', 'B'] : ['U', 'L'];
  const days: (string | null)[] = Array(7).fill(null);
  let s = 0;
  slots.forEach((day, i) => {
    const isMobility = mobilityDays > 0 && i === slots.length - 1;
    days[day] = isMobility ? 'M' : order[s++ % order.length]!;
  });
  notes.push(split === 'full' ? 'Ganzkörper-Training: jede Muskelgruppe wird pro Einheit trainiert – ideal bei bis zu drei Einheiten.' : 'Oberkörper/Unterkörper im Wechsel: mehr Erholung pro Muskelgruppe bei vier oder mehr Einheiten.');
  notes.push('Die Übungen sind auf deine Ausgangswerte abgestimmt und bewusst eher leicht gewählt. Technik zuerst – gesteigert wird erst, wenn alle Sätze sauber gelingen.');
  if (profile.baseline.pushUps === null && profile.baseline.pullUps === null && profile.baseline.plankSeconds === null) {
    notes.push('Ohne Ausgangswerte startet der Plan auf Einsteigerniveau. Du kannst Übungen jederzeit leichter oder schwerer machen.');
  }
  const { plan, templates } = buildPlan({
    name: 'Persönlicher Startplan',
    source: 'starter',
    specs,
    days,
    minutes: profile.sessionMinutes,
    equipment: availableEquipment(profile.equipment),
    baseline: profile.baseline,
    now,
    seed: `starter:${profile.createdAt}`,
    ...(ids ? { ids } : {}),
  });
  return { plan, templates, notes };
}

/* Calendar logic lives in ./calendar (no exercise data → small start bundle). */
export { dayEntry, openDue, weekStats, weekStreak, PAUSE_LABEL, type DayEntry } from './calendar';
