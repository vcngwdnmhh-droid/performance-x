import { dayKey } from '@/core/dates';
import type { CalendarEvent, Exercise, Plan, Session, TestResult } from '@/validation/training';
import type { Goal, Track } from '@/validation/performance';
import type { SkillConfirmation } from '@/validation/rpg';
import { dayEntry } from '@/modules/training/calendar';
import { summarize } from '@/modules/training/session';
import { computeRecords, type RecordBook } from '@/modules/performance/records';
import { gapFor, trackStats } from '@/modules/performance/gps';
import { BRANCHES, skillStatus, type NodeStatus } from './skillTree';

/**
 * Shared input of the RPG rules. Everything is derived from real data; pure
 * functions with explicit `now` so they are testable.
 */
export interface RpgData {
  sessions: readonly Session[];
  plan: Plan | null;
  events: readonly CalendarEvent[];
  tests: readonly TestResult[];
  goals: readonly Goal[];
  tracks: readonly Track[];
  confirmations: readonly SkillConfirmation[];
  index: Map<string, Exercise>;
  sessionsPerWeek: number;
  now: Date;
}

export interface RpgFacts {
  completed: Session[];
  book: RecordBook;
  skills: Map<string, NodeStatus>;
  weeks: WeekResult[];
  trackKm: { date: string; km: number }[];
}

export function facts(d: RpgData): RpgFacts {
  const completed = d.sessions.filter((s) => s.status === 'completed').sort((a, b) => (a.startedAt < b.startedAt ? -1 : 1));
  return {
    completed,
    book: computeRecords(completed),
    skills: skillStatus(completed, d.confirmations, d.index),
    weeks: weekResults(d, completed),
    trackKm: d.tracks.filter((t) => !t.recording).map((t) => ({ date: dayKey(new Date(t.startedAt)), km: trackStats(t.points, gapFor(t.source)).distanceKm })),
  };
}

/* ───────────── Weekly routine ───────────── */

export interface WeekResult {
  /** Monday (local day key). */
  monday: string;
  /** Planned sessions; 0 = neutral week (rest, illness, vacation, no plan target). */
  target: number;
  done: number;
  reached: boolean;
  /** The week is not over yet. */
  running: boolean;
}

const noon = (k: string) => new Date(`${k}T12:00:00`);
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
export const mondayOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

/**
 * All weeks from the first completed session (or plan start) to the current
 * week. Pause-dominated weeks and weeks without a target are neutral.
 */
export function weekResults(d: RpgData, completed: readonly Session[]): WeekResult[] {
  const first = completed[0]?.date ?? (d.plan ? dayKey(new Date(d.plan.createdAt)) : null);
  if (!first) return [];
  const out: WeekResult[] = [];
  const thisMonday = dayKey(mondayOf(d.now));
  for (let m = mondayOf(noon(first)); dayKey(m) <= thisMonday; m = addDays(m, 7)) {
    const days = Array.from({ length: 7 }, (_, i) => dayEntry(addDays(m, i), d.plan, d.events, completed));
    const done = days.reduce((n, e) => n + e.sessions.length, 0);
    const paused = days.filter((e) => e.pause).length;
    const planned = days.reduce((n, e) => n + e.due.length, 0);
    const planStart = d.plan ? dayKey(new Date(d.plan.createdAt)) : null;
    // Without an active plan for that week, the profile's weekly target applies (never on pause weeks).
    const target = paused >= 4 ? 0 : planStart && dayKey(m) >= dayKey(mondayOf(noon(planStart))) ? planned : Math.min(d.sessionsPerWeek, 7);
    out.push({ monday: dayKey(m), target, done, reached: target > 0 && done >= target, running: dayKey(m) === thisMonday });
  }
  return out;
}

/** Longest run of reached weeks; neutral weeks neither count nor break; a running week never breaks. */
export function longestStreak(weeks: readonly WeekResult[]): { length: number; reachedOn: string | null } {
  let run = 0;
  let best = 0;
  let at: string | null = null;
  for (const w of weeks) {
    if (w.target === 0) continue;
    if (w.reached) {
      run++;
      if (run > best) {
        best = run;
        at = w.monday;
      }
    } else if (!w.running) run = 0;
  }
  return { length: best, reachedOn: at };
}

export function currentStreak(weeks: readonly WeekResult[]): number {
  let n = 0;
  for (const w of [...weeks].reverse()) {
    if (w.target === 0) continue;
    if (w.reached) n++;
    else if (w.running) continue;
    else break;
  }
  return n;
}

/* ───────────── Helpers on sessions ───────────── */

export const minutesOf = (s: Session) => summarize(s, new Date(s.endedAt ?? s.startedAt).getTime()).durationMin ?? 0;
export const doneSets = (s: Session) => s.items.reduce((n, i) => n + i.sets.filter((x) => x.done).length, 0);

export function categorySets(s: Session, index: Map<string, Exercise>, cats: readonly Exercise['category'][]): number {
  return s.items.reduce((n, i) => (cats.includes(index.get(i.exerciseId)?.category ?? ('' as Exercise['category'])) ? n + i.sets.filter((x) => x.done).length : n), 0);
}

export const isMobilitySession = (s: Session, index: Map<string, Exercise>) => s.mode === 'mobility' || categorySets(s, index, ['mobility']) >= 3;
export const isEnduranceSession = (s: Session, index: Map<string, Exercise>) => s.mode === 'outdoor' || s.items.some((i) => index.get(i.exerciseId)?.category === 'endurance' && i.sets.some((x) => x.done));

/** Nodes actually demonstrated (data) or confirmed (self) – implied ones do not count for XP or achievements. */
export const reachedNodes = (f: RpgFacts) => [...f.skills.values()].filter((x) => x.via === 'data' || x.via === 'self');
export const branchesStarted = (f: RpgFacts) => new Set(reachedNodes(f).map((x) => x.node.branch));
export const ALL_BRANCHES = BRANCHES.map((b) => b.id);
