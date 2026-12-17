import { dayKey } from '@/core/dates';
import type { Session, TestResult } from '@/validation/training';
import type { Goal, ManualRecord } from '@/validation/performance';
import { bestValue, type RecordBook } from './records';

/**
 * Goal progress (ADR-023): computed only from real data. No body-weight or
 * body-shape goals exist. Deadlines are optional and never produce a
 * "failed" state.
 */

export interface GoalContext {
  book: RecordBook;
  manual: readonly ManualRecord[];
  sessions: readonly Session[];
  tests: readonly TestResult[];
  now: Date;
}

export interface GoalProgress {
  /** Current value, or null when there is no data yet. */
  current: number | null;
  unit: string;
  /** 0–100, null without data or target. */
  percent: number | null;
  reached: boolean;
  /** Milestone ids reached either automatically (value) or by hand (reachedAt). */
  milestonesReached: string[];
  source: string | null;
}

/** Average sessions per week over the last four full weeks plus the current one (28 days). */
export function recentFrequency(sessions: readonly Session[], now: Date): number {
  const from = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 27, 12));
  const to = dayKey(now);
  const n = sessions.filter((s) => s.status === 'completed' && s.date >= from && s.date <= to).length;
  return Math.round((n / 4) * 10) / 10;
}

export function goalProgress(goal: Goal, ctx: GoalContext): GoalProgress {
  let current: number | null = null;
  let unit = '';
  let source: string | null = null;
  switch (goal.kind) {
    case 'exercise-reps':
    case 'exercise-hold': {
      const kind = goal.kind === 'exercise-reps' ? 'reps' : 'hold';
      unit = kind === 'reps' ? 'Wdh.' : 's';
      const best = goal.exerciseId ? bestValue(ctx.book, ctx.manual, goal.exerciseId, kind) : null;
      if (best) {
        current = best.value;
        source = best.source === 'manual' ? `manueller Rekord vom ${fmt(best.date)}` : `bester Satz am ${fmt(best.date)}`;
      }
      break;
    }
    case 'frequency': {
      unit = 'pro Woche';
      // Without any completed session the app cannot say anything about frequency.
      if (ctx.sessions.some((s) => s.status === 'completed')) {
        current = recentFrequency(ctx.sessions, ctx.now);
        source = 'Durchschnitt der letzten 28 Tage';
      }
      break;
    }
    case 'test': {
      const res = ctx.tests.filter((t) => t.testId === goal.testId).sort((a, b) => b.value - a.value)[0];
      if (res) {
        current = res.value;
        source = `bestes Testergebnis am ${fmt(res.date)}`;
      }
      break;
    }
    case 'custom':
      break;
  }
  const reached = goal.status === 'done' || (goal.target !== null && current !== null && current >= goal.target);
  const percent = goal.kind === 'custom' ? (goal.status === 'done' ? 100 : null) : goal.target && current !== null ? Math.min(100, Math.round((current / goal.target) * 100)) : null;
  const milestonesReached = goal.milestones.filter((m) => m.reachedAt !== null || (m.value !== null && current !== null && current >= m.value)).map((m) => m.id);
  return { current, unit, percent, reached, milestonesReached, source };
}

const fmt = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString('de-DE');

/** Days left until the optional deadline (negative = passed). Purely informative. */
export function daysLeft(goal: Goal, now: Date): number | null {
  if (!goal.deadline) return null;
  const end = new Date(`${goal.deadline}T12:00:00`).getTime();
  const today = new Date(`${dayKey(now)}T12:00:00`).getTime();
  return Math.round((end - today) / 86_400_000);
}
