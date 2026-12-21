// @vitest-environment node
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { BUILTIN_EXERCISES } from '@/modules/exercises/data';
import { decodeAnatomy } from '@/modules/bodylab/anatomyFile';
import { levelOf, maxSets, muscleUse } from '@/modules/bodylab/muscleMap';
import { searchStructures, STRUCTURES } from '@/modules/bodylab/structures';
import { angle, measure, repPhase, summarizeReps, TechniqueAnalyzer, timeAtPhase, type Landmark } from '@/modules/bodylab/technique/analyzer';
import { motionById } from '@/modules/bodylab/motion/motions';
import { duration, sample } from '@/modules/bodylab/motion/player';
import { solve, type V3 } from '@/modules/bodylab/motion/rig';
import { MUSCLES, type Session } from '@/validation/training';
import type { TechniqueExercise } from '@/validation/bodylab';

const file = (d: string) => new Uint8Array(gunzipSync(readFileSync(`public/bodylab/anatomy-${d}.bin`)));

describe('anatomy file', () => {
  it.each(['low', 'medium', 'high'])('%s: every structure exists, geometry is valid and within the size budget', (d) => {
    const a = decodeAnatomy(file(d));
    const ids = new Set([...a.chunks.map((c) => c.id), ...a.joints.map((j) => j.id)]);
    expect(STRUCTURES.map((s) => s.id).filter((i) => !ids.has(i))).toEqual([]);
    expect([...ids].filter((i) => !STRUCTURES.some((s) => s.id === i))).toEqual([]);
    for (const c of a.chunks) {
      expect(c.indices.length % 3).toBe(0);
      expect(c.indices.length).toBeGreaterThan(60);
      for (let i = 0; i < c.positions.length; i += 3) {
        if (c.positions[i + 1]! < -0.01 || c.positions[i + 1]! > a.height + 0.01) throw new Error(`${c.id} außerhalb der Figur`);
        // The stored half is the right side: x ≤ 0 except for a little overlap at the midline.
        if (!c.mid && c.positions[i]! > 0.03) throw new Error(`${c.id} liegt auf der falschen Seite`);
      }
    }
    expect(readFileSync(`public/bodylab/anatomy-${d}.bin`).length).toBeLessThan(800_000);
  });

  it('places structures where they belong', () => {
    const a = decodeAnatomy(file('low'));
    const mean = (id: string, axis: 0 | 1 | 2) => {
      const p = a.chunks.find((c) => c.id === id)!.positions;
      let s = 0;
      for (let i = axis; i < p.length; i += 3) s += p[i]!;
      return s / (p.length / 3);
    };
    expect(mean('skull', 1)).toBeGreaterThan(mean('pectoralis-major', 1));
    expect(mean('pectoralis-major', 1)).toBeGreaterThan(mean('gluteus-maximus', 1));
    expect(mean('gastrocnemius', 1)).toBeGreaterThan(mean('foot-bones', 1));
    // Front is +z.
    expect(mean('rectus-abdominis', 2)).toBeGreaterThan(mean('erector-spinae', 2));
    expect(mean('rectus-femoris', 2)).toBeGreaterThan(mean('semitendinosus', 2));
    const j = Object.fromEntries(a.joints.map((x) => [x.id, x.p[1]]));
    expect(j.shoulder! > j.elbow! && j.elbow! > j.wrist! && j.hip! > j.knee! && j.knee! > j.ankle!).toBe(true);
  });

  it('rejects damaged files', () => {
    const b = file('low');
    expect(() => decodeAnatomy(b.slice(0, 50))).toThrow();
    const bad = b.slice();
    bad.fill(255, bad.length - 4000);
    expect(() => decodeAnatomy(bad)).toThrow(/beschädigt/);
  });
});

