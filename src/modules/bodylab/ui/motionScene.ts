import * as THREE from 'three';
import type { MuscleId } from '@/validation/training';
import type { Motion } from '../motion/motions';
import { duration, phaseStart, sample } from '../motion/player';
import { cross, LEN, norm, solve, sub, type Joints, type V3 } from '../motion/rig';
import type { Quality } from './quality';
import { createStage, type Stage } from './stage';

/**
 * Neutral training figure on the shared rig (ADR-049). Built from primitives,
 * with muscle patches that light up for the exercise's main and helping
 * muscles. Not a model of the user's body.
 */
export interface MotionScene {
  stage: Stage;
  setPlaying(on: boolean): void;
  setSpeed(s: number): void;
  /** Jump to the start of a phase. */
  toPhase(index: number): void;
  reset(): void;
  dispose(): void;
}

const v = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);

interface Segment {
  group: THREE.Group;
  /** Start, end and "front" direction of the segment from the joints. */
  at: (j: Joints) => [V3, V3, V3];
}

export function createMotionScene(canvas: HTMLCanvasElement, motion: Motion, primary: readonly MuscleId[], secondary: readonly MuscleId[], quality: Quality, onPhase: (i: number) => void, onLost: () => void): MotionScene {
  const stage = createStage(canvas, quality, onLost);
  const seg = quality === 'performance' ? 10 : 20;
  const skin = new THREE.MeshStandardMaterial({ color: '#8d9bb8', roughness: 0.75 });
  const joint = new THREE.MeshStandardMaterial({ color: '#6f7d9c', roughness: 0.7 });
  const mats = {
    main: new THREE.MeshStandardMaterial({ color: '#ff5a3c', roughness: 0.5, emissive: '#ff3b1f', emissiveIntensity: 0.25 }),
    help: new THREE.MeshStandardMaterial({ color: '#ffb14a', roughness: 0.6 }),
    rest: new THREE.MeshStandardMaterial({ color: '#7f8dab', roughness: 0.75 }),
  };
  const gear = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5, metalness: 0.3 });
  const steel = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.35, metalness: 0.7 });
  const matOf = (m: MuscleId) => (primary.includes(m) ? mats.main : secondary.includes(m) ? mats.help : mats.rest);

  const segments: Segment[] = [];
  /** Local frame of a segment: y along the bone (0 = start), z = front, x = left. */
  const segment = (at: Segment['at'], parts: THREE.Mesh[]) => {
    const group = new THREE.Group();
    group.add(...parts);
    stage.scene.add(group);
    segments.push({ group, at });
  };
  const ellipsoid = (rx: number, ry: number, rz: number, x: number, y: number, z: number, m: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, seg, Math.max(8, seg - 6)), m);
    mesh.scale.set(rx, ry, rz);
    mesh.position.set(x, y, z);
    return mesh;
  };
  const limb = (r1: number, r2: number, length: number) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, length, seg, 1), skin);
    c.position.y = length / 2;
    return c;
  };
  const ball = (r: number, y = 0) => ellipsoid(r, r, r, 0, y, 0, joint);

  // Torso
  segment(
    (j) => [j.hip, j.waist, j.frontLow],
    [
      ellipsoid(0.145, 0.11, 0.1, 0, 0.0, 0, skin),
      ellipsoid(0.125, 0.16, 0.088, 0, 0.13, 0, skin),
      ellipsoid(0.055, 0.13, 0.03, 0, 0.15, 0.072, matOf('abs')),
      ellipsoid(0.034, 0.11, 0.055, 0.105, 0.15, 0.03, matOf('obliques')),
      ellipsoid(0.034, 0.11, 0.055, -0.105, 0.15, 0.03, matOf('obliques')),
      ellipsoid(0.07, 0.05, 0.03, 0, 0.05, 0.08, matOf('deep-core')),
      ellipsoid(0.026, 0.13, 0.03, 0.035, 0.15, -0.07, matOf('lower-back')),
      ellipsoid(0.026, 0.13, 0.03, -0.035, 0.15, -0.07, matOf('lower-back')),
      ellipsoid(0.068, 0.075, 0.062, 0.07, -0.03, -0.065, matOf('glutes')),
      ellipsoid(0.068, 0.075, 0.062, -0.07, -0.03, -0.065, matOf('glutes')),
      ellipsoid(0.035, 0.055, 0.05, 0.12, 0.02, -0.01, matOf('glute-med')),
      ellipsoid(0.035, 0.055, 0.05, -0.12, 0.02, -0.01, matOf('glute-med')),
      ellipsoid(0.03, 0.05, 0.03, 0.075, -0.04, 0.07, matOf('hip-flexors')),
      ellipsoid(0.03, 0.05, 0.03, -0.075, -0.04, 0.07, matOf('hip-flexors')),
    ],
  );
  segment(
    (j) => [j.waist, j.chest, j.frontUp],
    [
      ellipsoid(0.15, 0.17, 0.1, 0, 0.13, 0, skin),
      ellipsoid(0.075, 0.062, 0.04, 0.07, 0.185, 0.08, matOf('chest')),
      ellipsoid(0.075, 0.062, 0.04, -0.07, 0.185, 0.08, matOf('chest')),
      ellipsoid(0.03, 0.06, 0.045, 0.135, 0.11, 0.03, matOf('serratus')),
      ellipsoid(0.03, 0.06, 0.045, -0.135, 0.11, 0.03, matOf('serratus')),
      ellipsoid(0.06, 0.11, 0.035, 0.085, 0.09, -0.068, matOf('lats')),
      ellipsoid(0.06, 0.11, 0.035, -0.085, 0.09, -0.068, matOf('lats')),
      ellipsoid(0.055, 0.08, 0.03, 0.045, 0.205, -0.082, matOf('upper-back')),
      ellipsoid(0.055, 0.08, 0.03, -0.045, 0.205, -0.082, matOf('upper-back')),
    ],
  );
  segment((j) => [j.chest, j.neck, j.frontUp], [limb(0.055, 0.05, LEN.neck + 0.02)]);
  segment((j) => [j.neck, j.head, j.frontUp], [ellipsoid(0.078, 0.11, 0.095, 0, LEN.head - 0.02, 0.01, skin)]);

  for (const s of ['L', 'R'] as const) {
    const out = s === 'L' ? 1 : -1;
    // Arms: "front" is the inside of the elbow.
    const armFront = (j: Joints): V3 => {
      const a = sub(j[`elbow${s}`], j[`shoulder${s}`]);
      const b = sub(j[`wrist${s}`], j[`elbow${s}`]);
      const n = cross(a, b);
      const l = Math.hypot(...n);
      return l < 0.004 ? j.frontUp : norm(cross(n, a));
    };
    segment(
      (j) => [j[`shoulder${s}`], j[`elbow${s}`], j.frontUp],
      [ellipsoid(0.05, 0.062, 0.035, 0, 0.03, 0.035, matOf('front-delts')), ellipsoid(0.04, 0.066, 0.05, out * 0.032, 0.03, 0, matOf('side-delts')), ellipsoid(0.05, 0.062, 0.035, 0, 0.03, -0.035, matOf('rear-delts'))],
    );
    segment((j) => [j[`shoulder${s}`], j[`elbow${s}`], armFront(j)], [ball(0.055), limb(0.046, 0.038, LEN.upperArm), ellipsoid(0.034, 0.085, 0.03, 0, 0.16, 0.026, matOf('biceps')), ellipsoid(0.037, 0.1, 0.032, 0, 0.14, -0.027, matOf('triceps'))]);
    segment((j) => [j[`elbow${s}`], j[`wrist${s}`], armFront(j)], [ball(0.039), limb(0.034, 0.024, LEN.foreArm), ellipsoid(0.037, 0.085, 0.037, 0, 0.08, 0, matOf('forearms'))]);
    segment((j) => [j[`wrist${s}`], j[`hand${s}`], j.frontUp], [ellipsoid(0.035, 0.055, 0.02, 0, LEN.hand / 2, 0, skin)]);

    // Legs: "front" is where the knee points.
    const legFront = (j: Joints): V3 => {
      const a = sub(j[`knee${s}`], j[`hip${s}`]);
      const b = sub(j[`ankle${s}`], j[`knee${s}`]);
      const n = cross(a, b);
      return Math.hypot(...n) < 0.006 ? j.frontLow : norm(cross(a, n));
    };
    const shinFront = (j: Joints): V3 => {
      const a = sub(j[`knee${s}`], j[`hip${s}`]);
      const b = sub(j[`ankle${s}`], j[`knee${s}`]);
      const n = cross(a, b);
      return Math.hypot(...n) < 0.006 ? j.frontLow : norm(cross(b, n));
    };
    segment(
      (j) => [j[`hip${s}`], j[`knee${s}`], legFront(j)],
      [
        ball(0.075),
        limb(0.074, 0.05, LEN.thigh),
        ellipsoid(0.058, 0.17, 0.042, 0, 0.2, 0.036, matOf('quads')),
        ellipsoid(0.052, 0.16, 0.038, 0, 0.23, -0.034, matOf('hamstrings')),
        ellipsoid(0.03, 0.12, 0.045, 0, 0.13, 0, matOf('adductors')).translateX(-out * 0.045),
      ],
    );
    segment((j) => [j[`knee${s}`], j[`ankle${s}`], shinFront(j)], [ball(0.053), limb(0.046, 0.031, LEN.shin), ellipsoid(0.044, 0.11, 0.04, 0, 0.12, -0.027, matOf('calves')), ellipsoid(0.02, 0.12, 0.018, 0, 0.15, 0.034, matOf('shins'))]);
    segment((j) => [j[`ankle${s}`], j[`toe${s}`], norm(sub(j[`ankle${s}`], j[`knee${s}`]))], [ball(0.036), ellipsoid(0.04, 0.115, 0.032, 0, 0.075, 0.012, skin)]);
  }

  // Equipment
  const held: { mesh: THREE.Object3D; update: (j: Joints) => void }[] = [];
  const cyl = (r: number, l: number, m: THREE.Material) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, seg), m);
    c.rotation.z = Math.PI / 2;
    return c;
  };
  const dumbbell = () => {
    const g = new THREE.Group();
    g.add(cyl(0.014, 0.17, steel));
    for (const x of [-0.085, 0.085]) {
      const w = cyl(0.045, 0.06, gear);
      w.position.x = x;
      g.add(w);
    }
    return g;
  };
  for (const p of motion.props) {
    if (p.kind === 'bar') {
      const b = cyl(0.016, p.width ?? 1.4, steel);
      b.position.set(0, p.y, p.z);
      stage.scene.add(b);
    } else if (p.kind === 'parallel') {
      for (const x of [-p.x, p.x]) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.6, seg), steel);
        b.rotation.x = Math.PI / 2;
        b.position.set(x, p.y, p.z);
        stage.scene.add(b);
        for (const z of [-0.26, 0.26]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, p.y, 8), gear);
          leg.position.set(x, p.y / 2, p.z + z);
          stage.scene.add(leg);
        }
      }
    } else if (p.kind === 'box') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(...p.size), gear);
      b.position.set(...p.at);
      stage.scene.add(b);
    } else if (p.kind === 'wall') {
      const w = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.9, 0.04), gear);
      w.position.set(0, 0.95, p.z - 0.02);
      stage.scene.add(w);
    } else if (p.kind === 'dumbbells') {
      for (const s of ['L', 'R'] as const) {
        const d = dumbbell();
        stage.scene.add(d);
        held.push({ mesh: d, update: (j) => d.position.copy(v(j[`wrist${s}`])).lerp(v(j[`hand${s}`]), 0.6) });
      }
    } else if (p.kind === 'barbell') {
      const g = new THREE.Group();
      g.add(cyl(0.014, 1.5, steel));
      for (const x of [-0.66, 0.66]) {
        const w = cyl(0.14, 0.05, gear);
        w.position.x = x;
        g.add(w);
      }
      stage.scene.add(g);
      held.push({ mesh: g, update: (j) => g.position.copy(v(j.handL).add(v(j.handR)).multiplyScalar(0.5)).lerp(v(j.wristL).add(v(j.wristR)).multiplyScalar(0.5), 0.4) });
    } else if (p.kind === 'goblet') {
      const g = dumbbell();
      g.rotation.z = Math.PI / 2;
      stage.scene.add(g);
      held.push({ mesh: g, update: (j) => g.position.copy(v(j.handL).add(v(j.handR)).multiplyScalar(0.5)) });
    }
  }

  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.7, 48), new THREE.MeshStandardMaterial({ color: '#101a30', roughness: 1, transparent: true, opacity: 0.75 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.005;
  stage.scene.add(floor);

  const m4 = new THREE.Matrix4();
  const pose = (j: Joints) => {
    for (const { group, at } of segments) {
      const [a, b, front] = at(j);
      const y = norm(sub(b, a));
      let x = cross(y, front);
      if (Math.hypot(...x) < 1e-3) x = cross(y, [0, 0, 1]);
      x = norm(x);
      const z = cross(x, y);
      m4.makeBasis(v(x), v(y), v(z));
      group.quaternion.setFromRotationMatrix(m4);
      group.position.set(a[0], a[1], a[2]);
    }
    for (const h of held) h.update(j);
  };

  let time = 0;
  let playing = false;
  let speed = 1;
  let phase = -1;
  const show = () => {
    const s = sample(motion, time);
    pose(solve(s.pose));
    if (s.phase !== phase) {
      phase = s.phase;
      onPhase(phase);
    }
  };
  const tick = (dt: number) => {
    if (!playing) return false;
    time += dt * speed;
    show();
    return true;
  };

  // Frame the whole movement once, so the camera does not jump.
  const box = new THREE.Box3();
  for (let i = 0; i < 24; i++) {
    const j = solve(sample(motion, (duration(motion) * i) / 24).pose);
    for (const p of [j.head, j.handL, j.handR, j.toeL, j.toeR, j.ankleL, j.ankleR, j.hip, j.elbowL, j.elbowR]) box.expandByPoint(v(p));
  }
  box.expandByScalar(0.08);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const reset = () => {
    stage.frame(sphere.center, sphere.radius);
    stage.look(motion.view, 12);
  };
  show();

  return {
    stage,
    setPlaying(on) {
      playing = on;
      stage.setTick(tick);
    },
    setSpeed(s) {
      speed = s;
    },
    toPhase(i) {
      time = phaseStart(motion, i);
      show();
      stage.invalidate();
    },
    reset,
    dispose: () => stage.dispose(),
  };
}
