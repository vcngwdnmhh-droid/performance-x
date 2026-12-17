import { dayKey } from '@/core/dates';
import type { Exercise, Session } from '@/validation/training';
import type { SkillConfirmation } from '@/validation/rpg';

/**
 * Skill tree (ADR-026). Node ids are stable and never renamed. A node is
 * reached when its target was met in two different sessions, or when the
 * user confirms it (marked as self-confirmed). Prerequisites only steer
 * recommendations – they never block training.
 */

export const BRANCHES = [
  { id: 'push', label: 'Drücken', description: 'Liegestütz bis einarmig, Schultern, Dips' },
  { id: 'pull', label: 'Ziehen', description: 'Hängen, Rudern, Klimmzug, Front- und Back-Lever, Muscle-up' },
  { id: 'core', label: 'Rumpf', description: 'Plank, Hollow, L-Sit, hängende Beinheben' },
  { id: 'balance', label: 'Balance', description: 'Einbeinig, Handstand, Planche, Pistol Squat' },
  { id: 'mobility', label: 'Mobilität', description: 'Hüfte, Schultern, Wirbelsäule' },
  { id: 'endurance', label: 'Ausdauer', description: 'Gehen, Laufen, Seilspringen, Rad' },
] as const;
export type BranchId = (typeof BRANCHES)[number]['id'];

export interface SkillNode {
  id: string;
  branch: BranchId;
  exerciseId: string;
  /** Reps (reps exercises) or seconds (time exercises) in one set. */
  target: number;
  requires: string[];
  /** Optional short label override (e.g. "10 Klimmzüge"). */
  label?: string;
}

const n = (branch: BranchId, id: string, exerciseId: string, target: number, requires: string[] = [], label?: string): SkillNode => ({ id, branch, exerciseId, target, requires, ...(label ? { label } : {}) });

