import { describe, expect, it } from 'vitest';
import { buildIndex } from '@/modules/exercises/library';
import * as S from '@/modules/training/session';
import { sessionSchema, type CalendarEvent, type Session } from '@/validation/training';
import { facts, longestStreak, currentStreak, type RpgData } from '@/modules/rpg/engine';
import { levelHistory, planXp, reconcile, totalXp, workoutXp, XP_RULES } from '@/modules/rpg/xp';
import { evaluateAchievements } from '@/modules/rpg/achievements';
import { allMissions, monthMissions, weekMissions } from '@/modules/rpg/missions';
import { attributes } from '@/modules/rpg/attributes';
import { SKILL_NODES, nodeById } from '@/modules/rpg/skillTree';
import { DEFAULT_LOOK, availableTitles, effectiveLook, ITEMS } from '@/modules/rpg/inventory';
import { BUILTIN_EXERCISES } from '@/modules/exercises/data';
import type { XpTransaction } from '@/validation/rpg';

const NOW = new Date('2026-12-17T18:00:00'); // Thursday
const index = buildIndex();
let n = 0;
const ids = (p: string) => `${p}-${++n}`;

function session(date: string, minutes: number, exercises: Record<string, { reps?: number; seconds?: number; rpe?: number }[]>, o: { pain?: boolean; time?: string; mode?: Session['mode'] } = {}): Session {
  const start = new Date(`${date}T${o.time ?? '10:00'}:00`);
  let s = S.startEmpty(o.mode ?? 'standard', `Einheit ${date}`, { now: start, date, planned: false, checkin: null, ids });
  for (const [id, sets] of Object.entries(exercises)) {
    const item = S.itemFromExercise(index.get(id)!, { block: 'main', sets: sets.length, reps: [5, 10], seconds: 30, restSec: 60, group: null }, ids);
    s = { ...s, items: [...s.items, item] };
    sets.forEach((v, i) => {
      s = S.completeSet(s, item.id, item.sets[i]!.id, { reps: v.reps ?? null, seconds: v.seconds ?? null, rpe: v.rpe ?? null }, start);
    });
  }
  s = S.finish(s, new Date(start.getTime() + minutes * 60_000));
  return sessionSchema.parse({ ...s, painReported: o.pain ?? false });
}

const data = (sessions: Session[], extra: Partial<RpgData> = {}): RpgData => ({ sessions, plan: null, events: [], tests: [], goals: [], tracks: [], confirmations: [], index, sessionsPerWeek: 2, now: NOW, ...extra });

describe('skill tree data', () => {
  it('references only existing exercises and nodes, without cycles', () => {
    const exIds = new Set(BUILTIN_EXERCISES.map((e) => e.id));
    expect(new Set(SKILL_NODES.map((s) => s.id)).size).toBe(SKILL_NODES.length);
    for (const s of SKILL_NODES) {
      expect(exIds.has(s.exerciseId), s.exerciseId).toBe(true);
      for (const r of s.requires) expect(nodeById.has(r), r).toBe(true);
    }
    const visit = (id: string, path: string[]): void => {
      expect(path.includes(id), `cycle ${[...path, id].join(' > ')}`).toBe(false);
      for (const r of nodeById.get(id)!.requires) visit(r, [...path, id]);
    };
    for (const s of SKILL_NODES) visit(s.id, []);
  });

  it('needs two sessions with the target, or a self-confirmation', () => {
    const one = facts(data([session('2026-12-01', 20, { 'push-up': [{ reps: 10 }] })]));
    expect(one.skills.get('push-10')).toMatchObject({ via: null, best: 10, hits: 1 });
    const two = facts(data([session('2026-12-01', 20, { 'push-up': [{ reps: 10 }] }), session('2026-12-03', 20, { 'push-up': [{ reps: 11 }] })]));
    expect(two.skills.get('push-10')).toMatchObject({ via: 'data', state: 'reached', reachedOn: '2026-12-03' });
    expect(two.skills.get('push-diamond')!.state).toBe('available');
    expect(two.skills.get('push-archer')!.state).toBe('locked');
    // Easier steps below are covered, but earn nothing.
    expect(two.skills.get('push-wall')).toMatchObject({ via: 'implied', state: 'reached' });
    expect(planXp(data(two.completed), two).some((e) => e.sourceKey === 'skill:push-wall')).toBe(false);
    const self = facts(data([], { confirmations: [{ id: 'pull-1', confirmedAt: '2026-12-02T10:00:00.000Z', note: '', schemaVersion: 1 }] }));
    expect(self.skills.get('pull-1')).toMatchObject({ via: 'self', state: 'reached' });
  });
});

