import { dayKey } from '@/core/dates';
import type { CalendarEvent, Plan, Session } from '@/validation/training';

/** Monday = 0 … Sunday = 6. */
export const weekdayIndex = (d: Date) => (d.getDay() + 6) % 7;

/* ───────────── Calendar ───────────── */

export interface DayEntry {
  date: string;
  /** Templates due on this day (plan, moved here, extra). */
  due: { templateId: string; source: 'plan' | 'moved' | 'extra' }[];
  pause: { reason: 'sick' | 'vacation' | 'break'; eventId: string } | null;
  skipped: string[];
  movedAway: { templateId: string; to: string }[];
  sessions: Session[];
}

const inRange = (d: string, from: string, to: string) => d >= from && d <= to;

export function dayEntry(date: Date, plan: Plan | null, events: readonly CalendarEvent[], sessions: readonly Session[]): DayEntry {
  const key = dayKey(date);
  const pauseEv = events.find((e) => e.type === 'pause' && inRange(key, e.from, e.to));
  const entry: DayEntry = {
    date: key,
    due: [],
    pause: pauseEv && pauseEv.type === 'pause' ? { reason: pauseEv.reason, eventId: pauseEv.id } : null,
    skipped: [],
    movedAway: [],
    sessions: sessions.filter((s) => s.date === key && s.status === 'completed'),
  };
  // A plan never reaches into the past: days before its creation have nothing planned
  // (otherwise they would look like missed sessions).
  const planActive = plan !== null && key >= dayKey(new Date(plan.createdAt));
  const planned = planActive ? (plan.days[weekdayIndex(date)] ?? null) : null;
  if (planned && !entry.pause) {
    const skip = events.some((e) => e.type === 'skip' && e.date === key && e.templateId === planned);
    const moved = events.find((e) => e.type === 'move' && e.from === key && e.templateId === planned);
    if (skip) entry.skipped.push(planned);
    else if (moved && moved.type === 'move') entry.movedAway.push({ templateId: planned, to: moved.to });
    else entry.due.push({ templateId: planned, source: 'plan' });
  }
  for (const e of events) {
    if (e.type === 'move' && e.to === key) entry.due.push({ templateId: e.templateId, source: 'moved' });
    if (e.type === 'extra' && e.date === key) entry.due.push({ templateId: e.templateId, source: 'extra' });
  }
  return entry;
}

/** Which due templates of a day are still open (no completed planned session for them). */
export function openDue(entry: DayEntry): DayEntry['due'] {
  const doneTemplates = new Set(entry.sessions.filter((s) => s.planned).map((s) => s.templateId));
  return entry.due.filter((d) => !doneTemplates.has(d.templateId));
}

/** Week numbers: planned vs. completed. Pauses reduce the planned count – never punished. */
export function weekStats(days: DayEntry[]) {
  const planned = days.reduce((n, d) => n + d.due.length, 0);
  const completed = days.reduce((n, d) => n + d.sessions.length, 0);
  const pausedDays = days.filter((d) => d.pause).length;
  return { planned, completed, pausedDays };
}

export const PAUSE_LABEL = { sick: 'Krankheit', vacation: 'Urlaub', break: 'Trainingspause' } as const;

/**
 * Week streak: consecutive weeks (newest first) in which the planned routine
 * was reached. Weeks with nothing planned (rest, illness, vacation) are
 * neutral – they neither count nor break the streak. The current week only
 * counts once reached; an unfinished current week never breaks it.
 */
export function weekStreak(now: Date, plan: Plan | null, events: readonly CalendarEvent[], sessions: readonly Session[], fallbackTarget: number, maxWeeks = 104): number {
  let streak = 0;
  const monday = startOfWeekLocal(now);
  for (let w = 0; w < maxWeeks; w++) {
    const days = Array.from({ length: 7 }, (_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - w * 7 + i, 12));
    const entries = days.map((d) => dayEntry(d, plan, events, sessions));
    const completed = entries.reduce((n, e) => n + e.sessions.length, 0);
    const pausedDays = entries.filter((e) => e.pause).length;
    const target = plan ? entries.reduce((n, e) => n + e.due.length, 0) : pausedDays >= 4 ? 0 : fallbackTarget;
    const reached = target > 0 && completed >= target;
    if (w === 0) {
      if (reached) streak++;
      continue;
    }
    if (target === 0) continue;
    if (!reached) break;
    streak++;
  }
  return streak;
}

function startOfWeekLocal(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}
