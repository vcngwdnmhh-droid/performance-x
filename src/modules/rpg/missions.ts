import { dayKey } from '@/core/dates';
import type { Session } from '@/validation/training';
import { categorySets, isEnduranceSession, isMobilitySession, mondayOf, reachedNodes, type RpgData, type RpgFacts } from './engine';

/**
 * Weekly and monthly missions plus a seasonal event. Selection is
 * deterministic per period (same missions on every device/reload). Missions
 * never ask for more than the user's own plan, never for daily training, and
 * never for maximal tests. Missed missions simply expire – no penalty;
 * pause weeks/months are marked "pausiert".
 */

export type MissionScope = 'week' | 'month' | 'season';

export interface MissionPeriod {
  scope: MissionScope;
  key: string;
  from: string;
  to: string;
}

interface MissionDef {
  id: string;
  scope: MissionScope;
  title: (target: number) => string;
  description: string;
  xp: number;
  /** null → mission does not apply in this period (e.g. pause week). */
  target: (d: RpgData, f: RpgFacts, p: MissionPeriod) => number | null;
  progress: (d: RpgData, f: RpgFacts, p: MissionPeriod, inP: Session[]) => number;
  /** Seasonal events are limited to these months (0–11). */
  months?: number[];
}

const sessionsIn = (f: RpgFacts, p: MissionPeriod) => f.completed.filter((s) => s.date >= p.from && s.date <= p.to);

const WEEKLY: MissionDef[] = [
  {
    id: 'week-routine',
    scope: 'week',
    title: (t) => `Wochenroutine: ${t} ${t === 1 ? 'Einheit' : 'Einheiten'}`,
    description: 'So viele Einheiten, wie dein Plan (oder dein Profil) für diese Woche vorsieht – nicht mehr.',
    xp: 40,
    target: (_d, f, p) => {
      const w = f.weeks.find((x) => x.monday === p.from);
      return w && w.target > 0 ? w.target : null;
    },
    progress: (_d, _f, _p, s) => s.length,
  },
  { id: 'week-mobility', scope: 'week', title: () => 'Eine Mobility-Einheit', description: 'Eine Einheit im Modus Mobility oder mit mindestens drei Mobility-Sätzen.', xp: 30, target: () => 1, progress: (d, _f, _p, s) => s.filter((x) => isMobilitySession(x, d.index)).length },
  { id: 'week-rpe', scope: 'week', title: () => 'Anstrengung einschätzen', description: 'In einer Einheit bei mindestens drei Sätzen die RPE eintragen – das schult dein Körpergefühl.', xp: 20, target: () => 1, progress: (_d, _f, _p, s) => s.filter((x) => x.items.flatMap((i) => i.sets).filter((y) => y.done && y.rpe !== null).length >= 3).length },
  { id: 'week-warmup', scope: 'week', title: (t) => `Aufwärmen in ${t} Einheiten`, description: 'Alle Aufwärm-Übungen erledigt (nicht übersprungen).', xp: 25, target: (d, f, p) => Math.min(2, f.weeks.find((x) => x.monday === p.from)?.target ?? d.sessionsPerWeek) || null, progress: (_d, _f, _p, s) => s.filter((x) => x.items.some((i) => i.block === 'warmup') && x.items.filter((i) => i.block === 'warmup').every((i) => i.status === 'done')).length },
  {
    id: 'week-new',
    scope: 'week',
    title: () => 'Etwas Neues',
    description: 'Eine Übung trainieren, die du in den acht Wochen davor nicht gemacht hast.',
    xp: 25,
    target: () => 1,
    progress: (_d, f, p, s) => {
      const from = dayKey(new Date(new Date(`${p.from}T12:00:00`).getTime() - 56 * 86_400_000));
      const before = new Set(f.completed.filter((x) => x.date >= from && x.date < p.from).flatMap((x) => x.items.filter((i) => i.sets.some((y) => y.done)).map((i) => i.exerciseId)));
      return s.some((x) => x.items.some((i) => i.sets.some((y) => y.done) && !before.has(i.exerciseId))) ? 1 : 0;
    },
  },
  { id: 'week-notes', scope: 'week', title: () => 'Technik-Notiz', description: 'Zu einer Einheit eine Notiz schreiben: Was lief gut, was willst du verbessern?', xp: 15, target: () => 1, progress: (_d, _f, _p, s) => s.filter((x) => x.notes.trim().length >= 10).length },
  { id: 'week-core', scope: 'week', title: (t) => `${t} Rumpf-Sätze`, description: 'Sätze aus den Kategorien Rumpf und Bauch.', xp: 25, target: () => 6, progress: (d, _f, _p, s) => s.reduce((n, x) => n + categorySets(x, d.index, ['core', 'abs']), 0) },
];

