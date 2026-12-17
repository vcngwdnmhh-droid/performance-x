import { createId } from '@/core/ids';
import type {
  Block,
  Checkin,
  Exercise,
  IntervalConfig,
  Session,
  SessionItem,
  SetEntry,
  TemplateItem,
  TimerState,
  TrainingMode,
  WorkoutTemplate,
} from '@/validation/training';

/**
 * Pure session logic. Every function returns a new Session and takes `now`
 * explicitly, so the live screen can be reconstructed after reloads and the
 * logic is fully unit-testable. Timers store absolute start times – a
 * backgrounded iPhone app shows the correct remaining time when it returns.
 */

export type IdGen = (prefix: string) => string;
const defaultIds: IdGen = (p) => createId(p);

export function emptySet(id: string): SetEntry {
  return { id, reps: null, seconds: null, weightKg: null, rpe: null, rir: null, tempo: null, distanceKm: null, done: false, completedAt: null };
}

export function itemFromExercise(
  ex: Exercise,
  opts: { block: Block; sets: number; reps: [number, number] | null; seconds: number | null; restSec: number; group: string | null; note?: string },
  ids: IdGen = defaultIds,
): SessionItem {
  return {
    id: ids('item'),
    exerciseId: ex.id,
    exerciseName: ex.name,
    measure: ex.measure,
    perSide: ex.perSide,
    block: opts.block,
    targetReps: ex.measure === 'reps' ? (opts.reps ?? [8, 12]) : null,
    targetSeconds: ex.measure === 'time' ? (opts.seconds ?? 30) : null,
    restSec: opts.restSec,
    group: opts.group,
    sets: Array.from({ length: opts.sets }, () => emptySet(ids('set'))),
    status: 'pending',
    replacedFrom: null,
    note: opts.note ?? '',
  };
}

function itemFromTemplate(t: TemplateItem, ex: Exercise | undefined, ids: IdGen): SessionItem | null {
  if (!ex) return null;
  return itemFromExercise(ex, { block: t.block, sets: t.sets, reps: t.reps, seconds: t.seconds, restSec: t.restSec, group: t.group, note: t.note }, ids);
}

export interface StartOptions {
  now: Date;
  date: string;
  planned: boolean;
  checkin: Checkin | null;
  ids?: IdGen;
}

/** Items whose exercise no longer exists are dropped and reported. */
export function startFromTemplate(tpl: WorkoutTemplate, index: Map<string, Exercise>, o: StartOptions): { session: Session; missing: string[] } {
  const ids = o.ids ?? defaultIds;
  const missing: string[] = [];
  const items: SessionItem[] = [];
  for (const t of tpl.items) {
    const it = itemFromTemplate(t, index.get(t.exerciseId), ids);
    if (it) items.push(it);
    else missing.push(t.exerciseId);
  }
  const iso = o.now.toISOString();
  const session: Session = {
    id: ids('session'),
    status: 'active',
    mode: tpl.mode,
    name: tpl.name,
    templateId: tpl.id,
    date: o.date,
    planned: o.planned,
    startedAt: iso,
    endedAt: null,
    pausedAt: null,
    pausedMs: 0,
    items,
    currentItemId: null,
    timer: null,
    interval: tpl.interval ?? null,
    notes: '',
    checkin: o.checkin,
    painReported: o.checkin?.pain === true,
    logged: false,
    createdAt: iso,
    updatedAt: iso,
    schemaVersion: 1,
  };
  return { session: withCursor(session), missing };
}

export function startEmpty(mode: TrainingMode, name: string, o: StartOptions): Session {
  const ids = o.ids ?? defaultIds;
  const iso = o.now.toISOString();
  return {
    id: ids('session'),
    status: 'active',
    mode,
    name,
    templateId: null,
    date: o.date,
    planned: o.planned,
    startedAt: iso,
    endedAt: null,
    pausedAt: null,
    pausedMs: 0,
    items: [],
    currentItemId: null,
    timer: null,
    interval: null,
    notes: '',
    checkin: o.checkin,
    painReported: o.checkin?.pain === true,
    logged: false,
    createdAt: iso,
    updatedAt: iso,
    schemaVersion: 1,
  };
}