export const SKILL_NODES: readonly SkillNode[] = [
  // Push
  n('push', 'push-wall', 'wall-push-up', 15),
  n('push', 'push-knee', 'knee-push-up', 12, ['push-wall']),
  n('push', 'push-incline', 'incline-push-up', 12, ['push-knee']),
  n('push', 'push-10', 'push-up', 10, ['push-incline'], '10 Liegestütze'),
  n('push', 'push-20', 'push-up', 20, ['push-10'], '20 Liegestütze'),
  n('push', 'push-diamond', 'diamond-push-up', 8, ['push-10']),
  n('push', 'push-archer', 'archer-push-up', 5, ['push-diamond']),
  n('push', 'push-one-arm', 'one-arm-push-up', 3, ['push-archer']),
  n('push', 'push-pike', 'pike-push-up', 8, ['push-10']),
  n('push', 'push-pike-elevated', 'elevated-pike-push-up', 8, ['push-pike']),
  n('push', 'push-hspu-negative', 'wall-hspu-negative', 5, ['push-pike-elevated', 'balance-hs-chest']),
  n('push', 'push-hspu', 'wall-hspu', 3, ['push-hspu-negative']),
  n('push', 'push-bench-dip', 'bench-dip', 12, ['push-knee']),
  n('push', 'push-dip', 'parallel-bar-dip', 8, ['push-bench-dip']),
  // Pull
  n('pull', 'pull-hang', 'dead-hang', 30),
  n('pull', 'pull-active-hang', 'active-hang', 30, ['pull-hang']),
  n('pull', 'pull-scap', 'scapula-pull-up', 10, ['pull-active-hang']),
  n('pull', 'pull-row', 'towel-door-row', 12),
  n('pull', 'pull-inverted', 'inverted-row', 10, ['pull-row']),
  n('pull', 'pull-inverted-elevated', 'inverted-row-feet-elevated', 8, ['pull-inverted']),
  n('pull', 'pull-archer-row', 'archer-row', 5, ['pull-inverted-elevated']),
  n('pull', 'pull-negative', 'negative-pull-up', 5, ['pull-scap', 'pull-inverted']),
  n('pull', 'pull-1', 'pull-up', 1, ['pull-negative'], 'Erster Klimmzug'),
  n('pull', 'pull-5', 'pull-up', 5, ['pull-1'], '5 Klimmzüge'),
  n('pull', 'pull-10', 'pull-up', 10, ['pull-5'], '10 Klimmzüge'),
  n('pull', 'pull-c2b', 'chest-to-bar-pull-up', 5, ['pull-10']),
  n('pull', 'pull-archer', 'archer-pull-up', 3, ['pull-10']),
  n('pull', 'pull-mu-transition', 'muscle-up-transition-low', 5, ['pull-c2b', 'push-dip']),
  n('pull', 'pull-mu-negative', 'negative-muscle-up', 3, ['pull-mu-transition']),
  n('pull', 'pull-muscle-up', 'muscle-up', 1, ['pull-mu-negative']),
  n('pull', 'pull-fl-raise', 'front-lever-raise-tuck', 5, ['pull-5']),
  n('pull', 'pull-fl-tuck', 'tuck-front-lever', 10, ['pull-fl-raise', 'core-hollow']),
  n('pull', 'pull-fl-adv', 'advanced-tuck-front-lever', 8, ['pull-fl-tuck']),
  n('pull', 'pull-german-hang', 'german-hang', 15, ['pull-active-hang', 'mobility-shoulder-dislocate']),
  n('pull', 'pull-skin-cat', 'skin-the-cat', 3, ['pull-german-hang']),
  n('pull', 'pull-bl-tuck', 'tuck-back-lever', 8, ['pull-skin-cat']),
  // Core
  n('core', 'core-knee-plank', 'knee-plank', 30),
  n('core', 'core-plank', 'plank', 60, ['core-knee-plank']),
  n('core', 'core-side-plank', 'side-plank', 30, ['core-plank']),
  n('core', 'core-rkc', 'rkc-plank', 20, ['core-plank']),
  n('core', 'core-tuck-hollow', 'tuck-hollow-hold', 30),
  n('core', 'core-hollow', 'hollow-hold', 30, ['core-tuck-hollow']),
  n('core', 'core-hollow-rock', 'hollow-rock', 15, ['core-hollow']),
  n('core', 'core-lsit-foot', 'foot-supported-l-sit', 20, ['core-tuck-hollow']),
  n('core', 'core-lsit-tuck', 'tuck-l-sit', 15, ['core-lsit-foot']),
  n('core', 'core-lsit-one', 'one-leg-l-sit', 10, ['core-lsit-tuck']),
  n('core', 'core-lsit', 'l-sit', 10, ['core-lsit-one']),
  n('core', 'core-knee-raise', 'hanging-knee-raise', 10, ['pull-hang']),
  n('core', 'core-leg-raise', 'hanging-leg-raise', 8, ['core-knee-raise']),
  n('core', 'core-t2b', 'toes-to-bar', 5, ['core-leg-raise']),
  // Balance
  n('balance', 'balance-single-leg', 'single-leg-stand', 30),
  n('balance', 'balance-eyes-closed', 'single-leg-stand-eyes-closed', 20, ['balance-single-leg']),
  n('balance', 'balance-airplane', 'airplane-balance', 15, ['balance-eyes-closed']),
  n('balance', 'balance-squat', 'bodyweight-squat', 20),
  n('balance', 'balance-split', 'split-squat', 12, ['balance-squat']),
  n('balance', 'balance-bulgarian', 'bulgarian-split-squat', 10, ['balance-split']),
  n('balance', 'balance-pistol-box', 'pistol-squat-box', 6, ['balance-bulgarian', 'balance-single-leg']),
  n('balance', 'balance-pistol', 'pistol-squat', 3, ['balance-pistol-box']),
  n('balance', 'balance-wall-plank', 'wall-plank', 30, ['core-plank']),
  n('balance', 'balance-wall-walk', 'wall-walk', 3, ['balance-wall-plank']),
  n('balance', 'balance-hs-chest', 'chest-to-wall-handstand', 30, ['balance-wall-walk']),
  n('balance', 'balance-hs-tuck', 'tuck-handstand-wall', 10, ['balance-hs-chest']),
  n('balance', 'balance-hs-free', 'freestanding-handstand', 10, ['balance-hs-tuck']),
  n('balance', 'balance-crow', 'crow-pose', 10, ['push-10']),
  n('balance', 'balance-planche-lean', 'planche-lean', 20, ['push-10']),
  n('balance', 'balance-frog-planche', 'frog-stand-planche', 10, ['balance-crow', 'balance-planche-lean']),
  n('balance', 'balance-tuck-planche', 'tuck-planche', 5, ['balance-frog-planche']),
  // Mobility
  n('mobility', 'mobility-cat-cow', 'cat-cow', 10),
  n('mobility', 'mobility-wgs', 'worlds-greatest-stretch', 8, ['mobility-cat-cow']),
  n('mobility', 'mobility-90-90', 'hip-90-90', 10, ['mobility-wgs']),
  n('mobility', 'mobility-deep-squat', 'deep-squat-hold', 60, ['mobility-90-90']),
  n('mobility', 'mobility-couch', 'couch-stretch', 60, ['mobility-wgs']),
  n('mobility', 'mobility-pancake', 'pancake-stretch', 60, ['mobility-deep-squat']),
  n('mobility', 'mobility-wall-slide', 'wall-slide', 12),
  n('mobility', 'mobility-shoulder-dislocate', 'band-shoulder-dislocate', 12, ['mobility-wall-slide']),
  n('mobility', 'mobility-lat', 'lat-stretch-bar', 45, ['mobility-shoulder-dislocate']),
  n('mobility', 'mobility-wrist', 'wrist-rocks', 15),
  // Endurance
  n('endurance', 'endurance-walk', 'walk-brisk', 1800, [], '30 min zügig gehen'),
  n('endurance', 'endurance-run-walk', 'run-walk-intervals', 1200, ['endurance-walk'], '20 min Lauf-Geh-Intervalle'),
  n('endurance', 'endurance-jog-20', 'jogging-easy', 1200, ['endurance-run-walk'], '20 min locker laufen'),
  n('endurance', 'endurance-jog-40', 'jogging-easy', 2400, ['endurance-jog-20'], '40 min locker laufen'),
  n('endurance', 'endurance-rope', 'jump-rope-basic', 120, [], '2 min Seilspringen'),
  n('endurance', 'endurance-rope-alt', 'jump-rope-alternate', 120, ['endurance-rope'], '2 min Seilspringen (Laufschritt)'),
  n('endurance', 'endurance-double-under', 'jump-rope-double-under', 10, ['endurance-rope-alt']),
  n('endurance', 'endurance-cycle', 'cycling-easy', 2700, [], '45 min locker Rad fahren'),
  n('endurance', 'endurance-mtb', 'mtb-ride', 3600, ['endurance-cycle'], '60 min Mountainbike'),
];