const MONTHLY: MissionDef[] = [
  {
    id: 'month-consistency',
    scope: 'month',
    title: (t) => `${t} Wochen mit erreichter Routine`,
    description: 'Wochen mit Pause zählen nicht gegen dich.',
    xp: 80,
    target: (_d, f, p) => {
      const weeks = f.weeks.filter((w) => w.monday >= p.from && w.monday <= p.to && w.target > 0).length;
      return weeks ? Math.min(3, weeks) : null;
    },
    progress: (_d, f, p) => f.weeks.filter((w) => w.monday >= p.from && w.monday <= p.to && w.reached).length,
  },
  { id: 'month-endurance', scope: 'month', title: (t) => `${t} Ausdauer-Einheiten`, description: 'Laufen, Rad, Wandern, Seilspringen oder andere Ausdauer-Übungen.', xp: 60, target: () => 2, progress: (d, _f, _p, s) => s.filter((x) => isEnduranceSession(x, d.index)).length },
  { id: 'month-mobility', scope: 'month', title: (t) => `${t} Mobility-Einheiten`, description: 'Beweglichkeit schützt Gelenke und hilft bei Skills.', xp: 60, target: () => 3, progress: (d, _f, _p, s) => s.filter((x) => isMobilitySession(x, d.index)).length },
  { id: 'month-skill', scope: 'month', title: () => 'Einen Skill-Knoten erreichen', description: 'Zielwert in zwei Einheiten geschafft oder selbst bestätigt.', xp: 70, target: () => 1, progress: (_d, f, p) => reachedNodes(f).filter((x) => x.reachedOn && x.reachedOn >= p.from && x.reachedOn <= p.to).length },
];

const SEASONAL: MissionDef[] = [
  { id: 'season-winter', scope: 'season', months: [11, 0, 1], title: (t) => `Winter-Event: ${t} Mobility-Einheiten`, description: 'Kalte Monate, bewegliche Gelenke.', xp: 100, target: () => 4, progress: (d, _f, _p, s) => s.filter((x) => isMobilitySession(x, d.index)).length },
  { id: 'season-spring', scope: 'season', months: [2, 3, 4], title: (t) => `Frühlings-Event: ${t} Outdoor-Einheiten`, description: 'Raus an die frische Luft – in deinem Tempo.', xp: 100, target: () => 3, progress: (d, _f, _p, s) => s.filter((x) => isEnduranceSession(x, d.index)).length },
  { id: 'season-summer', scope: 'season', months: [5, 6, 7], title: () => 'Sommer-Event: einen Skill-Knoten', description: 'Ein neuer Skill für den Sommer.', xp: 100, target: () => 1, progress: (_d, f, p) => reachedNodes(f).filter((x) => x.reachedOn && x.reachedOn >= p.from && x.reachedOn <= p.to).length },
  { id: 'season-autumn', scope: 'season', months: [8, 9, 10], title: (t) => `Herbst-Event: ${t} Rumpf-Sätze`, description: 'Ein starker Rumpf für den Winter.', xp: 100, target: () => 30, progress: (d, _f, _p, s) => s.reduce((n, x) => n + categorySets(x, d.index, ['core', 'abs']), 0) },
];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function weekPeriod(date: Date): MissionPeriod {
  const m = mondayOf(date);
  const sun = new Date(m.getFullYear(), m.getMonth(), m.getDate() + 6, 12);
  return { scope: 'week', key: dayKey(m), from: dayKey(m), to: dayKey(sun) };
}

