/**
 * One rig for all exercise animations (ADR-049). A pose describes where hips,
 * hands and feet are; elbows and knees follow by inverse kinematics, so limbs
 * never change length and contact points stay put. Pure maths, no Three.js.
 *
 * Axes: x = left/right (+ = left side of the figure), y = up, z = forward.
 * Units: metres for a neutral figure – not the user's body.
 */
export type V3 = readonly [number, number, number];

export const LEN = { hip: 0.09, shoulder: 0.18, spine: 0.24, chest: 0.26, neck: 0.09, head: 0.13, upperArm: 0.29, foreArm: 0.26, hand: 0.09, thigh: 0.43, shin: 0.42, foot: 0.17 } as const;
export const ARM = LEN.upperArm + LEN.foreArm;
export const LEG = LEN.thigh + LEN.shin;
export const TORSO = LEN.spine + LEN.chest;

export interface Pose {
  /** Pelvis centre. */
  hip: V3;
  /** Pitch of the lower torso: 0 upright, 90 chest down, -90 lying on the back, 180 upside down. */
  torso: number;
  /** Extra pitch of the upper torso (rounding +, arching −). */
  bend: number;
  /** Rotation about the body's long axis in degrees (+ = chest to the left). */
  twist: number;
  /** Side lean in degrees (+ = to the left). */
  lean: number;
  /** Extra pitch of the head. */
  head: number;
  /** true: hands are offsets from their shoulder (free arms); false: fixed points in space (contacts). */
  free: boolean;
  /** Wrist targets, left and right. */
  handL: V3;
  handR: V3;
  /** Directions the elbows point to. */
  elbowL: V3;
  elbowR: V3;
  /** Ankle targets. */
  footL: V3;
  footR: V3;
  kneeL: V3;
  kneeR: V3;
  /** Foot direction in the side plane: 20 = flat on the floor, 90 = down, -90 = up, 180 = backwards. */
  toeL: number;
  toeR: number;
}

export interface Joints {
  hip: V3;
  waist: V3;
  chest: V3;
  neck: V3;
  head: V3;
  hipL: V3;
  hipR: V3;
  shoulderL: V3;
  shoulderR: V3;
  elbowL: V3;
  elbowR: V3;
  wristL: V3;
  wristR: V3;
  handL: V3;
  handR: V3;
  kneeL: V3;
  kneeR: V3;
  ankleL: V3;
  ankleR: V3;
  toeL: V3;
  toeR: V3;
  /** Chest direction ("front") of lower and upper torso. */
  frontLow: V3;
  frontUp: V3;
  /** Left direction of the torso. */
  side: V3;
  /** Largest distance between a target and what the limb can reach. */
  miss: number;
}

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V3): V3 => {
  const l = len(a);
  return l < 1e-9 ? [0, 1, 0] : mul(a, 1 / l);
};
const rad = (d: number) => (d * Math.PI) / 180;

/** Rotates v about the unit axis k (Rodrigues). */
export function rotate(v: V3, k: V3, deg: number): V3 {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c)));
}

/** Angle at b in degrees. */
export function angleAt(a: V3, b: V3, c: V3): number {
  const u = norm(sub(a, b));
  const w = norm(sub(c, b));
  return (Math.acos(Math.max(-1, Math.min(1, dot(u, w)))) * 180) / Math.PI;
}

/** Two-bone IK: returns the middle joint, the reached end and the miss. */
export function ik(root: V3, target: V3, l1: number, l2: number, pole: V3): { mid: V3; end: V3; miss: number } {
  const d = sub(target, root);
  const dist = len(d);
  const dir = norm(d);
  const reach = Math.max(Math.abs(l1 - l2) + 1e-4, Math.min(l1 + l2 - 1e-4, dist));
  const end = add(root, mul(dir, reach));
  const along = (l1 * l1 - l2 * l2 + reach * reach) / (2 * reach);
  const h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  let p = sub(pole, mul(dir, dot(pole, dir)));
  if (len(p) < 1e-4) p = Math.abs(dir[1]) < 0.9 ? cross(dir, [0, 1, 0]) : cross(dir, [1, 0, 0]);
  return { mid: add(add(root, mul(dir, along)), mul(norm(p), h)), end, miss: Math.abs(dist - reach) };
}

/** Shoulder positions without lean and twist – the reference of free hands. */
function shoulderBase(p: Pose): V3 {
  const up = (d: number): V3 => [0, Math.cos(rad(d)), Math.sin(rad(d))];
  return add(add(p.hip, mul(up(p.torso), LEN.spine)), mul(up(p.torso + p.bend), LEN.chest));
}
function handTargets(p: Pose): [V3, V3] {
  if (!p.free) return [p.handL, p.handR];
  const c = shoulderBase(p);
  return [add(add(c, [LEN.shoulder, 0, 0]), p.handL), add(add(c, [-LEN.shoulder, 0, 0]), p.handR)];
}