const touch = (s: Session, now: Date): Session => ({ ...s, updatedAt: now.toISOString() });
const mapItem = (s: Session, itemId: string, fn: (it: SessionItem) => SessionItem): Session => ({
  ...s,
  items: s.items.map((it) => (it.id === itemId ? fn(it) : it)),
});

export const doneSets = (it: SessionItem) => it.sets.filter((x) => x.done).length;
const isOpen = (it: SessionItem) => it.status === 'pending' && it.sets.some((x) => !x.done);

/**
 * Next item to work on. Consecutive items sharing a group letter (superset,
 * circuit) alternate: within the group, the item with the fewest completed
 * sets comes next, ties broken by order.
 */
export function nextItemId(s: Session, afterItemId: string | null = null): string | null {
  const open = s.items.filter(isOpen);
  if (!open.length) return null;
  const after = afterItemId ? s.items.find((i) => i.id === afterItemId) : undefined;
  if (after?.group) {
    const groupOpen = open.filter((i) => i.group === after.group && i.block === after.block);
    if (groupOpen.length) {
      const idx = s.items.indexOf(after);
      // Round-robin: the next open group member after the current one, wrapping around.
      const ordered = [...groupOpen.filter((i) => s.items.indexOf(i) > idx), ...groupOpen.filter((i) => s.items.indexOf(i) <= idx)];
      const min = Math.min(...ordered.map(doneSets));
      return (ordered.find((i) => doneSets(i) === min) ?? ordered[0])!.id;
    }
  }
  const first = open[0]!;
  if (first.group) {
    const groupOpen = open.filter((i) => i.group === first.group && i.block === first.block);
    const min = Math.min(...groupOpen.map(doneSets));
    return groupOpen.find((i) => doneSets(i) === min)!.id;
  }
  return first.id;
}

function withCursor(s: Session, afterItemId: string | null = null): Session {
  const cur = s.items.find((i) => i.id === s.currentItemId);
  if (cur && isOpen(cur) && !afterItemId) return s;
  return { ...s, currentItemId: nextItemId(s, afterItemId) };
}

export function selectItem(s: Session, itemId: string, now: Date): Session {
  if (!s.items.some((i) => i.id === itemId)) return s;
  return touch({ ...s, currentItemId: itemId }, now);
}

export type SetValues = Partial<Pick<SetEntry, 'reps' | 'seconds' | 'weightKg' | 'rpe' | 'rir' | 'tempo' | 'distanceKm'>>;

export function updateSet(s: Session, itemId: string, setId: string, values: SetValues, now: Date): Session {
  return touch(
    mapItem(s, itemId, (it) => ({ ...it, sets: it.sets.map((x) => (x.id === setId ? { ...x, ...values } : x)) })),
    now,
  );
}

/**
 * Marks a set as done and starts the rest timer (if any). Values missing from
 * the input stay null – a set is never "invented".
 */
export function completeSet(s: Session, itemId: string, setId: string, values: SetValues, now: Date): Session {
  const item = s.items.find((i) => i.id === itemId);
  if (!item) return s;
  let next = mapItem(s, itemId, (it) => {
    const sets = it.sets.map((x) => (x.id === setId ? { ...x, ...values, done: true, completedAt: now.toISOString() } : x));
    const allDone = sets.every((x) => x.done);
    return { ...it, sets, status: allDone ? 'done' : it.status };
  });
  next = withCursor({ ...next, currentItemId: itemId }, itemId);
  const nextItem = next.items.find((i) => i.id === next.currentItemId);
  // In a group, rest only after the last member of a round (superset / circuit).
  const groupContinues = item.group !== null && nextItem?.group === item.group && doneSets(nextItem) < doneSets(next.items.find((i) => i.id === itemId)!);
  const rest = groupContinues ? 0 : item.restSec;
  next = { ...next, timer: rest > 0 && next.currentItemId ? { kind: 'rest', startedAt: now.getTime(), durationMs: rest * 1000, itemId } : null };
  return touch(next, now);
}

