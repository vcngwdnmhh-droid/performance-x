import { dayKey } from '@/core/dates';
import type { XpKind, XpTransaction } from '@/validation/rpg';
import { levelForXp, rankForLevel } from './progression';
import { doneSets, minutesOf, reachedNodes, type RpgData, type RpgFacts } from './engine';
import { evaluateAchievements } from './achievements';
import { allMissions } from './missions';

/**
 * XP rules (ADR-025) and ledger reconciliation (ADR-024). `planXp` derives the
 * expected bookings from the data; `reconcile` turns them into ledger writes.
 */

export const XP_RULES = {
  workoutBase: 30,
  perSet: 3,
  maxSets: 20,
  perThreeMinutes: 1,
  maxMinutes: 90,
  maxPerDay: 2,
  maxPer7Days: 6,
  record: 20,
  maxRecordsPerSession: 3,
  skillData: 40,
  skillSelf: 25,
  goal: 50,
  test: 15,
} as const;

export interface ExpectedXp {
  sourceKey: string;
  kind: XpKind;
  amount: number;
  reason: string;
  date: string;
  basis: string;
}

export function workoutXp(sets: number, minutes: number, pain: boolean): { amount: number; reason: string } {
  if (pain) return { amount: XP_RULES.workoutBase, reason: 'Einheit dokumentiert – Schmerz gemeldet, daher nur Grund-XP (Gesundheit geht vor)' };
  const s = Math.min(sets, XP_RULES.maxSets);
  const m = Math.min(minutes, XP_RULES.maxMinutes);
  const amount = XP_RULES.workoutBase + s * XP_RULES.perSet + Math.floor(m / 3) * XP_RULES.perThreeMinutes;
  return { amount, reason: `Einheit: ${XP_RULES.workoutBase} Grund + ${s} Sätze + ${m} min` };
}

export function planXp(d: RpgData, f: RpgFacts): ExpectedXp[] {
  const out: ExpectedXp[] = [];
  const earningDays: string[] = []; // dates of sessions that earned workout XP (for the 7-day window)
  const perDay = new Map<string, number>();
  for (const s of f.completed) {
    const sets = doneSets(s);
    const minutes = minutesOf(s);
    const basis = `${sets}|${minutes}|${s.painReported ? 1 : 0}|${s.date}`;
    const dayCount = (perDay.get(s.date) ?? 0) + 1;
    perDay.set(s.date, dayCount);
    const from = dayKey(new Date(new Date(`${s.date}T12:00:00`).getTime() - 6 * 86_400_000));
    const in7 = earningDays.filter((x) => x >= from && x <= s.date).length;
    let entry: { amount: number; reason: string };
    if (dayCount > XP_RULES.maxPerDay) entry = { amount: 0, reason: 'Mehr als 2 Einheiten an einem Tag – Erholung zählt mehr, daher keine XP' };
    else if (in7 >= XP_RULES.maxPer7Days) entry = { amount: 0, reason: 'Mehr als 6 Einheiten in 7 Tagen – Erholung zählt mehr, daher keine XP' };
    else {
      entry = workoutXp(sets, minutes, s.painReported);
      earningDays.push(s.date);
    }
    out.push({ sourceKey: `workout:${s.id}`, kind: 'workout', ...entry, date: s.date, basis });
  }

  // Records: only from sessions without pain, max 3 per session.
  const painful = new Set(f.completed.filter((s) => s.painReported).map((s) => s.id));
  const perSession = new Map<string, number>();
  for (const e of f.book.history) {
    if (e.first || painful.has(e.sessionId)) continue;
    const n = (perSession.get(e.sessionId) ?? 0) + 1;
    perSession.set(e.sessionId, n);
    if (n > XP_RULES.maxRecordsPerSession) continue;
    out.push({ sourceKey: `record:${e.exerciseId}:${e.kind}:${e.sessionId}`, kind: 'record', amount: XP_RULES.record, reason: `Rekord verbessert: ${e.exerciseName}`, date: e.date, basis: `${e.value}` });
  }

  // The weekly routine is rewarded once, through the routine mission (no double booking).
  for (const m of allMissions(d, f)) if (m.status === 'done') out.push({ sourceKey: `mission:${m.key}`, kind: 'mission', amount: m.xp, reason: `Mission: ${m.title}`, date: m.doneOn ?? m.period.to, basis: `${m.target}` });

  for (const a of evaluateAchievements(d, f)) if (a.done) out.push({ sourceKey: `achievement:${a.def.id}`, kind: 'achievement', amount: a.def.xp, reason: `Erfolg: ${a.def.title}`, date: a.at ?? dayKey(d.now), basis: '1' });

  for (const n of reachedNodes(f))
    out.push({ sourceKey: `skill:${n.node.id}`, kind: 'skill', amount: n.via === 'data' ? XP_RULES.skillData : XP_RULES.skillSelf, reason: `Skill erreicht: ${n.exercise?.name ?? n.node.exerciseId}${n.via === 'self' ? ' (selbst bestätigt)' : ''}`, date: n.reachedOn ?? dayKey(d.now), basis: n.via ?? '' });

  for (const g of d.goals) if (g.status === 'done' && g.doneAt) out.push({ sourceKey: `goal:${g.id}`, kind: 'goal', amount: XP_RULES.goal, reason: `Ziel erledigt: ${g.title}`, date: dayKey(new Date(g.doneAt)), basis: 'done' });

  // Voluntary tests: at most one XP booking per test within 7 days.
  const lastByTest = new Map<string, string>();
  for (const t of [...d.tests].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt < b.createdAt ? -1 : 1))) {
    const last = lastByTest.get(t.testId);
    if (last && new Date(`${t.date}T12:00:00`).getTime() - new Date(`${last}T12:00:00`).getTime() < 7 * 86_400_000) continue;
    lastByTest.set(t.testId, t.date);
    out.push({ sourceKey: `test:${t.id}`, kind: 'test', amount: XP_RULES.test, reason: 'Freiwilliger Leistungstest', date: t.date, basis: '1' });
  }
  return out;
}

