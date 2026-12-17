import { dayKey } from '@/core/dates';
import type { IconName } from '@/ui/Icon';
import { ALL_BRANCHES, branchesStarted, isEnduranceSession, isMobilitySession, longestStreak, minutesOf, reachedNodes, type RpgData, type RpgFacts } from './engine';

/**
 * Achievements: fixed, visible conditions on real data (ADR-029). The unlock
 * date is derived from the data (the day the condition was first met), so it
 * is stable and reproducible. Ids are stable.
 */

export interface AchievementResult {
  done: boolean;
  /** Day the condition was first met (local key), null if not (yet) derivable. */
  at: string | null;
  current: number;
  target: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: IconName;
  xp: number;
  /** Title the user may display once unlocked. */
  unlocksTitle?: string;
  eval: (d: RpgData, f: RpgFacts) => AchievementResult;
}

/** Day on which a running count reached `target`. */
function countUntil<T>(items: readonly T[], target: number, dateOf: (t: T) => string, weight: (t: T) => number = () => 1): AchievementResult {
  let sum = 0;
  for (const it of items) {
    sum += weight(it);
    if (sum >= target) return { done: true, at: dateOf(it), current: Math.round(sum), target };
  }
  return { done: false, at: null, current: Math.round(sum), target };
}

const sessionsCount = (target: number) => (_d: RpgData, f: RpgFacts) => countUntil(f.completed, target, (s) => s.date);

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  { id: 'first-workout', title: 'Erster Schritt', description: 'Die erste Einheit abgeschlossen.', icon: 'training', xp: 50, eval: sessionsCount(1) },
  { id: 'sessions-10', title: 'Dranbleiben', description: '10 Einheiten abgeschlossen.', icon: 'training', xp: 75, eval: sessionsCount(10) },
  { id: 'sessions-50', title: 'Routine', description: '50 Einheiten abgeschlossen.', icon: 'training', xp: 150, unlocksTitle: 'Routinier', eval: sessionsCount(50) },
  { id: 'sessions-100', title: 'Hundert', description: '100 Einheiten abgeschlossen.', icon: 'trophy', xp: 250, unlocksTitle: 'Centurion', eval: sessionsCount(100) },
  { id: 'hours-10', title: '10 Stunden', description: '10 Stunden Training dokumentiert.', icon: 'timer', xp: 75, eval: (_d, f) => countUntil(f.completed, 600, (s) => s.date, minutesOf) },
  { id: 'hours-50', title: '50 Stunden', description: '50 Stunden Training dokumentiert.', icon: 'timer', xp: 200, unlocksTitle: 'Ausdauernd', eval: (_d, f) => countUntil(f.completed, 3000, (s) => s.date, minutesOf) },
  { id: 'first-record', title: 'Besser als gestern', description: 'Den ersten Rekord verbessert.', icon: 'trophy', xp: 50, eval: (_d, f) => countUntil(f.book.history.filter((e) => !e.first), 1, (e) => e.date) },
  { id: 'records-10', title: 'Rekordbrecher', description: '10 Rekorde verbessert.', icon: 'trophy', xp: 150, unlocksTitle: 'Rekordbrecher', eval: (_d, f) => countUntil(f.book.history.filter((e) => !e.first), 10, (e) => e.date) },
  {
    id: 'streak-4',
    title: 'Vier Wochen',
    description: '4 Wochen in Folge die Wochenroutine erreicht (Pausen unterbrechen nicht).',
    icon: 'flame',
    xp: 100,
    eval: (_d, f) => {
      const s = longestStreak(f.weeks);
      return { done: s.length >= 4, at: s.length >= 4 ? s.reachedOn : null, current: Math.min(s.length, 4), target: 4 };
    },
  },
  {
    id: 'streak-12',
    title: 'Ein Vierteljahr',
    description: '12 Wochen in Folge die Wochenroutine erreicht.',
    icon: 'flame',
    xp: 250,
    unlocksTitle: 'Konsequent',
    eval: (_d, f) => {
      const s = longestStreak(f.weeks);
      return { done: s.length >= 12, at: s.length >= 12 ? s.reachedOn : null, current: Math.min(s.length, 12), target: 12 };
    },
  },
  { id: 'mobility-10', title: 'Beweglich', description: '10 Mobility-Einheiten.', icon: 'heart', xp: 100, unlocksTitle: 'Geschmeidig', eval: (d, f) => countUntil(f.completed.filter((s) => isMobilitySession(s, d.index)), 10, (s) => s.date) },
  { id: 'endurance-10', title: 'Langer Atem', description: '10 Ausdauer- oder Outdoor-Einheiten.', icon: 'map', xp: 100, eval: (d, f) => countUntil(f.completed.filter((s) => isEnduranceSession(s, d.index)), 10, (s) => s.date) },
  { id: 'first-track', title: 'Unterwegs', description: 'Die erste GPS- oder GPX-Strecke gespeichert.', icon: 'map', xp: 30, eval: (_d, f) => countUntil([...f.trackKm].sort((a, b) => (a.date < b.date ? -1 : 1)), 1, (t) => t.date) },
  { id: 'km-50', title: '50 Kilometer', description: '50 km in Strecken gesammelt.', icon: 'map', xp: 150, unlocksTitle: 'Entdecker', eval: (_d, f) => countUntil([...f.trackKm].sort((a, b) => (a.date < b.date ? -1 : 1)), 50, (t) => t.date, (t) => t.km) },
  { id: 'first-goal', title: 'Ziel erreicht', description: 'Das erste Ziel als erledigt markiert.', icon: 'target', xp: 50, eval: (d) => countUntil(d.goals.filter((g) => g.status === 'done' && g.doneAt).map((g) => dayKey(new Date(g.doneAt!))).sort(), 1, (x) => x) },
  { id: 'first-test', title: 'Standortbestimmung', description: 'Einen freiwilligen Leistungstest eingetragen.', icon: 'flag', xp: 30, eval: (d) => countUntil([...d.tests].sort((a, b) => (a.date < b.date ? -1 : 1)), 1, (t) => t.date) },
  { id: 'skill-first', title: 'Erste Fähigkeit', description: 'Den ersten Skill-Knoten erreicht.', icon: 'sparkle', xp: 50, eval: (_d, f) => countUntil(reachedNodes(f).map((x) => x.reachedOn ?? '').sort(), 1, (x) => x) },
  { id: 'skill-10', title: 'Skill-Jäger', description: '10 Skill-Knoten erreicht.', icon: 'sparkle', xp: 200, unlocksTitle: 'Skill-Jäger', eval: (_d, f) => countUntil(reachedNodes(f).map((x) => x.reachedOn ?? '').sort(), 10, (x) => x) },
  {
    id: 'all-branches',
    title: 'Allrounder',
    description: 'In jedem der sechs Skill-Zweige mindestens einen Knoten erreicht.',
    icon: 'grid',
    xp: 200,
    unlocksTitle: 'Allrounder',
    eval: (_d, f) => {
      const started = branchesStarted(f);
      const done = ALL_BRANCHES.every((b) => started.has(b));
      const at = done ? (reachedNodes(f).map((x) => x.reachedOn ?? '').sort().at(-1) ?? null) : null;
      return { done, at, current: started.size, target: ALL_BRANCHES.length };
    },
  },
];

export interface AchievementState extends AchievementResult {
  def: AchievementDef;
}

export function evaluateAchievements(d: RpgData, f: RpgFacts): AchievementState[] {
  return ACHIEVEMENTS.map((def) => ({ def, ...def.eval(d, f) }));
}