describe('structures', () => {
  it('cover every muscle group of the library with text and Latin name', () => {
    const groups = new Set(STRUCTURES.map((s) => s.muscle));
    expect(MUSCLES.filter((m) => m.id !== 'cardio' && !groups.has(m.id))).toEqual([]);
    for (const s of STRUCTURES) expect(s.text.length, s.id).toBeGreaterThan(20);
    expect(new Set(STRUCTURES.map((s) => s.id)).size).toBe(STRUCTURES.length);
    expect(searchStructures('achilles').map((s) => s.id)).toEqual(['achilles-tendon']);
    expect(searchStructures('biceps').length).toBeGreaterThan(1);
  });
});

describe('muscle map', () => {
  const index = new Map(BUILTIN_EXERCISES.map((e) => [e.id, e]));
  const session = (id: string, date: string, ex: string, done: number, status: Session['status'] = 'completed') =>
    ({ id, date, status, items: [{ exerciseId: ex, exerciseName: index.get(ex)?.name ?? ex, sets: Array.from({ length: done + 1 }, (_, i) => ({ done: i < done })) }] }) as unknown as Session;
  const list = [session('1', '2026-12-01', 'push-up', 3), session('2', '2026-12-10', 'push-up', 2), session('3', '2026-12-10', 'bodyweight-squat', 4), session('4', '2026-12-11', 'push-up', 9, 'aborted'), session('5', '2026-12-12', 'gone', 5)];

  it('counts only completed sets of finished sessions', () => {
    const u = muscleUse(list, null, '2026-12-31', index);
    const chest = u.get('chest')!;
    expect(chest).toMatchObject({ sets: 5, days: 2, last: '2026-12-10' });
    expect(chest.exercises).toEqual([{ id: 'push-up', name: index.get('push-up')!.name, sets: 5 }]);
    expect(u.get('lats')).toMatchObject({ sets: 0, last: null, exercises: [] });
    expect(muscleUse(list, '2026-12-05', '2026-12-31', index).get('chest')!.sets).toBe(2);
    expect(maxSets(u)).toBe(5);
  });

  it('maps relative levels without inventing training', () => {
    expect([levelOf(0, 10), levelOf(1, 10), levelOf(4, 10), levelOf(6, 10), levelOf(10, 10), levelOf(0, 0)]).toEqual([0, 1, 2, 3, 4, 0]);
  });
});

/* ───────────── Technique: the app's own animations, projected to 2D, serve as ground truth ───────────── */

function project(id: string, t: number, opts: { v?: number; front?: boolean } = {}): Landmark[] {
  const m = motionById(id)!;
  const j = solve(sample(m, t).pose);
  const p = Array.from({ length: 33 }, (): Landmark => ({ x: 0.5, y: 0.5, v: 0.1 }));
  // Seen from the figure's left side: forward (+z) is right in the picture.
  const at = (a: V3): Landmark => ({ x: 0.5 + (opts.front ? a[0] : a[2]) / 3, y: 0.95 - a[1] / 3, v: opts.v ?? 0.95 });
  const set = (i: number, a: V3) => (p[i] = at(a));
  for (const [s, o] of [['L', 0], ['R', 1]] as const) {
    set(11 + o, j[`shoulder${s}`]);
    set(13 + o, j[`elbow${s}`]);
    set(15 + o, j[`wrist${s}`]);
    set(23 + o, j[`hip${s}`]);
    set(25 + o, j[`knee${s}`]);
    set(27 + o, j[`ankle${s}`]);
  }
  return p;
}
function run(ex: TechniqueExercise, motion: string, loops: number, opts: Parameters<typeof project>[2] & { fps?: number; drop?: (t: number) => boolean } = {}) {
  const a = new TechniqueAnalyzer(ex, 1);
  const total = duration(motionById(motion)!) * loops + 0.4;
  const fps = opts.fps ?? 15;
  let last;
  for (let i = 0; i / fps < total; i++) last = a.push(i / fps, opts.drop?.(i / fps) ? null : project(motion, i / fps, opts));
  return { a: a.result(), last: last! };
}

