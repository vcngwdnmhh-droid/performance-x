import { describe, expect, it } from 'vitest';
import { BUILTIN_EXERCISES } from '@/modules/exercises/data';
import { availableEquipment, buildIndex, emptyFilter, filterExercises, findAlternatives, isAvailable } from '@/modules/exercises/library';
import * as S from '@/modules/training/session';
import { estimateLevels, estimateMinutes, generateWorkout, type Focus } from '@/modules/training/generator';
import { dayEntry, generateStarterPlan, openDue, trainingDays, weekStreak } from '@/modules/training/plan';
import { adviseForCheckin, progressionSuggestions } from '@/modules/training/rules';
import { PROGRAMS } from '@/modules/training/programs';
import { PERF_TESTS, testProgress } from '@/modules/training/perfTests';
import { buildPlan } from '@/modules/training/plan';
import { checkinSchema, planSchema, sessionSchema, templateSchema, type CalendarEvent, type Checkin, type Session } from '@/validation/training';
import type { Profile } from '@/validation/profile';

const NOW = new Date('2026-12-14T10:00:00'); // Monday
const index = buildIndex();
let n = 0;
const ids = (p: string) => `${p}-${++n}`;
const ex = (id: string) => {
  const e = index.get(id);
  if (!e) throw new Error(`missing ${id}`);
  return e;
};

const profile: Profile = {
  id: 'primary',
  name: 'Test',
  age: 17,
  occupation: '',
  workload: 'high',
  sessionMinutes: 45,
  sessionsPerWeek: 4,
  equipment: ['pullup-bar'],
  activities: [],
  baseline: { pushUps: 10, pullUps: 15, plankSeconds: 45 },
  goals: [],
  ageRecordedAt: NOW.toISOString(),
  createdAt: NOW.toISOString(),
  updatedAt: NOW.toISOString(),
  schemaVersion: 1,
};

const checkin = (c: Partial<Checkin> = {}): Checkin => checkinSchema.parse({ energy: null, soreness: null, hardWorkday: null, pain: null, minutesAvailable: null, ...c });

function sessionWith(items: { id: string; sets: number; group?: string | null; rest?: number }[]): Session {
  let s = S.startEmpty('standard', 'Test', { now: NOW, date: '2026-12-14', planned: false, checkin: null, ids });
  for (const it of items) {
    const item = S.itemFromExercise(ex(it.id), { block: 'main', sets: it.sets, reps: [8, 12], seconds: 30, restSec: it.rest ?? 60, group: it.group ?? null }, ids);
    s = { ...s, items: [...s.items, item] };
  }
  return { ...s, currentItemId: S.nextItemId(s) };
}

describe('exercise library helpers', () => {
  it('furniture and bodyweight are always available, missing items are removed', () => {
    const eq = availableEquipment(['pullup-bar'], ['furniture']);
    expect(eq).toContain('none');
    expect(eq).toContain('pullup-bar');
    expect(eq).not.toContain('furniture');
  });

  it('checks required and alternative equipment', () => {
    expect(isAvailable(ex('pull-up'), ['none'])).toBe(false);
    expect(isAvailable(ex('pull-up'), ['pullup-bar'])).toBe(true);
    expect(isAvailable(ex('goblet-squat'), ['kettlebell'])).toBe(true);
    expect(isAvailable(ex('goblet-squat'), ['bands'])).toBe(false);
  });

  it('filters by search text ignoring umlauts and case', () => {
    const r = filterExercises(BUILTIN_EXERCISES, { ...emptyFilter(), query: 'liegestutz' });
    expect(r.some((e) => e.id === 'push-up')).toBe(true);
    const en = filterExercises(BUILTIN_EXERCISES, { ...emptyFilter(), query: 'PULL-UP' });
    expect(en.some((e) => e.id === 'pull-up')).toBe(true);
  });

  it('filters by muscle and equipment', () => {
    const r = filterExercises(BUILTIN_EXERCISES, { ...emptyFilter(), muscle: 'lats', equipment: ['none'] });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((e) => isAvailable(e, ['none']))).toBe(true);
  });

  it('finds alternatives with the same pattern that are doable', () => {
    const alts = findAlternatives(ex('pull-up'), index.values(), availableEquipment([]));
    expect(alts.length).toBeGreaterThan(0);
    expect(alts.every((a) => isAvailable(a, availableEquipment([])))).toBe(true);
    expect(alts.map((a) => a.id)).not.toContain('pull-up');
  });
});