export function uncompleteSet(s: Session, itemId: string, setId: string, now: Date): Session {
  return touch(
    mapItem(s, itemId, (it) => ({ ...it, status: 'pending', sets: it.sets.map((x) => (x.id === setId ? { ...x, done: false, completedAt: null } : x)) })),
    now,
  );
}

export function addSet(s: Session, itemId: string, now: Date, ids: IdGen = defaultIds): Session {
  return touch(
    withCursor(mapItem(s, itemId, (it) => (it.sets.length >= 30 ? it : { ...it, status: 'pending', sets: [...it.sets, emptySet(ids('set'))] }))),
    now,
  );
}

export function removeSet(s: Session, itemId: string, setId: string, now: Date): Session {
  return touch(
    withCursor(
      mapItem(s, itemId, (it) => {
        if (it.sets.length <= 1) return it;
        const sets = it.sets.filter((x) => x.id !== setId);
        return { ...it, sets, status: sets.every((x) => x.done) ? 'done' : it.status };
      }),
    ),
    now,
  );
}

export function skipItem(s: Session, itemId: string, now: Date): Session {
  const next = mapItem(s, itemId, (it) => ({ ...it, status: 'skipped' }));
  return touch({ ...withCursor({ ...next, currentItemId: null }), timer: null }, now);
}

export function reopenItem(s: Session, itemId: string, now: Date): Session {
  const next = mapItem(s, itemId, (it) => ({ ...it, status: it.sets.every((x) => x.done) ? 'done' : 'pending' }));
  return touch(withCursor(next), now);
}

/** Replaces the exercise of an item; completed sets are kept, open sets get the new exercise. */
export function replaceExercise(s: Session, itemId: string, ex: Exercise, now: Date): Session {
  const next = mapItem(s, itemId, (it) => ({
    ...it,
    exerciseId: ex.id,
    exerciseName: ex.name,
    measure: ex.measure,
    perSide: ex.perSide,
    targetReps: ex.measure === 'reps' ? (it.targetReps ?? [8, 12]) : null,
    targetSeconds: ex.measure === 'time' ? (it.targetSeconds ?? 30) : null,
    replacedFrom: it.replacedFrom ?? it.exerciseId,
  }));
  return touch(next, now);
}

export function addExercise(s: Session, ex: Exercise, now: Date, ids: IdGen = defaultIds, block: Block = 'main'): Session {
  if (s.items.length >= 60) return s;
  const item = itemFromExercise(ex, { block, sets: 3, reps: [8, 12], seconds: 30, restSec: 90, group: null }, ids);
  return touch(withCursor({ ...s, items: [...s.items, item] }), now);
}

export function removeItem(s: Session, itemId: string, now: Date): Session {
  const next = { ...s, items: s.items.filter((i) => i.id !== itemId), timer: s.timer?.itemId === itemId ? null : s.timer };
  return touch(withCursor({ ...next, currentItemId: s.currentItemId === itemId ? null : s.currentItemId }), now);
}

export function moveItem(s: Session, itemId: string, dir: -1 | 1, now: Date): Session {
  const i = s.items.findIndex((x) => x.id === itemId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= s.items.length) return s;
  const items = [...s.items];
  [items[i], items[j]] = [items[j]!, items[i]!];
  return touch({ ...s, items }, now);
}

/* ───────────── Timers ───────────── */

export function startTimer(s: Session, timer: TimerState, now: Date): Session {
  return touch({ ...s, timer }, now);
}

export function clearTimer(s: Session, now: Date): Session {
  return touch({ ...s, timer: null }, now);
}

export function adjustRest(s: Session, deltaSec: number, now: Date): Session {
  if (!s.timer || s.timer.kind === 'hold') return s;
  return touch({ ...s, timer: { ...s.timer, durationMs: Math.max(0, s.timer.durationMs + deltaSec * 1000) } }, now);
}

/** Effective "now" for timers – frozen while the session is paused. */
const timerNow = (s: Session, nowMs: number) => (s.pausedAt ?? nowMs);

