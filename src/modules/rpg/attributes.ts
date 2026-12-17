import { dayKey } from '@/core/dates';
import { categorySets, isEnduranceSession, minutesOf, reachedNodes, type RpgData, type RpgFacts } from './engine';
import type { BranchId } from './skillTree';

/**
 * Character attributes (ADR-028): coarse stages 1–10 from the last 90 days of
 * training plus reached skill nodes. Never derived from body measurements.
 * No data → null ("noch keine Daten"), not stage 1.
 */

export interface Attribute {
  id: 'strength' | 'endurance' | 'balance' | 'mobility' | 'technique';
  label: string;
  stage: number | null;
  explanation: string;
}

const stageFrom = (value: number, thresholds: readonly number[]) => {
  let s = 0;
  for (const t of thresholds) if (value >= t) s++;
  return Math.max(1, Math.min(10, s));
};

const STRENGTH_CATS = ['chest', 'shoulders', 'back', 'biceps', 'triceps', 'forearms', 'grip', 'legs', 'glutes', 'calves'] as const;
const SET_STEPS = [1, 20, 60, 120, 200, 300, 420, 560, 720, 900] as const;
const MIN_STEPS = [1, 60, 150, 300, 480, 700, 950, 1250, 1600, 2000] as const;
const SMALL_STEPS = [1, 10, 25, 50, 80, 120, 170, 230, 300, 380] as const;

export function attributes(d: RpgData, f: RpgFacts): Attribute[] {
  const from = dayKey(new Date(d.now.getFullYear(), d.now.getMonth(), d.now.getDate() - 89, 12));
  const recent = f.completed.filter((s) => s.date >= from);
  const nodes = reachedNodes(f);
  const nodesIn = (b: BranchId[]) => nodes.filter((x) => b.includes(x.node.branch)).length;
  const build = (id: Attribute['id'], label: string, value: number, steps: readonly number[], unit: string, nodeCount: number, branchText: string): Attribute => {
    if (value === 0 && nodeCount === 0) return { id, label, stage: null, explanation: 'Noch keine Daten in den letzten 90 Tagen.' };
    const byData = value > 0 ? stageFrom(value, steps) : 0;
    const byNodes = Math.min(10, nodeCount + (nodeCount ? 1 : 0));
    return { id, label, stage: Math.max(byData, byNodes, 1), explanation: `${Math.round(value)} ${unit} in 90 Tagen (Stufe ${byData || '–'}) oder ${nodeCount} Skill-Knoten in ${branchText} (Stufe ${byNodes || '–'}) – der höhere Wert zählt.` };
  };
  const strength = recent.reduce((n, s) => n + categorySets(s, d.index, STRENGTH_CATS), 0);
  const enduranceMin = recent.filter((s) => isEnduranceSession(s, d.index)).reduce((n, s) => n + minutesOf(s), 0);
  const balance = recent.reduce((n, s) => n + categorySets(s, d.index, ['balance']), 0);
  const mobility = recent.reduce((n, s) => n + categorySets(s, d.index, ['mobility']), 0);
  const skills = recent.reduce((n, s) => n + categorySets(s, d.index, ['skills']), 0);
  return [
    build('strength', 'Kraft', strength, SET_STEPS, 'Kraftsätze', nodesIn(['push', 'pull']), 'Drücken/Ziehen'),
    build('endurance', 'Ausdauer', enduranceMin, MIN_STEPS, 'Ausdauer-Minuten', nodesIn(['endurance']), 'Ausdauer'),
    build('balance', 'Balance', balance, SMALL_STEPS, 'Balance-Sätze', nodesIn(['balance']), 'Balance'),
    build('mobility', 'Mobilität', mobility, SMALL_STEPS, 'Mobility-Sätze', nodesIn(['mobility']), 'Mobilität'),
    build('technique', 'Technik', skills, SMALL_STEPS, 'Skill-Sätze', nodes.length, 'allen Zweigen'),
  ];
}