describe('technique analysis', () => {
  it('measures angles with the picture ratio', () => {
    const pt = (x: number, y: number): Landmark => ({ x, y, v: 1 });
    expect(angle(pt(0, 0), pt(0.5, 0), pt(0.5, 1), 1)).toBeCloseTo(90);
    expect(angle(pt(0, 0), pt(0.5, 0.5), pt(1, 1), 16 / 9)).toBeCloseTo(180);
    expect(measure([], 'squat', 1)).toBeNull();
  });

  it.each([
    ['push-up', 'push-up'],
    ['squat', 'squat'],
    ['pull-up', 'pull-up'],
    ['pike-push-up', 'pike-push-up'],
    ['lunge', 'reverse-lunge'],
  ] as const)('%s: counts exactly the shown repetitions', (ex, motion) => {
    for (const fps of [10, 15, 30]) {
      const { a } = run(ex, motion, 4, { fps });
      expect(a.reps.length, `${fps} Bilder/s`).toBe(4);
      const s = summarizeReps(a.reps);
      expect(s.range!).toBeGreaterThan(40);
      expect(s.downSec!).toBeGreaterThan(0.5);
      expect(a.hints.some((h) => h.kind === 'quality')).toBe(false);
    }
  });

  it('does not count other movements', () => {
    expect(run('push-up', 'squat', 3).a.reps).toHaveLength(0);
    expect(run('squat', 'push-up', 3).a.reps).toHaveLength(0);
    expect(run('pull-up', 'push-up', 3).a.reps).toHaveLength(0);
    expect(run('squat', 'curl', 3).a.reps).toHaveLength(0);
  });

  it('times a plank and stops when the position is left', () => {
    const { a } = run('plank', 'plank', 3);
    expect(a.holdSec).toBeGreaterThan(9);
    expect(a.reps).toEqual([]);
    expect(run('plank', 'squat', 2).a.holdSec).toBe(0);
  });

  it('makes no statement with poor visibility', () => {
    const { a, last } = run('push-up', 'push-up', 3, { v: 0.3 });
    expect(a.reps).toHaveLength(0);
    expect(last.state).toBe('searching');
    expect(a.hints).toHaveLength(1);
    expect(a.hints[0]!.kind).toBe('quality');
    const unsure = run('push-up', 'push-up', 3, { v: 0.55 }).a;
    expect(unsure.hints.every((h) => h.kind === 'quality')).toBe(true);
  });

  it('drops a repetition when the body is lost in between', () => {
    const len = duration(motionById('squat')!);
    const { a } = run('squat', 'squat', 3, { drop: (t) => t > len + 0.9 && t < len + 2.4 });
    expect(a.reps.length).toBe(2);
    expect(a.seen).toBeLessThan(1);
  });

  it('separates partial movements', () => {
    const t = new TechniqueAnalyzer('squat', 1);
    const m = motionById('squat')!;
    // Goes down only a third and comes back up.
    for (let i = 0; i < 45; i++) t.push(i / 15, project('squat', (m.phases[0]!.hold ?? 0) + 0.55 * Math.sin((Math.PI * i) / 44)));
    const r = t.result();
    expect(r.reps).toHaveLength(0);
    expect(r.partial).toBe(1);
  });

  it('aligns phases of repetitions with different tempo', () => {
    const slow = { start: 10, turn: 14, end: 16, minAngle: 80, maxAngle: 170, quality: 0.9 };
    expect(timeAtPhase(slow, 0.5)).toBe(12);
    expect(timeAtPhase(slow, 1)).toBe(14);
    expect(timeAtPhase(slow, 1.5)).toBe(15);
    expect(repPhase([slow], 12)).toEqual({ rep: 0, phase: 0.5 });
    expect(repPhase([slow], 5)).toBeNull();
    expect(summarizeReps([]).downSec).toBeNull();
  });
});

it('the pose library contains no logging address (ADR-050)', () => {
  const lib = readFileSync('node_modules/@mediapipe/tasks-vision/vision_bundle.mjs', 'utf-8') + readFileSync('node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js', 'utf-8');
  expect(lib).not.toMatch(/https?:\/\/[a-z0-9.-]*(googleapis|gstatic|google)\./i);
  expect(lib).not.toMatch(/sendBeacon|WebSocket\(/);
});