describe('XP rules (youth safe)', () => {
  it('computes workout XP with caps; pain gives only the base', () => {
    expect(workoutXp(10, 45, false).amount).toBe(30 + 30 + 15);
    expect(workoutXp(100, 500, false).amount).toBe(30 + 60 + 30);
    expect(workoutXp(10, 45, true).amount).toBe(XP_RULES.workoutBase);
  });

  it('gives no XP for a third session per day or a 7th in 7 days', () => {
    const day = ['08:00', '12:00', '17:00'].map((t) => session('2026-12-10', 30, { plank: [{ seconds: 30 }] }, { time: t }));
    const xp = planXp(data(day), facts(data(day))).filter((e) => e.kind === 'workout');
    expect(xp.map((e) => e.amount > 0)).toEqual([true, true, false]);
    expect(xp[2]!.reason).toMatch(/Erholung/);
    const week = ['01', '02', '03', '04', '05', '06', '07'].map((d) => session(`2026-12-${d}`, 30, { plank: [{ seconds: 30 }] }));
    const wxp = planXp(data(week), facts(data(week))).filter((e) => e.kind === 'workout');
    expect(wxp.slice(0, 6).every((e) => e.amount > 0)).toBe(true);
    expect(wxp[6]!.amount).toBe(0);
  });

  it('books no record XP for sessions with reported pain', () => {
    const s = [session('2026-12-01', 30, { 'push-up': [{ reps: 8 }] }), session('2026-12-03', 30, { 'push-up': [{ reps: 12 }] }, { pain: true })];
    const xp = planXp(data(s), facts(data(s)));
    expect(xp.filter((e) => e.kind === 'record')).toHaveLength(0);
    expect(xp.find((e) => e.sourceKey === `workout:${s[1]!.id}`)!.amount).toBe(XP_RULES.workoutBase);
  });

  it('books achievements, missions and skills once with stable keys', () => {
    const s = [session('2026-12-01', 30, { 'push-up': [{ reps: 10 }] }), session('2026-12-03', 30, { 'push-up': [{ reps: 12, rpe: 7 }] })];
    const d = data(s);
    const xp = planXp(d, facts(d));
    expect(new Set(xp.map((e) => e.sourceKey)).size).toBe(xp.length);
    expect(xp.find((e) => e.sourceKey === 'achievement:first-workout')).toMatchObject({ amount: 50, date: '2026-12-01' });
    expect(xp.find((e) => e.sourceKey === 'skill:push-10')).toMatchObject({ amount: XP_RULES.skillData, date: '2026-12-03' });
    expect(xp.some((e) => e.sourceKey.startsWith('mission:week-routine:2026-11-30'))).toBe(true);
  });
});

describe('ledger reconciliation', () => {
  const t0 = new Date('2026-12-17T10:00:00Z');
  it('books, keeps, corrects, voids and restores – never twice', () => {
    const exp = [{ sourceKey: 'workout:a', kind: 'workout' as const, amount: 90, reason: 'x', date: '2026-12-01', basis: '1' }];
    const first = reconcile([], exp, t0);
    expect(first).toHaveLength(1);
    expect(first[0]!.status).toBe('booked');
    expect(reconcile(first, exp, t0)).toHaveLength(0); // idempotent
    const changed = reconcile(first, [{ ...exp[0]!, amount: 60, basis: '2' }], t0);
    expect(changed[0]).toMatchObject({ amount: 60, status: 'corrected', note: 'korrigiert (vorher 90 XP)' });
    const voided = reconcile(changed, [], t0);
    expect(voided[0]).toMatchObject({ amount: 0, status: 'voided' });
    expect(reconcile(voided, [], t0)).toHaveLength(0);
    expect(reconcile(voided, exp, t0)[0]).toMatchObject({ amount: 90, status: 'corrected', note: 'wiederhergestellt' });
  });

  it('derives level history and totals from the ledger', () => {
    const tx = (k: string, amount: number, date: string): XpTransaction => ({ sourceKey: k, kind: 'workout', amount, reason: 'x', date, basis: '', status: 'booked', note: '', createdAt: t0.toISOString(), updatedAt: t0.toISOString(), schemaVersion: 1 });
    const ledger = [tx('a', 200, '2026-12-01'), tx('b', 200, '2026-12-02'), tx('c', 0, '2026-12-03')];
    expect(totalXp(ledger)).toBe(400);
    expect(levelHistory(ledger)).toEqual([{ level: 2, date: '2026-12-02', rankChanged: null }]);
  });
});