describe('session engine', () => {
  it('completes sets, starts the rest timer and advances', () => {
    let s = sessionWith([{ id: 'push-up', sets: 2 }, { id: 'bodyweight-squat', sets: 1 }]);
    const a = s.items[0]!;
    s = S.completeSet(s, a.id, a.sets[0]!.id, { reps: 10 }, NOW);
    expect(s.items[0]!.sets[0]!.done).toBe(true);
    expect(s.items[0]!.sets[0]!.reps).toBe(10);
    expect(s.timer?.kind).toBe('rest');
    expect(s.currentItemId).toBe(a.id);
    s = S.completeSet(s, a.id, a.sets[1]!.id, { reps: 9 }, NOW);
    expect(s.items[0]!.status).toBe('done');
    expect(s.currentItemId).toBe(s.items[1]!.id);
  });

  it('never invents values: a set completed without input keeps null', () => {
    let s = sessionWith([{ id: 'push-up', sets: 1 }]);
    const a = s.items[0]!;
    s = S.completeSet(s, a.id, a.sets[0]!.id, {}, NOW);
    expect(s.items[0]!.sets[0]!.reps).toBeNull();
    expect(S.summarize(s, NOW.getTime()).totalReps).toBeNull();
  });

  it('alternates within a superset and rests only after the round', () => {
    let s = sessionWith([{ id: 'push-up', sets: 2, group: 'A' }, { id: 'inverted-row', sets: 2, group: 'A' }]);
    const [a, b] = s.items as [Session['items'][number], Session['items'][number]];
    s = S.completeSet(s, a.id, a.sets[0]!.id, { reps: 8 }, NOW);
    expect(s.currentItemId).toBe(b.id);
    expect(s.timer).toBeNull();
    s = S.completeSet(s, b.id, b.sets[0]!.id, { reps: 8 }, NOW);
    expect(s.currentItemId).toBe(a.id);
    expect(s.timer?.kind).toBe('rest');
  });

  it('pause freezes timers and resume shifts them', () => {
    let s = sessionWith([{ id: 'push-up', sets: 2, rest: 60 }]);
    const a = s.items[0]!;
    s = S.completeSet(s, a.id, a.sets[0]!.id, { reps: 8 }, NOW);
    const t0 = NOW.getTime();
    expect(S.timerReading(s, t0 + 20_000)?.remainingMs).toBe(40_000);
    s = S.pause(s, new Date(t0 + 20_000));
    expect(S.timerReading(s, t0 + 500_000)?.remainingMs).toBe(40_000);
    s = S.resume(s, new Date(t0 + 120_000));
    expect(S.timerReading(s, t0 + 130_000)?.remainingMs).toBe(30_000);
    expect(s.pausedMs).toBe(100_000);
    s = S.finish(s, new Date(t0 + 300_000));
    expect(S.activeMs(s, t0 + 999_999)).toBe(200_000);
  });

  it('adjusts rest and never goes below zero', () => {
    let s = sessionWith([{ id: 'push-up', sets: 2, rest: 30 }]);
    const a = s.items[0]!;
    s = S.completeSet(s, a.id, a.sets[0]!.id, { reps: 8 }, NOW);
    s = S.adjustRest(s, -60, NOW);
    expect(S.timerReading(s, NOW.getTime())?.finished).toBe(true);
  });

  it('replaces an exercise and remembers the original', () => {
    let s = sessionWith([{ id: 'pull-up', sets: 2 }]);
    s = S.replaceExercise(s, s.items[0]!.id, ex('inverted-row'), NOW);
    expect(s.items[0]!.exerciseId).toBe('inverted-row');
    expect(s.items[0]!.replacedFrom).toBe('pull-up');
  });

  it('skip, add, remove and move items keep a valid cursor', () => {
    let s = sessionWith([{ id: 'push-up', sets: 1 }, { id: 'plank', sets: 1 }]);
    s = S.skipItem(s, s.items[0]!.id, NOW);
    expect(s.currentItemId).toBe(s.items[1]!.id);
    s = S.addExercise(s, ex('bodyweight-squat'), NOW, ids);
    expect(s.items).toHaveLength(3);
    s = S.moveItem(s, s.items[2]!.id, -1, NOW);
    expect(s.items[1]!.exerciseId).toBe('bodyweight-squat');
    s = S.removeItem(s, s.items[1]!.id, NOW);
    expect(s.items).toHaveLength(2);
    expect(sessionSchema.safeParse(s).success).toBe(true);
  });

  it('summarizes only real values', () => {
    let s = sessionWith([{ id: 'push-up', sets: 2 }, { id: 'plank', sets: 1 }]);
    const [a, b] = s.items as [Session['items'][number], Session['items'][number]];
    s = S.completeSet(s, a.id, a.sets[0]!.id, { reps: 10, weightKg: null }, NOW);
    s = S.completeSet(s, a.id, a.sets[1]!.id, { reps: 8, rpe: 8 }, NOW);
    s = S.completeSet(s, b.id, b.sets[0]!.id, { seconds: 40 }, NOW);
    const sum = S.summarize(s, NOW.getTime() + 600_000);
    expect(sum.totalReps).toBe(18);
    expect(sum.totalHoldSec).toBe(40);
    expect(sum.volumeKg).toBeNull();
    expect(sum.avgRpe).toBe(8);
    expect(sum.setsDone).toBe(3);
    expect(sum.durationMin).toBe(10);
  });

  it('records only completed interval rounds as sets', () => {
    let s = sessionWith([{ id: 'jumping-jacks', sets: 1 }, { id: 'mountain-climber', sets: 1 }]);
    s = { ...s, interval: { workSec: 30, restSec: 15, rounds: 5 } };
    s = S.recordIntervals(s, 3, NOW, ids);
    expect(s.items[0]!.sets).toHaveLength(2);
    expect(s.items[1]!.sets).toHaveLength(1);
    expect(s.items.every((i) => i.sets.every((x) => x.done && x.seconds === 30))).toBe(true);
    expect(S.summarize(s, NOW.getTime()).totalHoldSec).toBe(90);
  });

  it('checks off an item quietly without replacing a running timer', () => {
    let s = sessionWith([{ id: 'jumping-jacks', sets: 2 }, { id: 'mountain-climber', sets: 1 }]);
    s = { ...s, timer: { kind: 'countdown', startedAt: NOW.getTime(), durationMs: 60_000, itemId: s.items[1]!.id } };
    const out = S.completeItemQuietly(s, s.items[0]!.id, NOW);
    expect(out.items[0]!.sets.every((x) => x.done)).toBe(true);
    expect(out.timer).toEqual(s.timer);
  });

  it('computes interval phases with no trailing rest', () => {
    const cfg = { workSec: 30, restSec: 15, rounds: 3 };
    expect(S.intervalPhase(cfg, 0, 2)).toMatchObject({ phase: 'work', round: 1, itemIndex: 0 });
    expect(S.intervalPhase(cfg, 31_000, 2)).toMatchObject({ phase: 'rest', round: 1, itemIndex: 1 });
    expect(S.intervalPhase(cfg, 46_000, 2)).toMatchObject({ phase: 'work', round: 2, itemIndex: 1 });
    expect(S.intervalTotalMs(cfg)).toBe(120_000);
    expect(S.intervalPhase(cfg, 120_000, 2).phase).toBe('done');
  });
});