/** Remaining ms of a rest/countdown timer, elapsed ms of a hold timer. */
export function timerReading(s: Session, nowMs: number): { remainingMs: number | null; elapsedMs: number; finished: boolean } | null {
  const t = s.timer;
  if (!t) return null;
  const elapsed = Math.max(0, timerNow(s, nowMs) - t.startedAt);
  if (t.kind === 'hold') return { remainingMs: null, elapsedMs: elapsed, finished: t.targetMs > 0 && elapsed >= t.targetMs };
  const remaining = Math.max(0, t.durationMs - elapsed);
  return { remainingMs: remaining, elapsedMs: elapsed, finished: remaining === 0 };
}

export function pause(s: Session, now: Date): Session {
  if (s.pausedAt !== null || s.status !== 'active') return s;
  return touch({ ...s, pausedAt: now.getTime() }, now);
}

/** Resuming shifts running timers by the pause length, so no time is lost or gained. */
export function resume(s: Session, now: Date): Session {
  if (s.pausedAt === null) return s;
  const delta = Math.max(0, now.getTime() - s.pausedAt);
  return touch(
    {
      ...s,
      pausedAt: null,
      pausedMs: s.pausedMs + delta,
      timer: s.timer ? { ...s.timer, startedAt: s.timer.startedAt + delta } : null,
    },
    now,
  );
}

/** Active training time in ms (excludes pauses). */
export function activeMs(s: Session, nowMs: number): number {
  const end = s.endedAt ? new Date(s.endedAt).getTime() : (s.pausedAt ?? nowMs);
  return Math.max(0, end - new Date(s.startedAt).getTime() - s.pausedMs);
}

export function finish(s: Session, now: Date): Session {
  const resumed = resume(s, now);
  return touch({ ...resumed, status: 'completed', endedAt: now.toISOString(), timer: null, currentItemId: null }, now);
}

export function abort(s: Session, now: Date): Session {
  const resumed = resume(s, now);
  return touch({ ...resumed, status: 'aborted', endedAt: now.toISOString(), timer: null, currentItemId: null }, now);
}

/* ───────────── Intervals (HIIT / circuit by time) ───────────── */

export interface IntervalPhase {
  phase: 'work' | 'rest' | 'done';
  round: number;
  rounds: number;
  remainingMs: number;
  /** Index of the exercise for this round when items rotate. */
  itemIndex: number;
}

/**
 * Interval phase at a given elapsed time. The last round has no trailing rest.
 * Items rotate per work phase (round 1 → item 0, round 2 → item 1 …).
 */
export function intervalPhase(cfg: IntervalConfig, elapsedMs: number, itemCount: number): IntervalPhase {
  const work = cfg.workSec * 1000;
  const rest = cfg.restSec * 1000;
  const cycle = work + rest;
  const total = cfg.rounds * work + (cfg.rounds - 1) * rest;
  const count = Math.max(1, itemCount);
  if (elapsedMs >= total) return { phase: 'done', round: cfg.rounds, rounds: cfg.rounds, remainingMs: 0, itemIndex: (cfg.rounds - 1) % count };
  const round = Math.floor(elapsedMs / cycle);
  const within = elapsedMs - round * cycle;
  const itemIndex = round % count;
  if (within < work) return { phase: 'work', round: round + 1, rounds: cfg.rounds, remainingMs: work - within, itemIndex };
  return { phase: 'rest', round: round + 1, rounds: cfg.rounds, remainingMs: cycle - within, itemIndex: (round + 1) % count };
}

export const intervalTotalMs = (cfg: IntervalConfig) => cfg.rounds * cfg.workSec * 1000 + (cfg.rounds - 1) * cfg.restSec * 1000;

/* ───────────── Summary ───────────── */

export interface SessionSummary {
  durationMin: number | null;
  setsDone: number;
  setsPlanned: number;
  exercisesDone: number;
  totalReps: number | null;
  totalHoldSec: number | null;
  /** Only when weights were entered: sum of reps × kg. */
  volumeKg: number | null;
  distanceKm: number | null;
  avgRpe: number | null;
  skipped: number;
}