export function monthPeriod(date: Date): MissionPeriod {
  const from = new Date(date.getFullYear(), date.getMonth(), 1, 12);
  const to = new Date(date.getFullYear(), date.getMonth() + 1, 0, 12);
  return { scope: 'month', key: dayKey(from).slice(0, 7), from: dayKey(from), to: dayKey(to) };
}

export interface MissionState {
  id: string;
  /** Stable ledger key part: `<missionId>:<periodKey>`. */
  key: string;
  scope: MissionScope;
  title: string;
  description: string;
  xp: number;
  target: number | null;
  progress: number;
  status: 'done' | 'open' | 'expired' | 'paused';
  period: MissionPeriod;
  /** Day the mission was completed (last day of its period at the latest). */
  doneOn: string | null;
}

function evaluate(def: MissionDef, d: RpgData, f: RpgFacts, p: MissionPeriod, today: string): MissionState {
  const target = def.target(d, f, p);
  const inP = sessionsIn(f, p);
  const progress = target === null ? 0 : def.progress(d, f, p, inP);
  const done = target !== null && progress >= target;
  const over = today > p.to;
  // Completion day: the day of the session that completed it (approximation: last session day in period, else period end).
  const lastDay = inP.at(-1)?.date ?? p.to;
  return {
    id: def.id,
    key: `${def.id}:${p.key}`,
    scope: def.scope,
    title: def.title(target ?? 0),
    description: def.description,
    xp: def.xp,
    target,
    progress: target === null ? 0 : Math.min(progress, target),
    status: target === null ? 'paused' : done ? 'done' : over ? 'expired' : 'open',
    period: p,
    doneOn: done ? (lastDay > p.to ? p.to : lastDay) : null,
  };
}

/** Missions of the week containing `date`: the routine mission (if it applies) plus two rotating ones. */
export function weekMissions(d: RpgData, f: RpgFacts, date: Date): MissionState[] {
  const p = weekPeriod(date);
  const today = dayKey(d.now);
  const [routine, ...rest] = WEEKLY;
  const pool = rest.slice();
  const picks: MissionDef[] = [];
  let h = hash(`w:${p.key}`);
  while (picks.length < 2 && pool.length) {
    picks.push(pool.splice(h % pool.length, 1)[0]!);
    h = hash(String(h));
  }
  return [routine!, ...picks].map((m) => evaluate(m, d, f, p, today));
}

export function monthMissions(d: RpgData, f: RpgFacts, date: Date): MissionState[] {
  const p = monthPeriod(date);
  const today = dayKey(d.now);
  const [consistency, ...rest] = MONTHLY;
  const pick = rest[hash(`m:${p.key}`) % rest.length]!;
  const season = SEASONAL.find((s) => s.months?.includes(date.getMonth()));
  return [consistency!, pick, ...(season ? [{ ...season }] : [])].map((m) => evaluate(m, d, f, m.scope === 'season' ? { ...p, scope: 'season' } : p, today));
}

/** All missions from the first activity until now (for XP booking). */
export function allMissions(d: RpgData, f: RpgFacts): MissionState[] {
  const first = f.completed[0]?.date;
  if (!first) return [];
  const out: MissionState[] = [];
  for (let w = mondayOf(new Date(`${first}T12:00:00`)); dayKey(w) <= dayKey(d.now); w = new Date(w.getFullYear(), w.getMonth(), w.getDate() + 7, 12)) out.push(...weekMissions(d, f, w));
  const start = new Date(`${first}T12:00:00`);
  for (let m = new Date(start.getFullYear(), start.getMonth(), 1, 12); dayKey(m) <= dayKey(d.now); m = new Date(m.getFullYear(), m.getMonth() + 1, 1, 12)) out.push(...monthMissions(d, f, m));
  return out;
}