export function solve(p: Pose): Joints {
  // Basis of the torso: up (long axis), front, side.
  const turn = (v: V3, pitch: number) => rotate(v, [1, 0, 0], pitch);
  const lean = (v: V3) => rotate(v, [0, 0, 1], -p.lean);
  const upLow = lean(turn([0, 1, 0], p.torso));
  const upHigh = lean(turn([0, 1, 0], p.torso + p.bend));
  const tw = (v: V3, up: V3, f: number) => rotate(v, up, p.twist * f);
  const frontLow = tw(lean(turn([0, 0, 1], p.torso)), upLow, 1);
  const frontUp = tw(lean(turn([0, 0, 1], p.torso + p.bend)), upHigh, 1);
  const sideLow = cross(upLow, frontLow);
  const side = cross(upHigh, frontUp);
  const waist = add(p.hip, mul(upLow, LEN.spine));
  const chest = add(waist, mul(upHigh, LEN.chest));
  const upHead = norm(rotate(upHigh, side, p.head));
  const neck = add(chest, mul(upHead, LEN.neck));
  const head = add(neck, mul(upHead, LEN.head));
  const hipL = add(p.hip, mul(sideLow, LEN.hip));
  const hipR = add(p.hip, mul(sideLow, -LEN.hip));
  const shoulderL = add(chest, mul(side, LEN.shoulder));
  const shoulderR = add(chest, mul(side, -LEN.shoulder));
  const [targetL, targetR] = handTargets(p);
  const aL = ik(shoulderL, targetL, LEN.upperArm, LEN.foreArm, p.elbowL);
  const aR = ik(shoulderR, targetR, LEN.upperArm, LEN.foreArm, p.elbowR);
  const lL = ik(hipL, p.footL, LEN.thigh, LEN.shin, p.kneeL);
  const lR = ik(hipR, p.footR, LEN.thigh, LEN.shin, p.kneeR);
  const hand = (elbow: V3, wrist: V3): V3 => {
    const d = norm(sub(wrist, elbow));
    // On the floor the palm lies flat and points forward.
    return wrist[1] < 0.07 && d[1] < -0.3 ? add(wrist, [0, -0.01, LEN.hand]) : add(wrist, mul(d, LEN.hand));
  };
  const toe = (ankle: V3, pitch: number): V3 => add(ankle, mul([0, -Math.sin(rad(pitch)), Math.cos(rad(pitch))], LEN.foot));
  return {
    hip: p.hip,
    waist,
    chest,
    neck,
    head,
    hipL,
    hipR,
    shoulderL,
    shoulderR,
    elbowL: aL.mid,
    elbowR: aR.mid,
    wristL: aL.end,
    wristR: aR.end,
    handL: hand(aL.mid, aL.end),
    handR: hand(aR.mid, aR.end),
    kneeL: lL.mid,
    kneeR: lR.mid,
    ankleL: lL.end,
    ankleR: lR.end,
    toeL: toe(lL.end, p.toeL),
    toeR: toe(lR.end, p.toeR),
    frontLow,
    frontUp,
    side,
    miss: Math.max(aL.miss, aR.miss, lL.miss, lR.miss),
  };
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

export function blend(from: Pose, to: Pose, t: number): Pose {
  let a = from;
  let b = to;
  if (a.free !== b.free) {
    const world = (p: Pose): Pose => {
      const [handL, handR] = handTargets(p);
      return { ...p, free: false, handL, handR };
    };
    a = world(a);
    b = world(b);
  }
  return {
    free: a.free,
    hip: mix3(a.hip, b.hip, t),
    torso: mix(a.torso, b.torso, t),
    bend: mix(a.bend, b.bend, t),
    twist: mix(a.twist, b.twist, t),
    lean: mix(a.lean, b.lean, t),
    head: mix(a.head, b.head, t),
    handL: mix3(a.handL, b.handL, t),
    handR: mix3(a.handR, b.handR, t),
    elbowL: mix3(a.elbowL, b.elbowL, t),
    elbowR: mix3(a.elbowR, b.elbowR, t),
    footL: mix3(a.footL, b.footL, t),
    footR: mix3(a.footR, b.footR, t),
    kneeL: mix3(a.kneeL, b.kneeL, t),
    kneeR: mix3(a.kneeR, b.kneeR, t),
    toeL: mix(a.toeL, b.toeL, t),
    toeR: mix(a.toeR, b.toeR, t),
  };
}

/** Smooth start and stop between two phases. */
export const ease = (t: number) => t * t * (3 - 2 * t);
