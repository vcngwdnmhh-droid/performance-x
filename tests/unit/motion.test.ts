import { describe, expect, it } from 'vitest';
import { BUILTIN_EXERCISES } from '@/modules/exercises/data';
import { MOTIONS, animatedExerciseIds, motionForExercise } from '@/modules/bodylab/motion/motions';
import { duration, phaseStart, sample } from '@/modules/bodylab/motion/player';
import { angleAt, ik, LEN, len, solve, sub, type Joints, type V3 } from '@/modules/bodylab/motion/rig';

const POINTS = ['hip', 'waist', 'chest', 'neck', 'head', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR', 'handL', 'handR', 'kneeL', 'kneeR', 'ankleL', 'ankleR', 'toeL', 'toeR'] as const;
const frames = (id: number) => {
  const m = MOTIONS[id]!;
  const n = 40;
  return Array.from({ length: n }, (_, i) => solve(sample(m, (duration(m) * i) / n).pose));
};
const dist = (a: V3, b: V3) => len(sub(a, b));

describe('rig', () => {
  it('keeps limb lengths and reports unreachable targets', () => {
    const r = ik([0, 1, 0], [0, 0.6, 0.2], 0.3, 0.25, [0, 0, -1]);
    expect(dist([0, 1, 0], r.mid)).toBeCloseTo(0.3, 5);
    expect(dist(r.mid, r.end)).toBeCloseTo(0.25, 5);
    expect(r.miss).toBeLessThan(1e-6);
    expect(r.mid[2]).toBeLessThan(0.1);
    expect(ik([0, 1, 0], [0, -1, 0], 0.3, 0.25, [0, 0, 1]).miss).toBeCloseTo(1.45, 2);
  });
});

describe('exercise animations', () => {
  it('refer to real exercises, each at most once', () => {
    const known = new Set(BUILTIN_EXERCISES.map((e) => e.id));
    const ids = animatedExerciseIds();
    expect(ids.filter((i) => !known.has(i))).toEqual([]);
    const all = MOTIONS.flatMap((m) => m.exercises);
    expect(new Set(all).size).toBe(all.length);
    expect(new Set(MOTIONS.map((m) => m.id)).size).toBe(MOTIONS.length);
    expect(motionForExercise('push-up')?.id).toBe('push-up');
    expect(motionForExercise('muscle-up')).toBeNull();
  });

  it.each(MOTIONS.map((m, i) => [m.id, i] as const))('%s is physically plausible', (_, i) => {
    const m = MOTIONS[i]!;
    const f = frames(i);
    const problems: string[] = [];
    for (const [n, j] of f.entries()) {
      if (j.miss > 0.025) problems.push(`Bild ${n}: Ziel um ${(j.miss * 100).toFixed(1)} cm verfehlt`);
      for (const k of POINTS) if (j[k][1] < -0.03) problems.push(`Bild ${n}: ${k} ${(j[k][1] * 100).toFixed(1)} cm unter dem Boden`);
      if (j.head[1] < 0.09) problems.push(`Bild ${n}: Kopf im Boden (${j.head[1].toFixed(2)})`);
      // Knees only bend the human way: the shin folds towards the back of the thigh.
      for (const s of ['L', 'R'] as const) {
        const knee = j[`knee${s}`];
        const flex = 180 - angleAt(j[`hip${s}`], knee, j[`ankle${s}`]);
        if (flex > 165) problems.push(`Bild ${n}: Knie ${s} überbeugt (${flex.toFixed(0)}°)`);
        if (180 - angleAt(j[`shoulder${s}`], j[`elbow${s}`], j[`wrist${s}`]) > 160) problems.push(`Bild ${n}: Ellenbogen ${s} überbeugt`);
      }
      if (dist(j.shoulderL, j.shoulderR) - 2 * LEN.shoulder > 1e-6) problems.push('Schulterbreite');
    }
    for (const c of m.fixed)
      for (const s of ['L', 'R'] as const) {
        const key = (c === 'hands' ? `wrist${s}` : `ankle${s}`) as keyof Joints;
        const moved = Math.max(...f.map((j) => dist(j[key] as V3, f[0]![key] as V3)));
        if (moved > 0.02) problems.push(`${key} rutscht ${(moved * 100).toFixed(1)} cm`);
      }
    expect(problems.slice(0, 6)).toEqual([]);
  });

  it('steps through the phases', () => {
    const m = MOTIONS[0]!;
    expect(sample(m, 0).phase).toBe(0);
    expect(sample(m, phaseStart(m, 1) + 0.01).phase).toBe(1);
    expect(sample(m, duration(m)).pose).toEqual(sample(m, 0).pose);
  });
});
