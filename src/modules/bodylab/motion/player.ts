import { blend, ease, type Pose } from './rig';
import type { Motion } from './motions';

/** Timeline of a looping motion. Pure: time in, pose and phase out. */
export const phaseLength = (m: Motion, i: number) => (m.phases[i]?.hold ?? 0) + (m.phases[i]?.sec ?? 0);
export const duration = (m: Motion) => m.phases.reduce((n, _, i) => n + phaseLength(m, i), 0);

export function phaseStart(m: Motion, index: number): number {
  let t = 0;
  for (let i = 0; i < index; i++) t += phaseLength(m, i);
  return t;
}

export function sample(m: Motion, time: number): { pose: Pose; phase: number } {
  const total = duration(m);
  let t = ((time % total) + total) % total;
  for (let i = 0; i < m.phases.length; i++) {
    const p = m.phases[i]!;
    const l = phaseLength(m, i);
    if (t < l || i === m.phases.length - 1) {
      const next = m.phases[(i + 1) % m.phases.length]!;
      const hold = p.hold ?? 0;
      const k = t <= hold ? 0 : Math.min(1, (t - hold) / p.sec);
      // The label switches halfway through the movement.
      return { pose: blend(p.pose, next.pose, ease(k)), phase: k > 0.5 ? (i + 1) % m.phases.length : i };
    }
    t -= l;
  }
  return { pose: m.phases[0]!.pose, phase: 0 };
}
