import { z } from 'zod';

export const THEMES = [
  { id: 'performance', label: 'Performance', swatch: '#070c18' },
  { id: 'midnight', label: 'Midnight', swatch: '#06102a' },
  { id: 'oled', label: 'OLED Schwarz', swatch: '#000000' },
] as const;

export const ACCENTS = [
  { id: 'electric', label: 'Electric Blue', swatch: '#2f7bff' },
  { id: 'cyan', label: 'Cyan', swatch: '#06b6d4' },
  { id: 'ice', label: 'Ice', swatch: '#9fc3ff' },
  { id: 'violet', label: 'Violett', swatch: '#7c5cff' },
  { id: 'emerald', label: 'Smaragd', swatch: '#10b981' },
] as const;

export const MOTION_MODES = [
  { id: 'system', label: 'System' },
  { id: 'on', label: 'An' },
  { id: 'off', label: 'Aus' },
] as const;

export const GRAPHICS_LEVELS = [
  { id: 'auto', label: 'Automatisch' },
  { id: 'performance', label: 'Performance' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'ultra', label: 'Ultra' },
] as const;

export const CARD_STYLES = [
  { id: 'glass', label: 'Glas' },
  { id: 'solid', label: 'Kompakt' },
] as const;

const enumOf = <T extends readonly { id: string }[]>(list: T) =>
  z.enum(list.map((e) => e.id) as [T[number]['id'], ...T[number]['id'][]]);

export const dashboardItemSchema = z.object({
  id: z.string().min(1).max(40),
  visible: z.boolean(),
});

export const SETTINGS_ID = 'app';

export const settingsSchema = z.object({
  id: z.literal(SETTINGS_ID),
  theme: enumOf(THEMES),
  accent: enumOf(ACCENTS),
  motion: enumOf(MOTION_MODES),
  graphics: enumOf(GRAPHICS_LEVELS),
  cardStyle: enumOf(CARD_STYLES),
  coachName: z.string().trim().min(1).max(30),
  dashboard: z.array(dashboardItemSchema).max(50),
  updatedAt: z.iso.datetime(),
  schemaVersion: z.literal(1),
});

export type Settings = z.infer<typeof settingsSchema>;
export type SettingsPatch = Partial<Omit<Settings, 'id' | 'schemaVersion' | 'updatedAt'>>;
export type DashboardItem = z.infer<typeof dashboardItemSchema>;

export function defaultSettings(now = new Date()): Settings {
  return {
    id: SETTINGS_ID,
    theme: 'performance',
    accent: 'electric',
    motion: 'system',
    graphics: 'auto',
    cardStyle: 'glass',
    coachName: 'NEXUS AI',
    dashboard: [],
    updatedAt: now.toISOString(),
    schemaVersion: 1,
  };
}

/**
 * Merges stored data over the defaults field by field. Invalid or unknown
 * fields fall back to defaults instead of breaking the app – e.g. after a
 * downgrade or a corrupted record.
 */
export function coerceSettings(raw: unknown): Settings {
  const base = defaultSettings();
  if (!raw || typeof raw !== 'object') return base;
  const result: Record<string, unknown> = { ...base };
  const shape = settingsSchema.shape;
  for (const key of Object.keys(shape) as (keyof typeof shape)[]) {
    const value = (raw as Record<string, unknown>)[key];
    if (value === undefined) continue;
    const parsed = shape[key].safeParse(value);
    if (parsed.success) result[key] = parsed.data;
  }
  return settingsSchema.parse(result);
}