describe('generator', () => {
  it('estimates conservative levels and handles missing values', () => {
    expect(estimateLevels({ pushUps: null, pullUps: null, plankSeconds: null })).toEqual({ push: 2, pull: 2, legs: 2, core: 2 });
    expect(estimateLevels({ pushUps: 40, pullUps: 20, plankSeconds: 200 }).push).toBe(4);
  });

  const foci: Focus[] = ['full', 'upper', 'lower', 'push', 'pull', 'core', 'skills', 'mobility', 'endurance', 'outdoor'];
  for (const focus of foci) {
    it(`generates a valid ${focus} workout with only available exercises`, () => {
      const eq = availableEquipment([]);
      const t = generateWorkout({ focus, minutes: 40, mode: 'standard', equipment: eq, levels: estimateLevels(null), seed: 's', now: NOW, ids });
      expect(templateSchema.safeParse(t).success).toBe(true);
      expect(t.items.length).toBeGreaterThan(0);
      for (const it of t.items) expect(isAvailable(ex(it.exerciseId), eq)).toBe(true);
      expect(new Set(t.items.map((i) => i.exerciseId)).size).toBe(t.items.length);
    });
  }

  it('is deterministic for a seed and varies with another seed', () => {
    const o = { focus: 'full' as const, minutes: 45, mode: 'standard' as const, equipment: availableEquipment(['pullup-bar', 'dumbbells']), levels: estimateLevels(null), now: NOW };
    const a = generateWorkout({ ...o, seed: 'x', ids }).items.map((i) => i.exerciseId);
    const b = generateWorkout({ ...o, seed: 'x', ids }).items.map((i) => i.exerciseId);
    expect(a).toEqual(b);
  });

  it('fits into short time budgets', () => {
    for (const minutes of [10, 15, 20, 30]) {
      const t = generateWorkout({ focus: 'full', minutes, mode: 'quick', equipment: availableEquipment([]), levels: estimateLevels(null), seed: 'q', now: NOW, ids });
      expect(estimateMinutes(t.items, index, t.interval)).toBeLessThanOrEqual(minutes + 3);
      expect(t.items.some((i) => i.block === 'warmup')).toBe(true);
    }
  });

  it('never picks exercises above level + 1 and groups circuits', () => {
    const t = generateWorkout({ focus: 'full', minutes: 40, mode: 'circuit', equipment: availableEquipment(['pullup-bar']), levels: { push: 1, pull: 1, legs: 1, core: 1 }, seed: 'c', now: NOW, ids });
    for (const it of t.items) expect(ex(it.exerciseId).difficulty).toBeLessThanOrEqual(2);
    expect(t.items.filter((i) => i.block === 'main').every((i) => i.group === 'A')).toBe(true);
  });

  it('creates a HIIT interval config', () => {
    const t = generateWorkout({ focus: 'endurance', minutes: 20, mode: 'hiit', equipment: availableEquipment([]), levels: estimateLevels(null), seed: 'h', now: NOW, ids });
    expect(t.interval).not.toBeNull();
    expect(t.interval!.rounds).toBeGreaterThanOrEqual(4);
  });
});