describe('weeks and streaks', () => {
  it('treats pause weeks as neutral', () => {
    const s = [session('2026-11-02', 30, { plank: [{ seconds: 30 }] }), session('2026-11-04', 30, { plank: [{ seconds: 30 }] }), session('2026-11-16', 30, { plank: [{ seconds: 30 }] }), session('2026-11-18', 30, { plank: [{ seconds: 30 }] })];
    const pause: CalendarEvent[] = [{ id: 'p', type: 'pause', from: '2026-11-09', to: '2026-11-15', reason: 'sick', note: '', createdAt: NOW.toISOString() }];
    const f = facts(data(s, { events: pause }));
    expect(f.weeks.find((w) => w.monday === '2026-11-09')!.target).toBe(0);
    expect(longestStreak(f.weeks).length).toBe(2);
    // Without the pause the empty week breaks the streak.
    expect(longestStreak(facts(data(s)).weeks).length).toBe(1);
    expect(currentStreak(f.weeks)).toBe(0); // later weeks without training
  });
});

describe('missions', () => {
  const s = [session('2026-12-14', 30, { 'cat-cow': [{ reps: 10 }, { reps: 10 }, { reps: 10 }] }, { mode: 'mobility' })];
  it('are deterministic and never demand more than the plan', () => {
    const d = data(s, { sessionsPerWeek: 2 });
    const f = facts(d);
    const a = weekMissions(d, f, NOW).map((m) => m.id);
    expect(weekMissions(d, f, NOW).map((m) => m.id)).toEqual(a);
    expect(a[0]).toBe('week-routine');
    const routine = weekMissions(d, f, NOW)[0]!;
    expect(routine).toMatchObject({ target: 2, progress: 1, status: 'open' });
    expect(monthMissions(d, f, NOW).some((m) => m.id === 'season-winter')).toBe(true);
  });

  it('pauses in pause weeks and expires without penalty', () => {
    const pause: CalendarEvent[] = [{ id: 'p', type: 'pause', from: '2026-12-14', to: '2026-12-20', reason: 'vacation', note: '', createdAt: NOW.toISOString() }];
    const d = data(s, { events: pause });
    expect(weekMissions(d, facts(d), NOW)[0]!.status).toBe('paused');
    const old = data(s, { now: new Date('2027-01-20T12:00:00') });
    const past = allMissions(old, facts(old)).filter((m) => m.period.from === '2026-12-14');
    expect(past.some((m) => m.status === 'expired' || m.status === 'done')).toBe(true);
    expect(planXp(old, facts(old)).every((e) => e.amount >= 0)).toBe(true);
  });
});

describe('achievements and attributes', () => {
  it('derive unlock dates from data', () => {
    const s = [session('2026-12-01', 30, { 'push-up': [{ reps: 8 }] }), session('2026-12-02', 30, { 'push-up': [{ reps: 9 }] })];
    const d = data(s);
    const a = evaluateAchievements(d, facts(d));
    expect(a.find((x) => x.def.id === 'first-workout')).toMatchObject({ done: true, at: '2026-12-01' });
    expect(a.find((x) => x.def.id === 'first-record')).toMatchObject({ done: true, at: '2026-12-02' });
    expect(a.find((x) => x.def.id === 'sessions-10')).toMatchObject({ done: false, current: 2, target: 10 });
  });

  it('attributes are null without data and never use body data', () => {
    const empty = attributes(data([]), facts(data([])));
    expect(empty.every((x) => x.stage === null)).toBe(true);
    const d = data([session('2026-12-10', 30, { 'push-up': [{ reps: 10 }, { reps: 10 }] })]);
    const at = attributes(d, facts(d));
    expect(at.find((x) => x.id === 'strength')!.stage).toBe(1);
    expect(at.find((x) => x.id === 'mobility')!.stage).toBeNull();
  });
});

describe('inventory', () => {
  it('has unique ids and valid defaults', () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    expect(effectiveLook(DEFAULT_LOOK, 1, new Set())).toEqual(DEFAULT_LOOK);
  });
  it('replaces locked items instead of showing them', () => {
    const look = { ...DEFAULT_LOOK, top: 'tee-gold', aura: 'aura-cyan', headwear: 'unknown' };
    expect(effectiveLook(look, 1, new Set())).toMatchObject({ top: DEFAULT_LOOK.top, aura: DEFAULT_LOOK.aura, headwear: DEFAULT_LOOK.headwear });
    expect(effectiveLook(look, 40, new Set(['skill-10']))).toMatchObject({ top: 'tee-gold', aura: 'aura-cyan' });
    expect(availableTitles(10, new Map([['streak-12', 'Konsequent']])).map((t) => t.label)).toEqual(['Rookie', 'Athlete', 'Konsequent']);
  });
});
