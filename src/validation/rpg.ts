import { z } from 'zod';

/** V5 – RPG system. Every persisted structure has a schemaVersion. */

export const XP_KINDS = ['workout', 'record', 'week', 'mission', 'achievement', 'skill', 'goal', 'test'] as const;
export type XpKind = (typeof XP_KINDS)[number];

/** One ledger entry per source (ADR-024). Voided sources keep their entry with amount 0. */
export const xpTransactionSchema = z.object({
  /** Unique source key, e.g. `workout:<sessionId>` – also the primary key. */
  sourceKey: z.string().min(3).max(200),
  kind: z.enum(XP_KINDS),
  amount: z.number().int().min(0).max(1000),
  reason: z.string().trim().min(1).max(200),
  /** Day the XP belongs to (local YYYY-MM-DD), used for level history. */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** Fingerprint of the source data – changes trigger a correction. */
  basis: z.string().max(200),
  status: z.enum(['booked', 'corrected', 'voided']),
  note: z.string().max(200),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  schemaVersion: z.literal(1),
});
export type XpTransaction = z.infer<typeof xpTransactionSchema>;

export const skillConfirmationSchema = z.object({
  /** Skill node id. */
  id: z.string().min(1).max(80),
  confirmedAt: z.iso.datetime(),
  note: z.string().max(200),
  schemaVersion: z.literal(1),
});
export type SkillConfirmation = z.infer<typeof skillConfirmationSchema>;

/* ───────────── Character ───────────── */

export const SKIN_TONES = ['#f6d7c3', '#e9b896', '#c98e68', '#a36b47', '#6f4630', '#4a2d1f'] as const;
export const HAIR_STYLES = [
  { id: 'short', label: 'Kurz' },
  { id: 'buzz', label: 'Sehr kurz' },
  { id: 'spiky', label: 'Stachelig' },
  { id: 'long', label: 'Lang (Zopf)' },
] as const;
export const HAIR_COLORS = ['#1b1b1f', '#4a3326', '#8a5a36', '#c9a063', '#d9d3c7', '#2f7bff'] as const;

export type HairStyle = (typeof HAIR_STYLES)[number]['id'];

export const characterSchema = z.object({
  skin: z.string().regex(/^#[0-9a-f]{6}$/i),
  hairStyle: z.enum(['short', 'buzz', 'spiky', 'long']),
  hairColor: z.string().regex(/^#[0-9a-f]{6}$/i),
  /** Inventory item ids (cosmetic only, ADR-029). Validity is checked against unlocks at render time. */
  top: z.string().min(1).max(40),
  bottom: z.string().min(1).max(40),
  shoes: z.string().min(1).max(40),
  headwear: z.string().min(1).max(40),
  aura: z.string().min(1).max(40),
});
export type CharacterLook = z.infer<typeof characterSchema>;

export const rpgProfileSchema = z.object({
  id: z.literal('primary'),
  character: characterSchema,
  titleId: z.string().max(60).nullable(),
  /** Highest level the user has already seen celebrated (for the level-up animation). */
  seenLevel: z.number().int().min(1).max(1000),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  schemaVersion: z.literal(1),
});
export type RpgProfile = z.infer<typeof rpgProfileSchema>;