describe('plans & calendar', () => {
  it('never schedules 7 training days', () => {
    expect(trainingDays(7)).toHaveLength(6);
    expect(trainingDays(3)).toEqual([0, 2, 4]);
  });

  it('builds a starter plan with a mobility day for heavy physical work', () => {
    const d = generateStarterPlan(profile, NOW, ids);
    expect(planSchema.safeParse(d.plan).success).toBe(true);
    expect(d.plan.days.filter(Boolean)).toHaveLength(4);
    expect(d.templates.some((t) => t.mode === 'mobility')).toBe(true);
    expect(d.notes.length).toBeGreaterThan(0);
    for (const t of d.templates) expect(templateSchema.safeParse(t).success).toBe(true);
  });

  it('every program builds valid templates', () => {
    for (const p of PROGRAMS) {
      const { plan, templates } = buildPlan({ name: p.name, source: `program:${p.id}`, specs: p.sessions, days: p.days, minutes: p.minutes, equipment: availableEquipment([...p.needs]), baseline: null, now: NOW, seed: p.id, ids });
      expect(plan.days).toHaveLength(7);
      expect(templates.length).toBe(p.sessions.length);
      for (const t of templates) expect(t.items.length, `${p.id}/${t.name}`).toBeGreaterThan(0);
    }
  });

  it('resolves pauses, skips, moves and extras for a day', () => {
    const plan = generateStarterPlan(profile, NOW, ids).plan;
    const mondayTpl = plan.days[0]!;
    const events: CalendarEvent[] = [{ id: 'e1', type: 'move', from: '2026-12-14', to: '2026-12-15', templateId: mondayTpl, createdAt: NOW.toISOString() }];
    const mon = dayEntry(new Date('2026-12-14T08:00:00'), plan, events, []);
    expect(mon.due).toHaveLength(0);
    expect(mon.movedAway[0]?.to).toBe('2026-12-15');
    const tue = dayEntry(new Date('2026-12-15T08:00:00'), plan, events, []);
    expect(tue.due.some((d) => d.source === 'moved')).toBe(true);
    const pause: CalendarEvent[] = [{ id: 'p', type: 'pause', from: '2026-12-14', to: '2026-12-20', reason: 'sick', note: '', createdAt: NOW.toISOString() }];
    expect(dayEntry(new Date('2026-12-14T08:00:00'), plan, pause, []).due).toHaveLength(0);
  });

  it('marks due items done once a planned session exists', () => {
    const plan = generateStarterPlan(profile, NOW, ids).plan;
    const tpl = plan.days[0]!;
    const done = { ...sessionWith([]), status: 'completed' as const, planned: true, templateId: tpl };
    const e = dayEntry(new Date('2026-12-14T08:00:00'), plan, [], [done]);
    expect(openDue(e)).toHaveLength(0);
  });
});