/** Ledger writes needed to match the expected bookings. Never deletes – vanished sources are voided (amount 0). */
export function reconcile(existing: readonly XpTransaction[], expected: readonly ExpectedXp[], now: Date): XpTransaction[] {
  const iso = now.toISOString();
  const byKey = new Map(existing.map((t) => [t.sourceKey, t]));
  const want = new Map(expected.map((e) => [e.sourceKey, e]));
  const writes: XpTransaction[] = [];
  for (const e of want.values()) {
    const cur = byKey.get(e.sourceKey);
    if (!cur) {
      writes.push({ sourceKey: e.sourceKey, kind: e.kind, amount: e.amount, reason: e.reason, date: e.date, basis: e.basis, status: 'booked', note: '', createdAt: iso, updatedAt: iso, schemaVersion: 1 });
    } else if (cur.status === 'voided' || cur.basis !== e.basis || cur.amount !== e.amount) {
      writes.push({ ...cur, amount: e.amount, reason: e.reason, date: e.date, basis: e.basis, status: 'corrected', note: cur.status === 'voided' ? 'wiederhergestellt' : `korrigiert (vorher ${cur.amount} XP)`, updatedAt: iso });
    }
  }
  for (const cur of existing) {
    if (!want.has(cur.sourceKey) && cur.status !== 'voided') writes.push({ ...cur, amount: 0, status: 'voided', note: `Quelle entfernt (vorher ${cur.amount} XP)`, updatedAt: iso });
  }
  return writes;
}

export const totalXp = (ledger: readonly XpTransaction[]) => ledger.reduce((n, t) => n + t.amount, 0);

export interface LevelEvent {
  level: number;
  date: string;
  rankChanged: string | null;
}

/** Level-ups over time, derived from the ledger. */
export function levelHistory(ledger: readonly XpTransaction[]): LevelEvent[] {
  const sorted = ledger.filter((t) => t.amount > 0).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.sourceKey < b.sourceKey ? -1 : 1));
  let xp = 0;
  let level = 1;
  const out: LevelEvent[] = [];
  for (const t of sorted) {
    xp += t.amount;
    const next = levelForXp(xp).level;
    while (level < next) {
      level++;
      const rank = rankForLevel(level);
      out.push({ level, date: t.date, rankChanged: rank.minLevel === level ? rank.name : null });
    }
  }
  return out;
}
