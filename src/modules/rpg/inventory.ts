import type { CharacterLook } from '@/validation/rpg';
import { DEFAULT_RANKS } from './progression';

/**
 * Cosmetic inventory (ADR-029): every item has one fixed, visible unlock
 * condition – level, achievement or default. No randomness, no purchases.
 * Item ids are stable.
 */

export type Slot = 'top' | 'bottom' | 'shoes' | 'headwear' | 'aura';
export const SLOTS: readonly { id: Slot; label: string }[] = [
  { id: 'top', label: 'Oberteil' },
  { id: 'bottom', label: 'Hose' },
  { id: 'shoes', label: 'Schuhe' },
  { id: 'headwear', label: 'Kopf' },
  { id: 'aura', label: 'Aura' },
];

export type Unlock = { type: 'default' } | { type: 'level'; level: number } | { type: 'achievement'; id: string; title: string };

export interface Item {
  id: string;
  slot: Slot;
  label: string;
  /** Main colour (hex); `null` = nothing worn (e.g. no headwear). */
  color: string | null;
  /** Shape variant for the renderer. */
  variant?: 'tee' | 'tank' | 'hoodie' | 'shorts' | 'joggers' | 'tights' | 'headband' | 'cap' | 'aura';
  unlock: Unlock;
}

const D: Unlock = { type: 'default' };
const L = (level: number): Unlock => ({ type: 'level', level });
const A = (id: string, title: string): Unlock => ({ type: 'achievement', id, title });

export const ITEMS: readonly Item[] = [
  { id: 'tee-blue', slot: 'top', label: 'T-Shirt Blau', color: '#2f7bff', variant: 'tee', unlock: D },
  { id: 'tee-black', slot: 'top', label: 'T-Shirt Schwarz', color: '#16181f', variant: 'tee', unlock: D },
  { id: 'tank-white', slot: 'top', label: 'Tanktop Weiß', color: '#e8edf7', variant: 'tank', unlock: L(3) },
  { id: 'hoodie-navy', slot: 'top', label: 'Hoodie Navy', color: '#1d2b55', variant: 'hoodie', unlock: L(5) },
  { id: 'jersey-cyan', slot: 'top', label: 'Trikot Cyan', color: '#06b6d4', variant: 'tee', unlock: A('sessions-50', 'Routine') },
  { id: 'tee-gold', slot: 'top', label: 'Elite-Shirt Gold', color: '#d4a72c', variant: 'tee', unlock: L(35) },
  { id: 'shorts-black', slot: 'bottom', label: 'Shorts Schwarz', color: '#111318', variant: 'shorts', unlock: D },
  { id: 'joggers-gray', slot: 'bottom', label: 'Jogginghose Grau', color: '#5b6273', variant: 'joggers', unlock: D },
  { id: 'shorts-blue', slot: 'bottom', label: 'Shorts Blau', color: '#2550b8', variant: 'shorts', unlock: L(2) },
  { id: 'tights-black', slot: 'bottom', label: 'Tights Schwarz', color: '#0b0c10', variant: 'tights', unlock: A('hours-10', '10 Stunden') },
  { id: 'shoes-white', slot: 'shoes', label: 'Schuhe Weiß', color: '#f1f4fa', unlock: D },
  { id: 'shoes-black', slot: 'shoes', label: 'Schuhe Schwarz', color: '#15171d', unlock: D },
  { id: 'shoes-blue', slot: 'shoes', label: 'Schuhe Blau', color: '#2f7bff', unlock: L(4) },
  { id: 'shoes-neon', slot: 'shoes', label: 'Laufschuhe Neon', color: '#b8ff3c', unlock: A('endurance-10', 'Langer Atem') },
  { id: 'head-none', slot: 'headwear', label: 'Nichts', color: null, unlock: D },
  { id: 'headband-blue', slot: 'headwear', label: 'Stirnband Blau', color: '#2f7bff', variant: 'headband', unlock: L(2) },
  { id: 'cap-black', slot: 'headwear', label: 'Cap Schwarz', color: '#15171d', variant: 'cap', unlock: A('first-track', 'Unterwegs') },
  { id: 'headband-gold', slot: 'headwear', label: 'Stirnband Gold', color: '#d4a72c', variant: 'headband', unlock: A('streak-12', 'Ein Vierteljahr') },
  { id: 'aura-none', slot: 'aura', label: 'Keine', color: null, unlock: D },
  { id: 'aura-blue', slot: 'aura', label: 'Aura Blau (Athlete)', color: '#2f7bff', variant: 'aura', unlock: L(DEFAULT_RANKS[1]!.minLevel) },
  { id: 'aura-cyan', slot: 'aura', label: 'Aura Cyan', color: '#6fe0ff', variant: 'aura', unlock: A('skill-10', 'Skill-Jäger') },
  { id: 'aura-gold', slot: 'aura', label: 'Aura Gold (Warrior)', color: '#ffd166', variant: 'aura', unlock: L(DEFAULT_RANKS[2]!.minLevel) },
];

export const itemById = new Map(ITEMS.map((i) => [i.id, i]));

export const DEFAULT_LOOK: CharacterLook = {
  skin: '#e9b896',
  hairStyle: 'short',
  hairColor: '#4a3326',
  top: 'tee-blue',
  bottom: 'shorts-black',
  shoes: 'shoes-white',
  headwear: 'head-none',
  aura: 'aura-none',
};

export function isUnlocked(item: Item, level: number, achieved: ReadonlySet<string>): boolean {
  const u = item.unlock;
  return u.type === 'default' || (u.type === 'level' ? level >= u.level : achieved.has(u.id));
}

export function unlockText(u: Unlock): string {
  return u.type === 'default' ? 'Von Anfang an' : u.type === 'level' ? `Ab Level ${u.level}` : `Erfolg „${u.title}“`;
}

/** Look with locked or unknown items replaced by the slot default (e.g. after XP was corrected). */
export function effectiveLook(look: CharacterLook, level: number, achieved: ReadonlySet<string>): CharacterLook {
  const fix = (slot: Slot, id: string) => {
    const it = itemById.get(id);
    return it && it.slot === slot && isUnlocked(it, level, achieved) ? id : DEFAULT_LOOK[slot];
  };
  return { ...look, top: fix('top', look.top), bottom: fix('bottom', look.bottom), shoes: fix('shoes', look.shoes), headwear: fix('headwear', look.headwear), aura: fix('aura', look.aura) };
}

/** Titles: rank names up to the current rank plus titles from achievements. */
export function availableTitles(level: number, achieved: ReadonlyMap<string, string | undefined>): { id: string; label: string }[] {
  const ranks = DEFAULT_RANKS.filter((r) => level >= r.minLevel).map((r) => ({ id: `rank:${r.id}`, label: r.name }));
  const fromAch = [...achieved.entries()].filter(([, t]) => t).map(([id, t]) => ({ id: `ach:${id}`, label: t! }));
  return [...ranks, ...fromAch];
}