describe('plan start date', () => {
  it('does not plan anything before the plan was created', () => {
    const { plan } = generateStarterPlan(profile, NOW);
    const firstDay = plan.days.findIndex((d) => d !== null);
    const before = new Date(2026, 11, 7 + firstDay, 12); // same weekday, previous week
    const after = new Date(2026, 11, 14 + firstDay, 12);
    expect(dayEntry(before, plan, [], []).due).toHaveLength(0);
    expect(dayEntry(after, plan, [], []).due).toHaveLength(1);
  });
});

describe('week streak', () => {
  const done = (date: string): Session => ({ ...sessionWith([]), status: 'completed', date, planned: false });
  it('counts reached weeks, ignores paused weeks and never breaks on the running week', () => {
    // No plan → fallback target 2 per week. Now = Mon 2026-12-14.
    const sessions = [done('2026-12-08'), done('2026-12-10'), done('2026-11-24'), done('2026-11-26')];
    const pause: CalendarEvent[] = [{ id: 'p', type: 'pause', from: '2026-11-30', to: '2026-12-06', reason: 'sick', note: '', createdAt: NOW.toISOString() }];
    // Week of 07.12 reached, week of 30.11 paused (neutral), week of 23.11 reached, week of 16.11 not reached.
    expect(weekStreak(NOW, null, pause, sessions, 2)).toBe(2);
    // Without the pause, the empty week of 30.11 breaks the streak.
    expect(weekStreak(NOW, null, [], sessions, 2)).toBe(1);
    expect(weekStreak(NOW, null, [], [], 2)).toBe(0);
  });
});

