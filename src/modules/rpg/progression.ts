/**
 * RPG progression – configurable rank table and XP curve.
 * XP itself is only booked from documented activities (from V5, see ROADMAP).
 * This module is pure so it can be unit-tested and re-balanced later.
 */

export interface RankDefinition {
  id: string;
  name: string;
  minLevel: number;
}

export const DEFAULT_RANKS: readonly RankDefinition[] = [
  { id: 'rookie', name: 'Rookie', minLevel: 1 },
  { id: 'athlete', name: 'Athlete', minLevel: 10 },
  { id: 'warrior', name: 'Warrior', minLevel: 20 },
  { id: 'elite', name: 'Elite', minLevel: 35 },
  { id: 'master', name: 'Master', minLevel: 50 },
  { id: 'legend', name: 'Legend', minLevel: 75 },
  { id: 'ascendant', name: 'Ascendant', minLevel: 100 },
];

export interface XpCurve {
  /** XP needed to go from level 1 to level 2. */
  base: number;
  /** Growth exponent; 1 = linear, >1 = later levels need more XP. */
  exponent: number;
}

/**
 * Default curve: ~100 XP per regular workout, level 2 after ~3 workouts,
 * level 10 (Athlete) after roughly 3–4 months at three sessions per week.
 */
export const DEFAULT_XP_CURVE: XpCurve = { base: 300, exponent: 1.35 };

/** XP needed to advance from `level` to `level + 1`. */
export function xpForLevelUp(level: number, curve: XpCurve = DEFAULT_XP_CURVE): number {
  if (!Number.isInteger(level) || level < 1) throw new RangeError('level must be an integer >= 1');
  return Math.round(curve.base * Math.pow(level, curve.exponent - 1) * (1 + (level - 1) * 0.08));
}

export interface LevelState {
  level: number;
  xpIntoLevel: number;
  xpForNext: number;
  totalXp: number;
  /** 0..1 progress towards the next level. */
  progress: number;
}

export function levelForXp(totalXp: number, curve: XpCurve = DEFAULT_XP_CURVE): LevelState {
  const xp = Math.max(0, Math.floor(Number.isFinite(totalXp) ? totalXp : 0));
  let level = 1;
  let remaining = xp;
  // Hard cap protects against corrupt values causing long loops.
  while (level < 1000) {
    const need = xpForLevelUp(level, curve);
    if (remaining < need) break;
    remaining -= need;
    level += 1;
  }
  const xpForNext = xpForLevelUp(level, curve);
  return { level, xpIntoLevel: remaining, xpForNext, totalXp: xp, progress: remaining / xpForNext };
}

export function rankForLevel(level: number, ranks: readonly RankDefinition[] = DEFAULT_RANKS): RankDefinition {
  const sorted = [...ranks].sort((a, b) => a.minLevel - b.minLevel);
  let current = sorted[0];
  if (!current) throw new Error('rank table is empty');
  for (const r of sorted) if (level >= r.minLevel) current = r;
  return current;
}

export function nextRank(level: number, ranks: readonly RankDefinition[] = DEFAULT_RANKS): RankDefinition | null {
  return [...ranks].sort((a, b) => a.minLevel - b.minLevel).find((r) => r.minLevel > level) ?? null;
}