export function summarize(s: Session, nowMs: number = Date.now()): SessionSummary {
  const sets = s.items.flatMap((i) => i.sets.filter((x) => x.done).map((x) => ({ item: i, set: x })));
  const reps = sets.filter((x) => x.set.reps !== null);
  const holds = sets.filter((x) => x.set.seconds !== null);
  const weighted = sets.filter((x) => x.set.reps !== null && x.set.weightKg !== null && x.set.weightKg > 0);
  const dist = sets.filter((x) => x.set.distanceKm !== null);
  const rpes = sets.map((x) => x.set.rpe).filter((v): v is number => v !== null);
  const ms = s.logged && s.endedAt ? new Date(s.endedAt).getTime() - new Date(s.startedAt).getTime() : activeMs(s, nowMs);
  return {
    durationMin: ms > 0 ? Math.round(ms / 60000) : null,
    setsDone: sets.length,
    setsPlanned: s.items.reduce((n, i) => n + i.sets.length, 0),
    exercisesDone: s.items.filter((i) => i.sets.some((x) => x.done)).length,
    totalReps: reps.length ? reps.reduce((n, x) => n + (x.set.reps ?? 0), 0) : null,
    totalHoldSec: holds.length ? holds.reduce((n, x) => n + (x.set.seconds ?? 0), 0) : null,
    volumeKg: weighted.length ? Math.round(weighted.reduce((n, x) => n + (x.set.reps ?? 0) * (x.set.weightKg ?? 0), 0)) : null,
    distanceKm: dist.length ? Math.round(dist.reduce((n, x) => n + (x.set.distanceKm ?? 0), 0) * 100) / 100 : null,
    avgRpe: rpes.length ? Math.round((rpes.reduce((a, b) => a + b, 0) / rpes.length) * 10) / 10 : null,
    skipped: s.items.filter((i) => i.status === 'skipped').length,
  };
}

/** Pre-fill for the next set: last value entered for this item, else the target. Never a guess beyond that. */
export function suggestedValues(it: SessionItem): SetValues {
  const last = [...it.sets].reverse().find((x) => x.done);
  if (it.measure === 'time') return { seconds: last?.seconds ?? it.targetSeconds ?? null, weightKg: last?.weightKg ?? null };
  return { reps: last?.reps ?? it.targetReps?.[1] ?? null, weightKg: last?.weightKg ?? null };
}

/**
 * Records completed interval rounds as real sets: round r is credited to the
 * main item at index (r − 1) mod n with the work time as duration. Only
 * rounds that were actually completed are written.
 */
export function recordIntervals(s: Session, completedRounds: number, now: Date, ids: IdGen = defaultIds): Session {
  if (!s.interval) return s;
  const main = s.items.filter((i) => i.block === 'main' && i.status !== 'skipped');
  if (!main.length) return s;
  const rounds = Math.max(0, Math.min(completedRounds, s.interval.rounds));
  const perItem = new Map<string, number>();
  for (let r = 0; r < rounds; r++) {
    const it = main[r % main.length]!;
    perItem.set(it.id, (perItem.get(it.id) ?? 0) + 1);
  }
  const workSec = s.interval.workSec;
  const iso = now.toISOString();
  const items = s.items.map((it) => {
    if (!main.includes(it)) return it;
    const count = perItem.get(it.id) ?? 0;
    const sets: SetEntry[] = Array.from({ length: count }, () => ({ ...emptySet(ids('set')), seconds: workSec, done: true, completedAt: iso }));
    return { ...it, sets: count ? sets : it.sets, status: count ? ('done' as const) : it.status };
  });
  return touch({ ...s, items, timer: null, currentItemId: nextItemId({ ...s, items }) }, now);
}

/**
 * Marks every open set of an item as done without starting a rest timer and
 * without touching a running timer (used for warm-up check-off during HIIT).
 */
export function completeItemQuietly(s: Session, itemId: string, now: Date): Session {
  let acc = s;
  const it = s.items.find((i) => i.id === itemId);
  if (!it) return s;
  for (const set of it.sets) if (!set.done) acc = completeSet(acc, itemId, set.id, {}, now);
  return { ...acc, timer: s.timer, currentItemId: s.currentItemId === itemId ? acc.currentItemId : s.currentItemId };
}
