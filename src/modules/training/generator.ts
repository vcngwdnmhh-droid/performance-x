import { createId } from '@/core/ids';
import type { EquipmentId, Profile } from '@/validation/profile';
import type {
  Block,
  CategoryId,
  Exercise,
  IntervalConfig,
  PatternId,
  TemplateItem,
  TrainingMode,
  WorkoutTemplate,
} from '@/validation/training';
import { isAvailable } from '@/modules/exercises/library';
import { BUILTIN_EXERCISES } from '@/modules/exercises/data';

/**
 * Rule-based workout generator (no AI, fully offline, deterministic for a seed).
 * It only picks exercises from the library that are doable with the given
 * equipment and stays at or slightly below the estimated level – conservative
 * progression for a young athlete (CLAUDE.md → Nutzer & Inhalte).
 */

export const FOCUSES = [
  { id: 'full', label: 'Ganzkörper' },
  { id: 'upper', label: 'Oberkörper' },
  { id: 'lower', label: 'Unterkörper' },
  { id: 'push', label: 'Drücken (Push)' },
  { id: 'pull', label: 'Ziehen (Pull)' },
  { id: 'core', label: 'Rumpf' },
  { id: 'skills', label: 'Skills' },
  { id: 'mobility', label: 'Mobility' },
  { id: 'endurance', label: 'Kondition' },
  { id: 'outdoor', label: 'Outdoor-Ausdauer' },
] as const;
export type Focus = (typeof FOCUSES)[number]['id'];

export interface Levels {
  push: number;
  pull: number;
  legs: number;
  core: number;
}

const clampLevel = (n: number) => Math.min(4, Math.max(1, Math.round(n)));

/** Conservative level estimate from self-reported starting values. Unknown values → beginner-friendly 2. */
export function estimateLevels(baseline: Profile['baseline'] | null): Levels {
  const p = baseline?.pushUps ?? null;
  const u = baseline?.pullUps ?? null;
  const k = baseline?.plankSeconds ?? null;
  const push = p === null ? 2 : p < 5 ? 1 : p < 15 ? 2 : p < 30 ? 3 : 4;
  const pull = u === null ? 2 : u === 0 ? 2 : u < 8 ? 3 : 4;
  const core = k === null ? 2 : k < 30 ? 1 : k < 60 ? 2 : k < 120 ? 3 : 4;
  const legs = clampLevel((push + core) / 2);
  return { push, pull, legs, core };
}

/* ───────────── Slots ───────────── */

interface Slot {
  block: Block;
  patterns?: PatternId[];
  categories?: CategoryId[];
  families?: string[];
  measure?: 'reps' | 'time';
  level: keyof Levels | number;
  sets: number;
  reps?: [number, number];
  seconds?: number;
  rest: number;
}

const W = (patterns: PatternId[] | null, categories: CategoryId[] | null, extra: Partial<Slot> = {}): Slot => ({
  block: 'warmup',
  ...(patterns ? { patterns } : {}),
  ...(categories ? { categories } : {}),
  level: 1,
  sets: 1,
  reps: [8, 10],
  seconds: 40,
  rest: 0,
  ...extra,
});
const C = (extra: Partial<Slot> = {}): Slot => ({ block: 'cooldown', categories: ['mobility'], patterns: ['mobility'], measure: 'time', level: 1, sets: 1, seconds: 40, rest: 0, ...extra });
const M = (patterns: PatternId[], level: keyof Levels | number, extra: Partial<Slot> = {}): Slot => ({ block: 'main', patterns, level, sets: 3, reps: [6, 12], seconds: 30, rest: 90, ...extra });

const WARMUP: Slot[] = [W(['locomotion'], ['endurance'], { measure: 'time', seconds: 60 }), W(['mobility'], ['mobility'], { measure: 'reps' }), W(['mobility'], ['mobility'], { measure: 'reps' })];
const COOLDOWN: Slot[] = [C(), C(), C()];

