import { describe, expect, it } from 'vitest';
import { dayKey, estimateCurrentAge, greeting, isSameDay, startOfWeek, weekDays, weekdayShort } from '@/core/dates';

describe('dates', () => {
  it('week starts on Monday, also when today is Sunday', () => {
    const sunday = new Date(2026, 11, 20, 23, 30);
    const start = startOfWeek(sunday);
    expect(dayKey(start)).toBe('2026-12-14');
    expect(weekdayShort(start)).toBe('Mo');
  });

  it('returns 7 consecutive days across a month/year boundary', () => {
    const days = weekDays(new Date(2026, 11, 31));
    expect(days.map(dayKey)).toEqual([
      '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03',
    ]);
  });

  it('dayKey uses the local calendar date (no UTC shift)', () => {
    expect(dayKey(new Date(2026, 0, 1, 0, 5))).toBe('2026-01-01');
    expect(dayKey(new Date(2026, 0, 1, 23, 55))).toBe('2026-01-01');
  });

  it('isSameDay ignores time of day', () => {
    expect(isSameDay(new Date(2026, 5, 1, 1), new Date(2026, 5, 1, 23))).toBe(true);
    expect(isSameDay(new Date(2026, 5, 1), new Date(2026, 5, 2))).toBe(false);
  });

  it('greets by time of day', () => {
    expect(greeting(new Date(2026, 0, 1, 7))).toBe('Guten Morgen');
    expect(greeting(new Date(2026, 0, 1, 13))).toBe('Guten Tag');
    expect(greeting(new Date(2026, 0, 1, 20))).toBe('Guten Abend');
    expect(greeting(new Date(2026, 0, 1, 2))).toBe('Gute Nacht');
  });

  it('estimates the current age from the recorded age', () => {
    const recorded = new Date(2026, 0, 10).toISOString();
    expect(estimateCurrentAge(17, recorded, new Date(2026, 11, 1))).toBe(17);
    expect(estimateCurrentAge(17, recorded, new Date(2027, 0, 11))).toBe(18);
    expect(estimateCurrentAge(null, recorded, new Date())).toBeNull();
    expect(estimateCurrentAge(17, null, new Date())).toBe(17);
  });
});
