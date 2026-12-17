/** Date helpers. All functions are pure and take `now` explicitly for testability. */

const DAY_MS = 86_400_000;

/** Local midnight of the Monday of the week containing `date` (ISO week, Monday first). */
export function startOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - offset);
  return d;
}

/** The seven local dates (Mon–Sun) of the week containing `date`. */
export function weekDays(date: Date): Date[] {
  const start = startOfWeek(date);
  return Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Local calendar date key, e.g. "2026-12-17" (not UTC – avoids off-by-one around midnight). */
export function dayKey(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

export function greeting(now: Date): string {
  const h = now.getHours();
  if (h < 5) return 'Gute Nacht';
  if (h < 11) return 'Guten Morgen';
  if (h < 18) return 'Guten Tag';
  return 'Guten Abend';
}

const WEEKDAY_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as const;
export function weekdayShort(date: Date): string {
  return WEEKDAY_SHORT[(date.getDay() + 6) % 7] ?? '';
}

export function formatLongDate(date: Date): string {
  return new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

/**
 * Estimates the current age from an age entered at `recordedAt`.
 * Precision is ±1 year because no birth date is stored (data minimisation).
 */
export function estimateCurrentAge(age: number | null, recordedAt: string | null, now: Date): number | null {
  if (age === null) return null;
  if (!recordedAt) return age;
  const elapsedYears = Math.floor((now.getTime() - new Date(recordedAt).getTime()) / (365.2425 * DAY_MS));
  return age + Math.max(0, elapsedYears);
}
