import type { EquipmentId } from '@/validation/profile';
import type { CategoryId, Exercise, MuscleId, PatternId } from '@/validation/training';

/**
 * Authoring helpers for the built-in exercise library.
 *
 * An exercise family shares technique cues (steps, mistakes, safety) that are
 * valid for every variant. Each variant adds its own description and set-up
 * (always the first step) and may override anything. Within a progression
 * family, easier/harder variants are derived from the difficulty order.
 */

export const EDITORIAL_SOURCE =
  'Redaktionell erstellt für PERFORMANCE X auf Basis allgemein anerkannter Trainingspraxis (Calisthenics- und Krafttrainingsgrundlagen). Nicht extern fachlich geprüft.';

export interface FamilyDef {
  family: string;
  category: CategoryId;
  pattern: PatternId;
  primary: MuscleId[];
  secondary: MuscleId[];
  measure: 'reps' | 'time';
  perSide?: boolean;
  requires?: EquipmentId[];
  requiresAny?: EquipmentId[];
  steps: string[];
  mistakes: string[];
  safety: string[];
  /** false = variants are alternatives, not a progression (no derived easier/harder). */
  chain?: boolean;
}

export interface VariantOverrides {
  requires?: EquipmentId[];
  requiresAny?: EquipmentId[];
  measure?: 'reps' | 'time';
  perSide?: boolean;
  primary?: MuscleId[];
  secondary?: MuscleId[];
  category?: CategoryId;
  pattern?: PatternId;
  /** Replaces the family steps (the set-up step is still prepended). */
  steps?: string[];
  /** Appended after the family steps. */
  cue?: string;
  mistakes?: string[];
  safety?: string[];
  easier?: string[];
  harder?: string[];
}

export type VariantDef = [
  id: string,
  name: string,
  nameEn: string,
  difficulty: 1 | 2 | 3 | 4 | 5,
  description: string,
  setup: string,
  overrides?: VariantOverrides,
];

export function family(def: FamilyDef, variants: VariantDef[]): Exercise[] {
  const sorted = [...variants].sort((a, b) => a[3] - b[3]);
  const chain = def.chain ?? true;
  return variants.map((v) => {
    const [id, name, nameEn, difficulty, description, setup, ov = {}] = v;
    const level = sorted.indexOf(v) + 1;
    const others = sorted.filter((o) => o[0] !== id);
    const easier = chain ? others.filter((o) => o[3] < difficulty).slice(-2).reverse().map((o) => o[0]) : [];
    const harder = chain ? others.filter((o) => o[3] > difficulty).slice(0, 2).map((o) => o[0]) : [];
    const primary = ov.primary ?? def.primary;
    const secondary = (ov.secondary ?? def.secondary).filter((m) => !primary.includes(m));
    return {
      id,
      name,
      nameEn,
      description,
      difficulty,
      category: ov.category ?? def.category,
      pattern: ov.pattern ?? def.pattern,
      primary,
      secondary,
      requires: ov.requires ?? def.requires ?? [],
      requiresAny: ov.requiresAny ?? def.requiresAny ?? [],
      measure: ov.measure ?? def.measure,
      perSide: ov.perSide ?? def.perSide ?? false,
      steps: [setup, ...(ov.steps ?? def.steps), ...(ov.cue ? [ov.cue] : [])],
      mistakes: [...(ov.mistakes ?? []), ...def.mistakes],
      safety: [...(ov.safety ?? []), ...def.safety],
      easier: ov.easier ?? easier,
      harder: ov.harder ?? harder,
      family: def.family,
      level,
      sources: [EDITORIAL_SOURCE],
      custom: false,
    };
  });
}