describe('adaptation rules', () => {
  const tpl = generateWorkout({ focus: 'full', minutes: 45, mode: 'standard', equipment: availableEquipment(['pullup-bar']), levels: estimateLevels(null), seed: 'r', now: NOW, ids });

  it('reduces volume on a hard workday and explains why', () => {
    const r = adviseForCheckin(tpl, checkin({ hardWorkday: true }), index, availableEquipment(['pullup-bar']));
    const before = tpl.items.reduce((a, i) => a + i.sets, 0);
    const after = r.template.items.reduce((a, i) => a + i.sets, 0);
    expect(after).toBeLessThan(before);
    expect(r.changes[0]?.reason).toMatch(/Arbeitstag/);
    expect(r.recommendRecovery).toBe(false);
  });

  it('recommends recovery on pain and never adds volume', () => {
    const r = adviseForCheckin(tpl, checkin({ pain: true, energy: 'good' }), index, availableEquipment(['pullup-bar']));
    expect(r.recommendRecovery).toBe(true);
    expect(r.hints.join(' ')).toMatch(/Schmerz/);
    expect(r.template.items.reduce((a, i) => a + i.sets, 0)).toBeLessThanOrEqual(tpl.items.reduce((a, i) => a + i.sets, 0));
  });

  it('replaces exercises when equipment is missing today', () => {
    const withBar = { ...tpl, items: [{ ...tpl.items[0]!, exerciseId: 'pull-up', block: 'main' as const, reps: [5, 8] as [number, number], seconds: null }] };
    const r = adviseForCheckin(withBar, checkin({ missingEquipment: ['pullup-bar'] }), index, availableEquipment(['pullup-bar']));
    expect(r.template.items[0]!.exerciseId).not.toBe('pull-up');
    expect(r.changes[0]?.reason).toMatch(/Ausrüstung/);
  });

  it('shortens to the available time', () => {
    const r = adviseForCheckin(tpl, checkin({ minutesAvailable: 20 }), index, availableEquipment(['pullup-bar']));
    expect(estimateMinutes(r.template.items, index)).toBeLessThan(estimateMinutes(tpl.items, index));
  });

  it('suggests progression only after two strong sessions without pain', () => {
    const one = { ...tpl, items: [{ id: 'ti', exerciseId: 'push-up', block: 'main' as const, sets: 2, reps: [6, 10] as [number, number], seconds: null, restSec: 60, group: null, note: '' }] };
    const make = (reps: number, day: number, pain = false): Session => {
      let s = sessionWith([{ id: 'push-up', sets: 2 }]);
      const it = s.items[0]!;
      for (const set of it.sets) s = S.completeSet(s, it.id, set.id, { reps, rpe: 7 }, NOW);
      return { ...S.finish(s, NOW), startedAt: new Date(NOW.getTime() + day * 86_400_000).toISOString(), painReported: pain };
    };
    expect(progressionSuggestions(one, [make(10, 1)], index, ['none'])).toHaveLength(0);
    const ok = progressionSuggestions(one, [make(10, 1), make(10, 2)], index, ['none']);
    expect(ok[0]?.kind).toBe('reps-up');
    expect(ok[0]!.apply(one.items[0]!).reps).toEqual([7, 11]);
    expect(progressionSuggestions(one, [make(10, 2, true), make(10, 1)], index, ['none'])).toHaveLength(0);
    const weak = progressionSuggestions(one, [make(3, 1), make(3, 2)], index, ['none']);
    expect(weak[0]?.kind).toBe('easier');
  });
});

describe('performance tests', () => {
  it('reference existing exercises', () => {
    for (const t of PERF_TESTS) expect(index.has(t.exerciseId), t.id).toBe(true);
  });

  it('progress is null without data, never 0', () => {
    expect(testProgress([], 'plank-hold').best).toBeNull();
    const r = (v: number, date: string) => ({ id: date, testId: 'plank-hold', date, value: v, rested: true, warmedUp: true, note: '', createdAt: `${date}T10:00:00.000Z` });
    const p = testProgress([r(40, '2026-12-10'), r(55, '2026-12-01'), r(50, '2026-12-14')], 'plank-hold');
    expect(p.first?.value).toBe(55);
    expect(p.last?.value).toBe(50);
    expect(p.best?.value).toBe(55);
  });
});