function slotsFor(focus: Focus): Slot[] {
  switch (focus) {
    case 'full':
      return [...WARMUP, M(['horizontal-push'], 'push'), M(['vertical-pull', 'horizontal-pull'], 'pull'), M(['squat'], 'legs'), M(['horizontal-pull'], 'pull'), M(['lunge', 'hinge'], 'legs'), M(['anti-extension'], 'core', { reps: [8, 12], seconds: 30, rest: 60 }), ...COOLDOWN];
    case 'upper':
      return [...WARMUP, M(['horizontal-push'], 'push'), M(['vertical-pull'], 'pull'), M(['vertical-push'], 'push'), M(['horizontal-pull'], 'pull'), M(['isolation'], 'push', { categories: ['triceps', 'biceps', 'shoulders'], rest: 60, reps: [10, 15] }), M(['anti-rotation', 'anti-extension'], 'core', { rest: 60 }), ...COOLDOWN];
    case 'lower':
      return [...WARMUP, M(['squat'], 'legs'), M(['hinge'], 'legs'), M(['lunge'], 'legs'), M(['isolation'], 'legs', { categories: ['calves', 'glutes'], rest: 60, reps: [10, 15] }), M(['anti-rotation', 'anti-extension'], 'core', { rest: 60 }), ...COOLDOWN];
    case 'push':
      return [...WARMUP, M(['horizontal-push'], 'push'), M(['vertical-push'], 'push'), M(['horizontal-push'], 'push', { reps: [8, 15] }), M(['isolation'], 'push', { categories: ['triceps', 'shoulders'], rest: 60, reps: [10, 15] }), M(['anti-extension'], 'core', { rest: 60 }), ...COOLDOWN];
    case 'pull':
      return [...WARMUP, M(['vertical-pull'], 'pull'), M(['horizontal-pull'], 'pull'), M(['horizontal-pull'], 'pull', { categories: ['shoulders'], reps: [12, 15], rest: 60 }), M(['isolation'], 'pull', { categories: ['biceps', 'forearms'], rest: 60, reps: [10, 15] }), M(['hang', 'carry'], 'pull', { measure: 'time', rest: 60 }), ...COOLDOWN];
    case 'core':
      return [W(['locomotion'], ['endurance'], { measure: 'time', seconds: 60 }), W(['mobility'], ['mobility'], { measure: 'reps' }), M(['anti-extension'], 'core', { rest: 45 }), M(['anti-rotation'], 'core', { rest: 45 }), M(['flexion'], 'core', { rest: 45 }), M(['rotation'], 'core', { rest: 45 }), M(['hinge'], 'core', { categories: ['back'], rest: 45 }), C(), C()];
    case 'skills':
      return [...WARMUP, M(['skill-static'], 'push', { families: ['handstand'], measure: 'time', sets: 4, seconds: 20, rest: 120 }), M(['skill-static'], 'core', { families: ['l-sit'], measure: 'time', sets: 4, seconds: 15, rest: 120 }), M(['skill-static', 'skill-dynamic'], 'pull', { families: ['front-lever', 'muscle-up', 'back-lever'], sets: 4, seconds: 10, reps: [3, 5], rest: 150 }), M(['vertical-push'], 'push', { families: ['pike'], rest: 120, reps: [5, 8] }), M(['vertical-pull'], 'pull', { rest: 120, reps: [5, 8] }), ...COOLDOWN];
    case 'mobility':
      return [W(['locomotion'], ['endurance'], { measure: 'time', seconds: 60 }), ...Array.from({ length: 4 }, () => M(['mobility'], 1, { categories: ['mobility'], measure: 'reps', sets: 2, reps: [8, 10], rest: 15 })), ...Array.from({ length: 5 }, () => C({ block: 'main', sets: 1, seconds: 45, rest: 10 })), M(['balance'], 1, { categories: ['balance'], measure: 'time', sets: 2, seconds: 30, rest: 15 })];
    case 'endurance':
      return [W(['mobility'], ['mobility'], { measure: 'reps' }), W(['mobility'], ['mobility'], { measure: 'reps' }), ...Array.from({ length: 6 }, (_, i) => M(i % 2 ? ['plyometric', 'locomotion'] : ['locomotion'], 'legs', { categories: ['endurance'], measure: 'time', sets: 3, seconds: 30, rest: 30 })), M(['anti-extension'], 'core', { rest: 30 }), C(), C()];
    case 'outdoor':
      return [W(['mobility'], ['mobility'], { measure: 'reps' }), W(['mobility'], ['mobility'], { measure: 'reps' }), M(['locomotion'], 2, { families: ['outdoor'], measure: 'time', sets: 1, seconds: 1800, rest: 0 }), C(), C(), C()];
  }
}

/* ───────────── Picking ───────────── */

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