export const nodeById = new Map(SKILL_NODES.map((s) => [s.id, s]));

export type NodeState = 'reached' | 'available' | 'locked';

export interface NodeStatus {
  node: SkillNode;
  exercise: Exercise | undefined;
  state: NodeState;
  /**
   * How the node was reached; null when not reached. 'implied' = an easier step
   * below a reached node: shown as covered, but it earns no XP/achievements.
   */
  via: 'data' | 'self' | 'implied' | null;
  reachedOn: string | null;
  /** Best single-set value so far (reps or seconds), null without data. */
  best: number | null;
  /** Sessions in which the target was met. */
  hits: number;
}

export const nodeLabel = (s: SkillNode, ex: Exercise | undefined) => s.label ?? `${ex?.name ?? s.exerciseId}: ${s.target}${ex?.measure === 'time' ? ' s' : ' Wdh.'}${ex?.perSide ? ' je Seite' : ''}`;

/** Evaluates all nodes. Prerequisites cascade: a node is "available" when all prerequisites are reached. */
export function skillStatus(sessions: readonly Session[], confirmations: readonly SkillConfirmation[], index: Map<string, Exercise>): Map<string, NodeStatus> {
  const done = sessions.filter((s) => s.status === 'completed').sort((a, b) => (a.startedAt < b.startedAt ? -1 : 1));
  const conf = new Map(confirmations.map((c) => [c.id, c]));
  const out = new Map<string, NodeStatus>();
  for (const node of SKILL_NODES) {
    const ex = index.get(node.exerciseId);
    const measure = ex?.measure ?? 'reps';
    let best: number | null = null;
    let hits = 0;
    let reachedOn: string | null = null;
    for (const s of done) {
      let hit = false;
      for (const it of s.items) {
        if (it.exerciseId !== node.exerciseId) continue;
        for (const x of it.sets) {
          if (!x.done) continue;
          const v = measure === 'time' ? x.seconds : x.reps;
          if (v === null) continue;
          best = Math.max(best ?? 0, v);
          if (v >= node.target) hit = true;
        }
      }
      if (hit) {
        hits++;
        if (hits === 2) reachedOn = s.date;
      }
    }
    const c = conf.get(node.id);
    const viaData = hits >= 2;
    out.set(node.id, { node, exercise: ex, state: 'locked', via: viaData ? 'data' : c ? 'self' : null, reachedOn: viaData ? reachedOn : c ? dayKey(new Date(c.confirmedAt)) : null, best, hits });
  }
  // Easier prerequisites of a demonstrated node are covered (never the other way round).
  const cover = (id: string) => {
    for (const r of nodeById.get(id)?.requires ?? []) {
      const p = out.get(r);
      if (p && p.via === null) {
        p.via = 'implied';
        cover(r);
      }
    }
  };
  for (const st of [...out.values()]) if (st.via === 'data' || st.via === 'self') cover(st.node.id);
  for (const st of out.values()) {
    if (st.via) st.state = 'reached';
    else st.state = st.node.requires.every((r) => out.get(r)?.via) ? 'available' : 'locked';
  }
  return out;
}
