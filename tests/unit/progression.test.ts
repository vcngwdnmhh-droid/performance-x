import { describe, expect, it } from 'vitest';
import { DEFAULT_RANKS, levelForXp, nextRank, rankForLevel, xpForLevelUp } from '@/modules/rpg/progression';

describe('RPG progression', () => {
  it('starts at level 1 with 0 XP', () => {
    const s = levelForXp(0);
    expect(s).toMatchObject({ level: 1, xpIntoLevel: 0, totalXp: 0, progress: 0 });
  });

  it('treats negative, NaN and fractional XP safely', () => {
    expect(levelForXp(-50).level).toBe(1);
    expect(levelForXp(Number.NaN).totalXp).toBe(0);
    expect(levelForXp(299.9).totalXp).toBe(299);
  });

  it('levels up exactly at the threshold', () => {
    const need = xpForLevelUp(1);
    expect(levelForXp(need - 1).level).toBe(1);
    expect(levelForXp(need).level).toBe(2);
    expect(levelForXp(need).xpIntoLevel).toBe(0);
  });

  it('XP per level never decreases (monotonic curve)', () => {
    for (let l = 1; l < 150; l++) expect(xpForLevelUp(l + 1)).toBeGreaterThanOrEqual(xpForLevelUp(l));
  });

  it('rejects invalid levels', () => {
    expect(() => xpForLevelUp(0)).toThrow(RangeError);
    expect(() => xpForLevelUp(1.5)).toThrow(RangeError);
  });

  it('maps levels to the configured rank table', () => {
    const cases: [number, string][] = [
      [1, 'Rookie'], [9, 'Rookie'], [10, 'Athlete'], [19, 'Athlete'], [20, 'Warrior'], [34, 'Warrior'],
      [35, 'Elite'], [49, 'Elite'], [50, 'Master'], [74, 'Master'], [75, 'Legend'], [99, 'Legend'], [100, 'Ascendant'], [250, 'Ascendant'],
    ];
    for (const [level, name] of cases) expect(rankForLevel(level).name).toBe(name);
  });

  it('reports the next rank', () => {
    expect(nextRank(1)?.name).toBe('Athlete');
    expect(nextRank(100)).toBeNull();
  });

  it('accepts a custom rank table regardless of order', () => {
    const custom = [...DEFAULT_RANKS].reverse();
    expect(rankForLevel(36, custom).name).toBe('Elite');
  });
});