function pick(slot: Slot, pool: Exercise[], target: number, used: Set<string>, usedFamilies: Set<string>, seed: string): Exercise | null {
  const matches = (ex: Exercise, strict: boolean) => {
    if (used.has(ex.id)) return false;
    if (slot.measure && ex.measure !== slot.measure) return false;
    if (slot.families && !slot.families.includes(ex.family)) return false;
    if (slot.patterns && !slot.patterns.includes(ex.pattern)) return false;
    if (strict && slot.categories && !slot.categories.includes(ex.category)) return false;
    // Outdoor family only through explicit outdoor slots.
    if (!slot.families?.includes('outdoor') && ex.family === 'outdoor') return false;
    // Skills only in skill slots.
    if (!slot.families && (ex.pattern === 'skill-static' || ex.pattern === 'skill-dynamic')) return false;
    return true;
  };
  let candidates = pool.filter((ex) => matches(ex, true));
  if (!candidates.length && slot.categories) candidates = pool.filter((ex) => matches(ex, false));
  if (!candidates.length) return null;
  const score = (ex: Exercise) => {
    const d = ex.difficulty - target;
    const diffCost = d > 0 ? d * 4 : -d * 1.5; // never push above the level
    const familyCost = usedFamilies.has(ex.family) && slot.block === 'main' ? 2 : 0;
    const noise = (hash(`${seed}:${ex.id}`) % 1000) / 1000; // deterministic variety
    return diffCost + familyCost + noise * 1.2;
  };
  return candidates.sort((a, b) => score(a) - score(b))[0] ?? null;
}

export interface GenerateOptions {
  focus: Focus;
  minutes: number;
  mode: TrainingMode;
  equipment: readonly EquipmentId[];
  levels: Levels;
  /** Optional difficulty offset chosen by the user (−1 easier … +1 harder). */
  intensity?: -1 | 0 | 1;
  seed: string;
  name?: string;
  now: Date;
  ids?: (prefix: string) => string;
}

export const MODE_LABEL: Record<TrainingMode, string> = {
  standard: 'Standard',
  circuit: 'Zirkel',
  superset: 'Supersatz',
  isometric: 'Isometrisch',
  hiit: 'HIIT',
  skill: 'Skill',
  free: 'Frei',
  quick: 'Quick',
  mobility: 'Mobility',
  outdoor: 'Outdoor',
};

/**
 * Rough duration estimate in minutes (work + rests + ~30 s set-up per exercise).
 * With an interval config, the main block is timed by the intervals.
 */
export function estimateMinutes(
  items: readonly Pick<TemplateItem, 'sets' | 'reps' | 'seconds' | 'restSec' | 'exerciseId' | 'block'>[],
  index: Map<string, Exercise>,
  interval: IntervalConfig | null = null,
): number {
  let sec = interval ? interval.rounds * interval.workSec + Math.max(0, interval.rounds - 1) * interval.restSec : 0;
  for (const it of items) {
    if (interval && it.block === 'main') continue;
    const ex = index.get(it.exerciseId);
    const side = ex?.perSide ? 2 : 1;
    const work = ex?.measure === 'time' ? (it.seconds ?? 30) : (it.reps ? (it.reps[0] + it.reps[1]) / 2 : 10) * 3;
    sec += it.sets * work * side + Math.max(0, it.sets - 1) * it.restSec + 30;
  }
  return Math.max(1, Math.round(sec / 60));
}

export function generateWorkout(o: GenerateOptions): WorkoutTemplate {
  const ids = o.ids ?? ((p: string) => createId(p));
  const index = new Map<string, Exercise>();
  const pool: Exercise[] = [];
  for (const ex of POOL()) {
    index.set(ex.id, ex);
    if (isAvailable(ex, o.equipment)) pool.push(ex);
  }
  const mode = o.mode;
  let slots = slotsFor(o.focus);
  if (mode === 'isometric') slots = slots.map((s) => (s.block === 'main' && !s.families ? { ...s, measure: 'time' as const, seconds: 30 } : s));

  const used = new Set<string>();
  const usedFamilies = new Set<string>();
  const items: TemplateItem[] = [];
  for (const [i, slot] of slots.entries()) {
    const base = typeof slot.level === 'number' ? slot.level : o.levels[slot.level];
    const target = slot.block === 'main' ? Math.min(5, Math.max(1, base + (o.intensity ?? 0))) : 1;
    const ex = pick(slot, pool, target, used, usedFamilies, `${o.seed}:${i}`);
    if (!ex) continue;
    used.add(ex.id);
    usedFamilies.add(ex.family);
    const isSkill = o.focus === 'skills' || mode === 'skill';
    items.push({
      id: ids('ti'),
      exerciseId: ex.id,
      block: slot.block,
      sets: slot.sets,
      reps: ex.measure === 'reps' ? (slot.reps ?? [8, 12]) : null,
      seconds: ex.measure === 'time' ? (slot.seconds ?? 30) : null,
      restSec: isSkill && slot.block === 'main' ? Math.max(slot.rest, 120) : slot.rest,
      group: null,
      note: '',
    });
  }

  let interval: IntervalConfig | null = null;
  let finalItems = shapeForMode(items, mode);
  if (mode === 'hiit') {
    const main = finalItems.filter((i) => i.block === 'main');
    const work = 30;
    const rest = 30;
    const rounds = Math.max(4, Math.min(30, Math.floor(((o.minutes - 4) * 60) / (work + rest))));
    interval = { workSec: work, restSec: rest, rounds };
    finalItems = [...finalItems.filter((i) => i.block === 'warmup'), ...main.map((i) => ({ ...i, sets: 1, restSec: 0 })), ...finalItems.filter((i) => i.block === 'cooldown')];
  }

  // Fit into the available time: reduce sets first, then drop the last main exercises (keep warm-up).
  const fit = (list: TemplateItem[]) => estimateMinutes(list, index, null) <= o.minutes;
  if (mode !== 'hiit') {
    let guard = 0;
    while (!fit(finalItems) && guard++ < 40) {
      const mains = finalItems.filter((i) => i.block === 'main');
      const reducible = [...mains].reverse().find((i) => i.sets > 2);
      if (reducible) {
        finalItems = finalItems.map((i) => (i.id === reducible.id ? { ...i, sets: i.sets - 1 } : i));
        continue;
      }
      const cool = finalItems.filter((i) => i.block === 'cooldown');
      if (cool.length > 1) {
        const last = cool[cool.length - 1]!;
        finalItems = finalItems.filter((i) => i.id !== last.id);
        continue;
      }
      if (mains.length > 2) {
        const last = mains[mains.length - 1]!;
        finalItems = finalItems.filter((i) => i.id !== last.id);
        continue;
      }
      const warm = finalItems.filter((i) => i.block === 'warmup');
      if (warm.length > 1) {
        finalItems = finalItems.filter((i) => i.id !== warm[warm.length - 1]!.id);
        continue;
      }
      break;
    }
  }

  const iso = o.now.toISOString();
  const focusLabel = FOCUSES.find((f) => f.id === o.focus)?.label ?? o.focus;
  return {
    id: ids('tpl'),
    name: o.name ?? `${focusLabel} · ${MODE_LABEL[mode]} · ${o.minutes} min`,
    mode,
    description: `Automatisch erstellt aus der Übungsbibliothek für deine Ausrüstung (${focusLabel}, ${MODE_LABEL[mode]}).`,
    items: finalItems,
    interval,
    source: 'generator',
    createdAt: iso,
    updatedAt: iso,
    schemaVersion: 1,
  };
}

function shapeForMode(items: TemplateItem[], mode: TrainingMode): TemplateItem[] {
  if (mode === 'circuit' || mode === 'quick') {
    return items.map((i) => (i.block === 'main' ? { ...i, group: 'A', restSec: mode === 'quick' ? 45 : 60 } : i));
  }
  if (mode === 'superset') {
    let n = 0;
    return items.map((i) => {
      if (i.block !== 'main') return i;
      const group = String.fromCharCode(65 + Math.floor(n++ / 2));
      return { ...i, group, restSec: 90 };
    });
  }
  return items;
}

/** The generator uses the curated built-in library only (custom exercises lack progression data). */
const POOL = () => BUILTIN_EXERCISES;

/* ───────────── Quick training & travel ───────────── */

export const QUICK_PRESETS = [
  { id: 'quick-5', minutes: 5, focus: 'mobility' as Focus, label: '5 min Bewegungspause' },
  { id: 'quick-10', minutes: 10, focus: 'full' as Focus, label: '10 min Ganzkörper' },
  { id: 'quick-15-core', minutes: 15, focus: 'core' as Focus, label: '15 min Rumpf' },
  { id: 'quick-15-upper', minutes: 15, focus: 'upper' as Focus, label: '15 min Oberkörper' },
  { id: 'quick-20', minutes: 20, focus: 'full' as Focus, label: '20 min Ganzkörper' },
  { id: 'quick-30', minutes: 30, focus: 'full' as Focus, label: '30 min Ganzkörper' },
  { id: 'quick-10-mobility', minutes: 10, focus: 'mobility' as Focus, label: '10 min Mobility' },
] as const;

/** Travel mode: bodyweight only plus whatever the user says they have with them. */
export const TRAVEL_EQUIPMENT_OPTIONS: readonly EquipmentId[] = ['bands', 'jump-rope', 'furniture', 'mat'];
