import { ARM, LEG, LEN, TORSO, type Pose, type V3 } from './rig';

/**
 * Exercise animations: own keyframes on the shared rig (ADR-049). Only
 * movements that are described here are shown; every other exercise keeps its
 * written instructions and is marked as "noch ohne Animation".
 */
export interface Phase {
  name: string;
  pose: Pose;
  /** Seconds to get from this phase to the next. */
  sec: number;
  /** Seconds to stay in this phase first. */
  hold?: number;
}

export type Prop =
  | { kind: 'bar'; y: number; z: number; width?: number }
  | { kind: 'parallel'; y: number; z: number; x: number }
  | { kind: 'box'; at: V3; size: V3 }
  | { kind: 'wall'; z: number }
  /** Held in both hands. */
  | { kind: 'dumbbells' }
  | { kind: 'barbell' }
  | { kind: 'goblet' }
  | { kind: 'band' };

export interface Motion {
  id: string;
  name: string;
  exercises: readonly string[];
  phases: Phase[];
  props: Prop[];
  /** Contacts that must not move during the whole loop (checked by tests). */
  fixed: readonly ('hands' | 'feet')[];
  /** Camera azimuth in degrees; 0 = from the front, 90 = from the figure's left side. */
  view: number;
  hint: string;
}

const deg = (r: number) => (r * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;
const FLAT = 20;
const FLOOR_HAND = 0.04;
/** Slightly less than the full length: joints stay unlocked. */
const LEG_S = LEG * 0.995;
const ARM_S = ARM * 0.99;
const STAND = 0.08 + LEG_S;

type YZ = readonly [y: number, z: number];

interface Sym {
  hip: YZ;
  torso?: number;
  bend?: number;
  head?: number;
  twist?: number;
  lean?: number;
  /** World position of the left wrist (mirrored to the right). */
  hand?: V3;
  /** … or relative to the left shoulder. */
  reach?: V3;
  elbow?: V3;
  /** World position of the left ankle. */
  foot?: V3;
  /** … or relative to the left hip joint. */
  leg?: V3;
  knee?: V3;
  toe?: number;
}

const mir = (v: V3): V3 => [-v[0], v[1], v[2]];

/** Symmetric pose; `over` replaces single values for one-sided movements. */
function sym(s: Sym, over: Partial<Pose> = {}): Pose {
  const torso = s.torso ?? 0;
  const bend = s.bend ?? 0;
  const reach = s.reach ?? [0.05, -ARM_S, 0.02];
  const hand: V3 = s.hand ?? reach;
  const leg = s.leg;
  const foot: V3 = s.foot ?? (leg ? [LEN.hip + leg[0], s.hip[0] + leg[1], s.hip[1] + leg[2]] : [0.1, 0.08, 0]);
  const elbow = s.elbow ?? [0.3, 0, -1];
  const knee = s.knee ?? [0.15, 0, 1];
  return {
    hip: [0, s.hip[0], s.hip[1]],
    torso,
    bend,
    twist: s.twist ?? 0,
    lean: s.lean ?? 0,
    head: s.head ?? 0,
    free: s.hand === undefined,
    handL: hand,
    handR: mir(hand),
    elbowL: elbow,
    elbowR: mir(elbow),
    footL: foot,
    footR: mir(foot),
    kneeL: knee,
    kneeR: mir(knee),
    toeL: s.toe ?? FLAT,
    toeR: s.toe ?? FLAT,
    ...over,
  };
}

/** Straight body from the ankles to a given shoulder height, chest down. */
function line(shoulderY: number, ankle: YZ): { hip: YZ; torso: number; shoulderZ: number } {
  const L = LEG_S + TORSO;
  const s = (shoulderY - ankle[0]) / L;
  const c = Math.sqrt(1 - s * s);
  return { hip: [ankle[0] + LEG_S * s, ankle[1] + LEG_S * c], torso: 90 - deg(Math.asin(s)), shoulderZ: ankle[1] + L * c };
}
const ankleZFor = (shoulderY: number, ankleY: number) => -Math.sqrt((LEG_S + TORSO) ** 2 - (shoulderY - ankleY) ** 2);

/** Hip position between a fixed chest and fixed ankles (legs straight), upper solution. */
function hipBetween(chest: YZ, ankle: YZ): YZ {
  const dy = ankle[0] - chest[0];
  const dz = ankle[1] - chest[1];
  const d = Math.hypot(dy, dz);
  const a = (TORSO ** 2 - LEG_S ** 2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, TORSO ** 2 - a * a));
  const p: YZ = [chest[0] + (a * dy) / d, chest[1] + (a * dz) / d];
  const one: YZ = [p[0] + (h * dz) / d, p[1] - (h * dy) / d];
  const two: YZ = [p[0] - (h * dz) / d, p[1] + (h * dy) / d];
  return one[0] > two[0] ? one : two;
}
/** 0–360°, so upside-down poses blend the short way. */
const pitchTo = (hip: YZ, chest: YZ) => (deg(Math.atan2(chest[1] - hip[1], chest[0] - hip[0])) + 360) % 360;

/* ───────────── Pushing ───────────── */

interface PushOpts {
  hx?: number;
  handY?: number;
  ankleY?: number;
  low?: number;
  elbow?: V3;
}
function pushUp({ hx = 0.26, handY = FLOOR_HAND, ankleY = 0.165, low = 0.17, elbow = [0.7, 0.2, -1] }: PushOpts = {}): Phase[] {
  // Feet are placed so that the chest meets the hands at the bottom; the top is where the arms are straight.
  const az = 0.05 + ankleZFor(handY + low, ankleY);
  const reach = Math.sqrt((ARM * 0.995) ** 2 - (hx - LEN.shoulder) ** 2);
  let top = handY + low;
  while (Math.hypot(top + 0.002 - handY, line(top + 0.002, [ankleY, az]).shoulderZ) < reach) top += 0.002;
  const at = (sy: number) => {
    const l = line(sy, [ankleY, az]);
    return sym({ hip: l.hip, torso: l.torso, head: -8, hand: [hx, handY, 0], elbow, foot: [0.07, ankleY, az], knee: [0, -1, 0.2], toe: 82 });
  };
  return [
    { name: 'Startposition: Arme gestreckt, Körper in einer Linie', pose: at(top), sec: 1.6, hold: 0.3 },
    { name: 'Unten: Brust knapp über der Auflage', pose: at(handY + low), sec: 1.2, hold: 0.2 },
  ];
}

function kneePushUp(): Phase[] {
  const hx = 0.25;
  const top = FLOOR_HAND + Math.sqrt((ARM * 0.995) ** 2 - (hx - LEN.shoulder) ** 2);
  const L = LEN.thigh + TORSO;
  const ky = 0.06;
  const kz = -Math.sqrt(L ** 2 - (top - ky) ** 2);
  const at = (sy: number) => {
    const s = (sy - ky) / L;
    const c = Math.sqrt(1 - s * s);
    return sym({ hip: [ky + LEN.thigh * s, kz + LEN.thigh * c], torso: 90 - deg(Math.asin(s)), head: -8, hand: [hx, FLOOR_HAND, 0], elbow: [0.7, 0.2, -1], foot: [LEN.hip, ky + 0.2, kz - 0.369], knee: [0, -1, 0], toe: 200 });
  };
  return [
    { name: 'Startposition auf den Knien, Rumpf gespannt', pose: at(top), sec: 1.6, hold: 0.3 },
    { name: 'Unten: Brust knapp über dem Boden', pose: at(0.21), sec: 1.2, hold: 0.2 },
  ];
}

function pike(ankleY: number, ankleZ: number, low: YZ = [0.3, 0.0]): Phase[] {
  const hand: V3 = [0.24, FLOOR_HAND, 0];
  const at = (chest: YZ, head: number) => {
    const hip = hipBetween(chest, [ankleY, ankleZ]);
    return sym({ hip, torso: pitchTo(hip, chest), head, hand, elbow: [0.6, 0.3, -1], foot: [0.08, ankleY, ankleZ], knee: [0, 0, 1], toe: 80 });
  };
  return [
    { name: 'Hüfte hoch, Arme gestreckt', pose: at([0.52, -0.24], -10), sec: 1.7, hold: 0.3 },
    { name: 'Unten: Kopf nähert sich vor den Händen dem Boden', pose: at(low, -25), sec: 1.3, hold: 0.2 },
  ];
}

function handstand(low: number | null): Phase[] {
  const at = (sy: number) => sym({ hip: [sy + TORSO, 0], torso: 180, head: -12, hand: [0.22, FLOOR_HAND, 0.02], elbow: [0.5, 0, 1], leg: [-0.02, LEG_S, 0], knee: [0, 0, -1], toe: -80 });
  const top = FLOOR_HAND + ARM_S;
  if (low === null) return [{ name: 'Halten: Körper gestreckt, Schultern aktiv hochschieben', pose: at(top), sec: 1.5 }, { name: 'Ruhig weiteratmen', pose: at(top - 0.004), sec: 1.5 }];
  return [
    { name: 'Handstand, Arme gestreckt', pose: at(top), sec: 1.8, hold: 0.3 },
    { name: 'Kontrolliert absenken', pose: at(low), sec: 1.4, hold: 0.1 },
  ];
}

const dip = (): Phase[] => {
  const at = (cy: number, torso: number) => {
    const hip: YZ = [cy - TORSO * Math.cos(rad(torso)), -TORSO * Math.sin(rad(torso)) + (torso > 15 ? 0.07 : 0.02)];
    return sym({ hip, torso, hand: [0.25, 1.1, 0], elbow: [0.15, 0.2, -1], leg: [-0.03, -0.55, -0.38], knee: [0, -0.3, 1], toe: 110 });
  };
  return [
    { name: 'Stütz: Arme gestreckt, Schultern tief', pose: at(1.63, 8), sec: 1.6, hold: 0.3 },
    { name: 'Unten: Oberarme etwa parallel zum Boden, nicht tiefer', pose: at(1.4, 24), sec: 1.3, hold: 0.2 },
  ];
};

const benchDip = (): Phase[] => {
  const at = (cy: number, z: number) => sym({ hip: [cy - TORSO, z], hand: [0.2, 0.47, 0], elbow: [0.1, 0.1, -1], foot: [0.1, 0.08, 0.62], knee: [0, 1, 0.4], toe: -10 });
  return [
    { name: 'Hände auf der Kante, Arme gestreckt', pose: at(1.0, 0.1), sec: 1.5, hold: 0.3 },
    { name: 'Absenken, bis die Oberarme etwa waagerecht sind', pose: at(0.76, 0.13), sec: 1.3, hold: 0.2 },
  ];
};

/* ───────────── Pulling ───────────── */

const BAR = 2.2;
const GRIP = BAR - 0.06;
const hangLeg: V3 = [-0.02, -LEG_S * 0.995, 0.05];
function pullUp(hx: number, elbow: V3, topY = 2.0): Phase[] {
  const hang = GRIP - Math.sqrt((ARM * 0.985) ** 2 - (hx - LEN.shoulder) ** 2);
  return [
    { name: 'Aushang: Arme gestreckt, Schultern aktiv', pose: sym({ hip: [hang - TORSO, 0], hand: [hx, GRIP, 0], elbow, leg: hangLeg, toe: 60 }), sec: 1.4, hold: 0.4 },
    { name: 'Oben: Kinn über der Stange', pose: sym({ hip: [topY - TORSO * Math.cos(rad(14)), -0.03], torso: -14, head: 8, hand: [hx, GRIP, 0], elbow, leg: hangLeg, toe: 60 }), sec: 2, hold: 0.2 },
  ];
}
const hangPose = (leg: V3, torso = 0, knee: V3 = [0, 0, 1], toe = 60) => {
  const hang = GRIP - ARM * 0.98;
  return sym({ hip: [hang - TORSO * Math.cos(rad(torso)), -TORSO * Math.sin(rad(torso))], torso, hand: [0.21, GRIP, 0], elbow: [0.4, -0.2, 1], leg, knee, toe });
};

function row(): Phase[] {
  const barY = 0.98;
  const ankleY = 0.09;
  const L = LEG_S + TORSO;
  const lowY = barY - ARM * 0.985;
  const az = Math.sqrt(L * L - (lowY - ankleY) ** 2);
  const at = (sy: number) => {
    const s = (sy - ankleY) / L;
    const c = Math.sqrt(1 - s * s);
    return sym({ hip: [ankleY + LEG_S * s, az - LEG_S * c], torso: -(90 - deg(Math.asin(s))), head: 5, hand: [0.24, barY, 0], elbow: [0.45, -1, 0], foot: [0.08, ankleY, az], knee: [0, 1, 0], toe: -65 });
  };
  return [
    { name: 'Arme gestreckt, Körper in einer Linie', pose: at(lowY), sec: 1.3, hold: 0.3 },
    { name: 'Oben: Brust zur Stange, Schulterblätter zusammen', pose: at(barY - 0.16), sec: 1.6, hold: 0.3 },
  ];
}

const bentRow = (): Phase[] => {
  const base = { hip: [0.86, -0.18] as YZ, torso: 58, head: -20, foot: [0.11, 0.08, 0] as V3, elbow: [0.35, 0.2, -1] as V3 };
  return [
    { name: 'Hüfte gebeugt, Rücken gerade, Arme hängen', pose: sym({ ...base, reach: [0.04, -ARM_S, 0] }), sec: 1.2, hold: 0.2 },
    { name: 'Gewicht zum Bauch ziehen', pose: sym({ ...base, reach: [0.05, -0.27, -0.2] }), sec: 1.5, hold: 0.2 },
  ];
};

/* ───────────── Legs ───────────── */

const forwardArms: V3 = [0, -0.03, ARM_S * 0.98];
function squat(stance: number, arms: Partial<Sym>, low: YZ = [0.46, -0.27], lean = 36, knee: V3 = [0.35, 0, 1]): Phase[] {
  const legY = 0.08 + Math.sqrt(LEG_S ** 2 - (stance - LEN.hip) ** 2);
  const foot: V3 = [stance, 0.08, 0];
  return [
    { name: 'Aufrecht stehen, Füße etwa schulterbreit', pose: sym({ hip: [legY, -0.01], foot, knee, ...arms }), sec: 1.7, hold: 0.3 },
    { name: 'Unten: Rücken gerade, Knie zeigen in Richtung der Zehen', pose: sym({ hip: low, torso: lean, head: -18, foot, knee, ...arms }), sec: 1.3, hold: 0.2 },
  ];
}

const splitLow = (front: number, back: V3, hipY: number, hipZ: number, torso = 6, toe = 62): Pose =>
  sym({ hip: [hipY, hipZ], torso, reach: [0.05, -ARM_S, 0.02] }, { footL: [0.1, 0.08, front], footR: back, toeR: toe, kneeR: [-0.1, -0.6, 1] });
const standing = (over: Partial<Pose> = {}): Pose => sym({ hip: [STAND, 0] }, over);

const splitSquat = (back: V3, low: YZ, top: YZ, toe = 62): Phase[] => [
  { name: 'Schrittstellung, Oberkörper aufrecht', pose: splitLow(0.38, back, top[0], top[1], 3, toe), sec: 1.6, hold: 0.3 },
  { name: 'Unten: beide Knie gebeugt, vorderer Fuß flach', pose: splitLow(0.38, back, low[0], low[1], 10, toe), sec: 1.3, hold: 0.2 },
];

const lunge = (forward: boolean): Phase[] => {
  const step = 0.72;
  const front = forward ? step : 0;
  const back: V3 = [-0.1, 0.16, forward ? 0 : -step];
  const mid = front - step / 2;
  return [
    { name: 'Aufrecht stehen', pose: standing(), sec: 0.9, hold: 0.3 },
    { name: forward ? 'Kontrolliert nach vorn steigen' : 'Kontrolliert nach hinten steigen', pose: splitLow(front, back, 0.78, mid + 0.02, 5), sec: 0.9 },
    { name: 'Unten: hinteres Knie knapp über dem Boden', pose: splitLow(front, back, 0.5, mid + 0.03, 8), sec: 0.9, hold: 0.2 },
    { name: 'Mit dem vorderen Bein hochdrücken', pose: splitLow(front, back, 0.78, mid + 0.02, 5), sec: 0.9 },
  ];
};

const hinge = (loadZ: number): Phase[] => [
  { name: 'Aufrecht, Gewicht nah am Körper', pose: sym({ hip: [STAND - 0.005, 0], reach: [0.02, -ARM_S, 0.05] }), sec: 1.8, hold: 0.2 },
  { name: 'Hüfte weit nach hinten, Rücken gerade, Knie nur leicht gebeugt', pose: sym({ hip: [0.87, -0.25], torso: 68, head: -22, reach: [0.02, -ARM_S * 0.995, loadZ] }), sec: 1.4, hold: 0.2 },
];

function bridge(single: boolean, onBench: boolean): Phase[] {
  const shoulderY = onBench ? 0.45 : 0.1;
  const footZ = onBench ? 0.9 : 0.86;
  const at = (hipY: number, legUp: boolean) => {
    const dy = hipY - shoulderY;
    const hz = Math.sqrt(TORSO ** 2 - dy * dy);
    const torso = -deg(Math.atan2(hz, -dy));
    const hand: V3 = onBench ? [0.45, 0.5, -0.12] : [0.3, 0.05, 0.42];
    const base = sym({ hip: [hipY, hz], torso, head: 10 + deg(Math.asin(dy / TORSO)), hand, elbow: onBench ? [1, 0, -0.5] : [0.3, 1, 0], foot: [0.1, 0.08, footZ], knee: [0, 1, 0.3] });
    return legUp ? { ...base, footR: [-0.1, hipY + 0.42, hz + 0.72] as V3, kneeR: [0, 1, 0] as V3, toeR: -60 } : base;
  };
  return [
    { name: single ? 'Ein Fuß am Boden, das andere Bein gestreckt' : 'Füße hüftbreit, Fersen am Boden', pose: at(onBench ? 0.24 : 0.12, single), sec: 1.2, hold: 0.2 },
    { name: 'Hüfte heben, bis Schultern, Hüfte und Knie eine Linie bilden', pose: at(onBench ? 0.46 : 0.33, single), sec: 1.6, hold: 0.6 },
  ];
}

const calfRaise = (): Phase[] => [
  { name: 'Füße flach am Boden', pose: standing(), sec: 1, hold: 0.2 },
  { name: 'Fersen langsam heben', pose: sym({ hip: [STAND + 0.08, 0.03], foot: [0.1, 0.16, 0.03], toe: 57 }), sec: 1.6, hold: 0.5 },
];

/* ───────────── Core ───────────── */

function forearmPlank(knees: boolean): Phase[] {
  const sy = LEN.upperArm + 0.05;
  const hand: V3 = [0.16, 0.05, LEN.foreArm];
  let pose: (d: number) => Pose;
  if (knees) {
    const L = LEN.thigh + TORSO;
    const ky = 0.06;
    pose = (d) => {
      const s = (sy + d - ky) / L;
      const c = Math.sqrt(1 - s * s);
      const kz = -L * c;
      return sym({ hip: [ky + LEN.thigh * s, kz + LEN.thigh * c], torso: 90 - deg(Math.asin(s)), hand, elbow: [0, -1, -0.6], foot: [LEN.hip, ky + 0.06, kz - 0.415], knee: [0, -1, 0], toe: 190 });
    };
  } else {
    const az = ankleZFor(sy, 0.165);
    pose = (d) => {
      const l = line(sy + d, [0.165, az]);
      return sym({ hip: l.hip, torso: l.torso, hand, elbow: [0, -1, -0.6], foot: [0.07, 0.165, az], knee: [0, -1, 0.2], toe: 82 });
    };
  }
  return [{ name: 'Halten: Ellenbogen unter den Schultern, Bauch und Gesäß angespannt', pose: pose(0), sec: 1.6 }, { name: 'Ruhig weiteratmen', pose: pose(0.006), sec: 1.6 }];
}

const highPlank = (): Phase[] => {
  const p = pushUp()[0]!.pose;
  return [{ name: 'Halten: Hände unter den Schultern, Körper in einer Linie', pose: p, sec: 1.6 }, { name: 'Ruhig weiteratmen', pose: { ...p, head: p.head - 1.5 }, sec: 1.6 }];
};

const sidePlank = (): Phase[] => {
  // Lying on the left forearm: body line in the x/y plane.
  const sy = LEN.upperArm + 0.05 + LEN.shoulder;
  const at = (dip: number): Pose => {
    const L = LEG_S + TORSO;
    const s = (sy - 0.13) / L;
    const slope = deg(Math.asin(s));
    const c = Math.cos(rad(slope));
    const hip: V3 = [-(TORSO * c), sy - TORSO * s - dip, 0];
    return {
      ...sym({ hip: [hip[1], 0] }),
      hip,
      lean: 90 - slope - dip * 55,
      free: false,
      handL: [0.02 + LEN.shoulder * s, 0.05, LEN.foreArm * 0.98],
      elbowL: [0, -1, -0.5],
      handR: [0.03, sy + LEN.shoulder + 0.5, 0.02],
      elbowR: [-0.5, 0, -1],
      footL: [-(L * c) + 0.02, 0.06, 0],
      footR: [-(L * c) + 0.01, 0.2, 0],
      kneeL: [0, 0, 1],
      kneeR: [0, 0, 1],
      toeL: 5,
      toeR: 5,
    };
  };
  return [{ name: 'Halten: Ellenbogen unter der Schulter, Hüfte hoch', pose: at(0), sec: 1.6 }, { name: 'Ruhig weiteratmen', pose: at(0.006), sec: 1.6 }];
};

/** Lying on the back; the head points to −z. */
const supine = (o: { chestUp?: number; hipY?: number; hand: V3; elbow?: V3; leg: V3; knee?: V3; toe?: number; head?: number }): Pose =>
  sym({ hip: [o.hipY ?? 0.1, 0], torso: -90, bend: o.chestUp ?? 0, head: o.head ?? 10, hand: o.hand, elbow: o.elbow ?? [1, 0, 0], leg: o.leg, knee: o.knee ?? [0, 1, 0.2], toe: o.toe ?? -50 });

const hollow = (tuck: boolean): Phase[] => {
  const pose = (d: number) => supine({ chestUp: 26, head: 14, hand: tuck ? [0.2, 0.36 + d, 0.06] : [0.17, 0.52 + d, -0.92], elbow: tuck ? [1, 0.2, 0] : [1, 0, 0], leg: tuck ? [0, 0.36, 0.18] : [-0.05, 0.26 + d, 0.8], toe: tuck ? 5 : 25 });
  return [{ name: 'Halten: unterer Rücken bleibt fest am Boden', pose: pose(0), sec: 1.4 }, { name: 'Ruhig weiteratmen', pose: pose(0.012), sec: 1.4 }];
};

const crunch = (): Phase[] => {
  const at = (up: number, hand: V3) => supine({ chestUp: up, head: 12, hand, leg: [0.02, -0.02, 0.5], toe: FLAT, elbow: [1, 0.2, 0] });
  return [
    { name: 'Rücken am Boden, Hände an den Schläfen', pose: at(0, [0.17, 0.24, -0.72]), sec: 1.1, hold: 0.2 },
    { name: 'Schulterblätter heben, unterer Rücken bleibt liegen', pose: at(34, [0.17, 0.5, -0.6]), sec: 1.5, hold: 0.3 },
  ];
};

const legRaise = (): Phase[] => {
  const at = (a: number) => supine({ hand: [0.26, 0.05, -0.02], elbow: [1, 0.3, 0], leg: [-0.02, LEG_S * Math.sin(rad(a)), LEG_S * Math.cos(rad(a))], toe: -a - 35 });
  return [
    { name: 'Beine gestreckt knapp über dem Boden', pose: at(6), sec: 1.4, hold: 0.2 },
    { name: 'Beine heben, unterer Rücken bleibt am Boden', pose: at(84), sec: 2, hold: 0.1 },
  ];
};

const vUp = (): Phase[] => [
  { name: 'Gestreckt liegen, Arme über Kopf', pose: sym({ hip: [0.1, 0], torso: -90, head: 10, reach: [0, 0.03, -0.53], elbow: [1, 0, 0], leg: [-0.04, 0.02, 0.84], knee: [0, 1, 0.2], toe: 20 }), sec: 1, hold: 0.2 },
  { name: 'Oberkörper und Beine gleichzeitig heben', pose: sym({ hip: [0.11, 0], torso: -42, bend: 12, head: 8, reach: [0, 0.18, 0.49], elbow: [1, 0, 0], leg: [-0.04, 0.6, 0.59], knee: [0, 1, 0], toe: -20 }), sec: 1.4, hold: 0.2 },
];

const deadBug = (): Phase[] => {
  const base = supine({ hand: [0.2, 0.63, -0.5], elbow: [1, 0, 0], leg: [0, 0.42, 0.4], toe: 0 });
  return [
    { name: 'Arme und Knie über dem Körper', pose: base, sec: 1.5, hold: 0.3 },
    { name: 'Linken Arm und rechtes Bein strecken', pose: { ...base, handL: [0.2, 0.2, -1.02], footR: [-0.09, 0.2, 0.83], toeR: -40 }, sec: 1.5, hold: 0.2 },
    { name: 'Zurück zur Mitte', pose: base, sec: 1.5, hold: 0.1 },
    { name: 'Rechten Arm und linkes Bein strecken', pose: { ...base, handR: [-0.2, 0.2, -1.02], footL: [0.09, 0.2, 0.83], toeL: -40 }, sec: 1.5, hold: 0.2 },
  ];
};

/** On hands and knees. */
const quad = (over: Partial<Pose> = {}, bend = 0, torso = 85, kneeY = 0.06): Pose => {
  const hipY = kneeY + LEN.thigh;
  return { ...sym({ hip: [hipY, 0], torso, bend, head: -6, hand: [0.19, FLOOR_HAND, TORSO - 0.02], elbow: [0.3, 0, -1], foot: [LEN.hip, kneeY + 0.03, -0.415], knee: [0, -1, 0.3], toe: 185 }), ...over };
};
const birdDog = (): Phase[] => [
  { name: 'Vierfüßlerstand, Rücken gerade', pose: quad(), sec: 1.4, hold: 0.3 },
  { name: 'Linken Arm und rechtes Bein strecken', pose: quad({ handL: [0.19, 0.56, 1.0], footR: [-0.09, 0.5, -0.84], kneeR: [0, -1, 0], toeR: 170 }), sec: 1.4, hold: 0.5 },
  { name: 'Zurück zur Mitte', pose: quad(), sec: 1.4, hold: 0.1 },
  { name: 'Rechten Arm und linkes Bein strecken', pose: quad({ handR: [-0.19, 0.56, 1.0], footL: [0.09, 0.5, -0.84], kneeL: [0, -1, 0], toeL: 170 }), sec: 1.4, hold: 0.5 },
];
const catCow = (): Phase[] => [
  { name: 'Ausatmen: Rücken rund machen', pose: quad({ head: 45 }, 34, 66), sec: 2, hold: 0.3 },
  { name: 'Einatmen: Brust nach vorn, Rücken sanft strecken', pose: quad({ head: -30 }, -22, 97), sec: 2, hold: 0.3 },
];

const mountainClimber = (): Phase[] => {
  const p = pushUp()[0]!.pose;
  const inL: Partial<Pose> = { footL: [0.09, 0.24, -0.5], kneeL: [0.1, -0.4, 1], toeL: 60 };
  const inR: Partial<Pose> = { footR: [-0.09, 0.24, -0.5], kneeR: [-0.1, -0.4, 1], toeR: 60 };
  return [
    { name: 'Linkes Knie zur Brust', pose: { ...p, ...inL }, sec: 0.55, hold: 0.1 },
    { name: 'Rechtes Knie zur Brust', pose: { ...p, ...inR }, sec: 0.55, hold: 0.1 },
  ];
};

const superman = (): Phase[] => {
  const at = (u: number) => sym({ hip: [0.12, 0], torso: 90, bend: -u * 24, head: -10, hand: [0.2, 0.1 + u * 0.32, 0.99 - u * 0.04], elbow: [1, 0, 0], leg: [-0.02, u * 0.2, -0.82], knee: [0, -1, 0], toe: 170 });
  return [
    { name: 'Bauchlage, Arme nach vorn', pose: at(0), sec: 1.1, hold: 0.2 },
    { name: 'Halten: Arme, Brust und Beine leicht anheben', pose: at(1), sec: 1.4, hold: 1 },
  ];
};

const lSit = (tuck: boolean): Phase[] => {
  const cy = 0.12 + ARM_S;
  const at = (d: number) => sym({ hip: [cy + d - TORSO * Math.cos(rad(6)), -0.06], torso: 6, hand: [0.2, 0.12, 0], elbow: [0.4, 0, -1], leg: tuck ? [0, 0.05, 0.12] : [-0.02, 0.05, 0.84], knee: tuck ? [0, 1, 1] : [0, 1, 0], toe: tuck ? 40 : 15 });
  return [{ name: 'Halten: Schultern nach unten drücken, Arme gestreckt', pose: at(0), sec: 1.4 }, { name: 'Ruhig weiteratmen', pose: at(-0.005), sec: 1.4 }];
};

/* ───────────── Upper body with load, conditioning, mobility ───────────── */

const press = (): Phase[] => [
  { name: 'Gewicht auf Schulterhöhe, Rumpf fest', pose: sym({ hip: [STAND, 0], reach: [0.06, 0.06, 0.12], elbow: [0.4, -1, 0.3] }), sec: 1.3, hold: 0.2 },
  { name: 'Über Kopf strecken, nicht ins Hohlkreuz gehen', pose: sym({ hip: [STAND, 0], reach: [0.0, ARM_S, 0.02], elbow: [1, 0, 0.3] }), sec: 1.5, hold: 0.2 },
];
const curl = (): Phase[] => [
  { name: 'Arme gestreckt, Ellenbogen am Körper', pose: sym({ hip: [STAND, 0], reach: [0.04, -ARM_S * 0.99, 0.03] }), sec: 1.2, hold: 0.2 },
  { name: 'Beugen, Oberarme bleiben ruhig', pose: sym({ hip: [STAND, 0], reach: [0.04, -0.1, 0.15], elbow: [0.1, -1, 0] }), sec: 1.6, hold: 0.2 },
];
const raise = (side: boolean): Phase[] => [
  { name: 'Arme hängen leicht gebeugt', pose: sym({ hip: [STAND, 0], reach: [0.06, -ARM_S * 0.98, 0.05] }), sec: 1.4, hold: 0.2 },
  { name: 'Bis Schulterhöhe anheben, nicht höher', pose: sym({ hip: [STAND, 0], reach: side ? [ARM_S * 0.98, -0.02, 0.05] : [0, -0.02, ARM_S * 0.98], elbow: [0, -0.4, -1] }), sec: 1.8, hold: 0.2 },
];
const floorPress = (bench: boolean): Phase[] => {
  const y = bench ? 0.52 : 0.1;
  const legs = bench ? { foot: [0.2, 0.08, 0.36] as V3 } : { leg: [0.02, -0.02, 0.5] as V3 };
  const base = { hip: [y, 0] as YZ, torso: -90, head: 5, knee: [0.1, 1, 0.3] as V3, ...legs };
  return [
    { name: 'Arme gestreckt über der Brust', pose: sym({ ...base, reach: [0.0, ARM_S, 0.04] }), sec: 1.5, hold: 0.2 },
    { name: bench ? 'Absenken bis knapp über die Brust' : 'Absenken, bis die Oberarme den Boden berühren', pose: sym({ ...base, reach: bench ? [0.12, 0.2, 0.1] : [0.17, LEN.foreArm - 0.03, 0.14], elbow: [1, -0.6, 0.6] }), sec: 1.2, hold: 0.2 },
  ];
};
const jacks = (): Phase[] => {
  const side = sym({ hip: [0.9, 0], reach: [ARM_S * 0.97, 0, 0], elbow: [0, -1, -0.3], foot: [0.23, 0.12, 0] });
  return [
    { name: 'Füße zusammen, Arme unten', pose: sym({ hip: [STAND, 0], reach: [0.08, -ARM_S * 0.98, 0], elbow: [1, 0, -0.3] }), sec: 0.3, hold: 0.05 },
    { name: 'Beine öffnen, Arme seitlich nach oben', pose: side, sec: 0.3 },
    { name: 'Füße weit, Arme über Kopf', pose: sym({ hip: [0.86, 0], reach: [0.02, ARM_S * 0.98, 0.02], elbow: [1, 0, -0.2], foot: [0.36, 0.08, 0] }), sec: 0.3, hold: 0.05 },
    { name: 'Zurückspringen', pose: side, sec: 0.3 },
  ];
};
const highKnees = (amp: number, sec: number): Phase[] => {
  const arms = (l: boolean): Partial<Pose> => ({ free: false, handL: l ? [0.22, 1.02, -0.14] : [0.2, 1.24, 0.3], handR: l ? [-0.2, 1.24, 0.3] : [-0.22, 1.02, -0.14], elbowL: [0.2, -0.6, -1], elbowR: [-0.2, -0.6, -1] });
  const y = 0.08 + LEG_S;
  return [
    { name: 'Linkes Knie heben', pose: standing({ hip: [0, y, 0], footL: [0.1, 0.08 + amp, 0.12], toeL: 30, ...arms(true) }), sec, hold: 0.05 },
    { name: 'Rechtes Knie heben', pose: standing({ hip: [0, y, 0], footR: [-0.1, 0.08 + amp, 0.12], toeR: 30, ...arms(false) }), sec, hold: 0.05 },
  ];
};
const jumpSquat = (): Phase[] => {
  const [top, low] = squat(0.16, { reach: [0.06, -0.42, 0.3], elbow: [0.4, -0.5, -1] }) as [Phase, Phase];
  return [
    { ...low, name: 'In die Kniebeuge gehen', sec: 0.4, hold: 0.15 },
    { name: 'Explosiv abspringen', pose: sym({ hip: [1.13, 0], reach: [0.06, -ARM_S * 0.98, -0.05], leg: [0.02, -0.84, 0], toe: 65 }), sec: 0.35 },
    { ...top, name: 'Weich landen, Knie federn', sec: 0.8, hold: 0, pose: sym({ hip: [0.74, -0.14], torso: 20, foot: [0.16, 0.08, 0], knee: [0.35, 0, 1], reach: [0.06, -0.42, 0.3], elbow: [0.4, -0.5, -1] }) },
  ];
};
const cobra = (): Phase[] => [
  { name: 'Bauchlage, Hände neben der Brust', pose: sym({ hip: [0.12, 0], torso: 90, head: -5, hand: [0.24, FLOOR_HAND, 0.4], elbow: [0.4, 1, -1], leg: [-0.02, -0.02, -0.84], knee: [0, -1, 0], toe: 170 }), sec: 2, hold: 0.3 },
  { name: 'Brust sanft anheben, Becken bleibt am Boden', pose: sym({ hip: [0.12, 0], torso: 74, bend: -34, head: -12, hand: [0.24, FLOOR_HAND, 0.4], elbow: [0.4, 0.5, -1], leg: [-0.02, -0.02, -0.84], knee: [0, -1, 0], toe: 170 }), sec: 2.2, hold: 1.2 },
];
const childsPose = (): Phase[] => {
  const at = (d: number) => sym({ hip: [0.27 + d, -0.32], torso: 96, bend: 4, head: 6, hand: [0.18, FLOOR_HAND, 0.62], elbow: [1, 0.3, 0], foot: [0.09, 0.07, -0.42], knee: [0.3, -0.2, 1], toe: 185 });
  return [{ name: 'Gesäß Richtung Fersen, Arme lang nach vorn', pose: at(0), sec: 2 }, { name: 'Ruhig weiteratmen', pose: at(0.008), sec: 2 }];
};
const forwardFold = (): Phase[] => [
  { name: 'Aufrecht sitzen, Beine gestreckt', pose: sym({ hip: [0.1, 0], reach: [0.04, -0.3, 0.42], elbow: [0.6, -0.6, 0], leg: [-0.01, -0.01, LEG_S * 0.99], knee: [0, 1, 0], toe: -75 }), sec: 2, hold: 0.3 },
  { name: 'Aus der Hüfte nach vorn neigen, ohne zu reißen', pose: sym({ hip: [0.1, 0], torso: 42, bend: 22, head: 10, reach: [-0.05, -0.18, 0.44], elbow: [0.8, -0.4, 0], leg: [-0.01, -0.01, LEG_S * 0.99], knee: [0, 1, 0], toe: -75 }), sec: 2.2, hold: 1.2 },
];

const still = (pose: Pose, name: string): Phase[] => [{ name, pose, sec: 1.6 }, { name: 'Ruhig weiteratmen', pose: { ...pose, head: pose.head - 1.5 }, sec: 1.6 }];
const chestLoad: Partial<Sym> = { reach: [-0.12, -0.12, 0.17], elbow: [0.4, -1, 0] };
const armsFront: Partial<Sym> = { reach: forwardArms, elbow: [0.6, -0.4, 0] };

const def = (id: string, name: string, exercises: string[], phases: Phase[], o: { props?: Prop[]; fixed?: Motion['fixed']; view?: number; hint?: string } = {}): Motion => ({ id, name, exercises, phases, props: o.props ?? [], fixed: o.fixed ?? [], view: o.view ?? 65, hint: o.hint ?? '' });
const HF = ['hands', 'feet'] as const;
const bar: Prop[] = [{ kind: 'bar', y: BAR, z: 0 }];

export const MOTIONS: readonly Motion[] = [
  def('push-up', 'Liegestütz', ['push-up', 'pause-push-up', 'tempo-push-up'], pushUp(), { fixed: HF, hint: 'Ellenbogen zeigen schräg nach hinten, nicht gerade zur Seite.' }),
  def('push-up-close', 'Enger Liegestütz', ['close-grip-push-up'], pushUp({ hx: 0.17, elbow: [0.25, 0.2, -1] }), { fixed: HF, hint: 'Ellenbogen nah am Körper führen.' }),
  def('push-up-wide', 'Breiter Liegestütz', ['wide-push-up'], pushUp({ hx: 0.38, elbow: [1, 0.2, -0.7] }), { fixed: HF, hint: 'Nur so breit, dass die Schultern schmerzfrei bleiben.' }),
  def('push-up-incline', 'Liegestütz erhöht', ['incline-push-up'], pushUp({ handY: 0.44 }), { fixed: HF, props: [{ kind: 'box', at: [0, 0.2, 0.08], size: [0.9, 0.4, 0.4] }], hint: 'Je höher die Hände, desto leichter.' }),
  def('push-up-incline-high', 'Liegestütz hoch erhöht', ['incline-push-up-high'], pushUp({ handY: 0.84 }), { fixed: HF, props: [{ kind: 'box', at: [0, 0.4, 0.08], size: [0.9, 0.8, 0.4] }], hint: 'Guter Einstieg vor dem normalen Liegestütz.' }),
  def('push-up-decline', 'Liegestütz mit erhöhten Füßen', ['decline-push-up'], pushUp({ ankleY: 0.52 }), { fixed: HF, props: [{ kind: 'box', at: [0, 0.17, -1.42], size: [0.7, 0.34, 0.4] }], hint: 'Rumpf besonders fest halten.' }),
  def('push-up-knee', 'Liegestütz auf den Knien', ['knee-push-up'], kneePushUp(), { fixed: HF, hint: 'Hüfte nicht abknicken – gerade Linie bis zum Knie.' }),
  def('pike-push-up', 'Pike Push-up', ['pike-push-up'], pike(0.165, -0.84), { fixed: HF, hint: 'Der Kopf bewegt sich vor die Hände, nicht senkrecht nach unten.' }),
  def('pike-push-up-elevated', 'Pike Push-up mit erhöhten Füßen', ['elevated-pike-push-up'], pike(0.58, -0.86, [0.35, -0.04]), { fixed: HF, props: [{ kind: 'box', at: [0, 0.2, -0.9], size: [0.7, 0.4, 0.36] }], hint: 'Erst beginnen, wenn der normale Pike Push-up sauber klappt.' }),
  def('handstand-hold', 'Handstand halten', ['freestanding-handstand', 'chest-to-wall-handstand', 'back-to-wall-handstand'], handstand(null), { fixed: ['hands'], hint: 'Vereinfacht ohne Wand gezeigt. Lerne ihn zuerst an der Wand.' }),
  def('handstand-push-up', 'Handstand-Liegestütz', ['wall-hspu', 'wall-hspu-negative'], handstand(0.36), { fixed: ['hands'], hint: 'Vereinfacht ohne Wand gezeigt. Nur an der Wand und mit Erfahrung üben.' }),
  def('dip', 'Dip am Barren', ['parallel-bar-dip', 'dip-negative'], dip(), { fixed: ['hands'], props: [{ kind: 'parallel', y: 1.06, z: 0, x: 0.25 }], hint: 'Nicht tiefer gehen, als es für die Schultern angenehm ist.' }),
  def('bench-dip', 'Dip an der Bank', ['bench-dip'], benchDip(), { fixed: HF, props: [{ kind: 'box', at: [0, 0.22, -0.1], size: [0.9, 0.44, 0.3] }], hint: 'Rücken nah an der Kante halten.' }),

  def('pull-up', 'Klimmzug', ['pull-up', 'pause-pull-up', 'negative-pull-up', 'band-assisted-pull-up'], pullUp(0.27, [0.6, -1, 0.15]), { fixed: ['hands'], props: bar, view: 130, hint: 'Aus dem aktiven Hang starten, ohne Schwung.' }),
  def('pull-up-wide', 'Weiter Klimmzug', ['wide-pull-up'], pullUp(0.4, [1, -1, 0.1], 1.97), { fixed: ['hands'], props: bar, view: 150, hint: 'Ellenbogen zeigen nach außen unten.' }),
  def('chin-up', 'Klimmzug im Untergriff', ['chin-up'], pullUp(0.17, [0.1, -1, 0.5]), { fixed: ['hands'], props: bar, view: 110, hint: 'Handflächen zeigen zu dir.' }),
  def('dead-hang', 'Hängen', ['dead-hang', 'active-hang'], still(hangPose(hangLeg), 'Halten: Schultern leicht nach unten ziehen'), { fixed: ['hands'], props: bar, hint: 'Rechtzeitig absteigen, bevor der Griff aufgeht.' }),
  def('hanging-knee-raise', 'Knieheben im Hang', ['hanging-knee-raise'], [
    { name: 'Ruhig hängen', pose: hangPose(hangLeg), sec: 1, hold: 0.2 },
    { name: 'Knie zur Brust ziehen, Becken einrollen', pose: hangPose([0, 0.0, 0.2], -10, [0, 0.6, 1], 30), sec: 1.5, hold: 0.2 },
  ], { fixed: ['hands'], props: bar, hint: 'Ohne Schwung arbeiten.' }),
  def('hanging-leg-raise', 'Beinheben im Hang', ['hanging-leg-raise'], [
    { name: 'Ruhig hängen', pose: hangPose(hangLeg), sec: 1.2, hold: 0.2 },
    { name: 'Gestreckte Beine bis etwa Hüfthöhe heben', pose: hangPose([-0.02, 0.05, 0.84], -10, [0, 1, 0.2], 10), sec: 1.8, hold: 0.2 },
  ], { fixed: ['hands'], props: bar, hint: 'Langsam ablassen, nicht pendeln.' }),
  def('inverted-row', 'Rudern im Hang', ['inverted-row', 'table-row'], row(), { fixed: HF, props: [{ kind: 'bar', y: 1.02, z: 0 }], hint: 'Gesäß anspannen, Hüfte nicht durchhängen lassen.' }),
  def('bent-over-row', 'Vorgebeugtes Rudern', ['db-bent-over-row'], bentRow(), { fixed: ['feet'], props: [{ kind: 'dumbbells' }], hint: 'Rücken bleibt gerade und ruhig.' }),
  def('barbell-row', 'Langhantelrudern', ['barbell-row'], bentRow(), { fixed: ['feet'], props: [{ kind: 'barbell' }], hint: 'Rücken bleibt gerade und ruhig.' }),

  def('squat', 'Kniebeuge', ['bodyweight-squat', 'pause-squat', 'tempo-squat'], squat(0.15, armsFront), { fixed: ['feet'], hint: 'Fersen bleiben am Boden.' }),
  def('squat-sumo', 'Sumo-Kniebeuge', ['sumo-squat'], squat(0.3, { reach: [-0.12, -0.2, 0.24], elbow: [1, -0.5, 0] }, [0.5, -0.12], 16, [1, 0, 0.7]), { fixed: ['feet'], view: 30, hint: 'Knie folgen der Richtung der Zehen.' }),
  def('squat-goblet', 'Goblet Squat', ['goblet-squat'], squat(0.17, chestLoad, [0.44, -0.24], 26), { fixed: ['feet'], props: [{ kind: 'goblet' }], hint: 'Gewicht nah an der Brust halten.' }),
  def('squat-jump', 'Sprungkniebeuge', ['jump-squat'], jumpSquat(), { hint: 'Leise und weich landen.' }),
  def('deep-squat-hold', 'Tiefe Hocke halten', ['deep-squat-hold'], still(squat(0.17, { reach: [-0.12, -0.18, 0.24], elbow: [1, -0.6, 0] }, [0.3, -0.24], 28)[1]!.pose, 'Halten: Fersen am Boden, Brust aufrecht'), { fixed: ['feet'], hint: 'Bei Bedarf an etwas Stabilem festhalten.' }),
  def('wall-sit', 'Wandsitz', ['wall-sit'], still(sym({ hip: [0.5, 0], reach: [0.0, -0.36, 0.34], elbow: [0.5, -0.5, -0.5], foot: [0.1, 0.08, 0.43] }), 'Halten: Knie etwa im rechten Winkel, Rücken an der Wand'), { fixed: ['feet'], props: [{ kind: 'wall', z: -0.13 }], hint: 'Abbrechen, wenn die Knie schmerzen.' }),
  def('split-squat', 'Split Squat', ['split-squat'], splitSquat([-0.1, 0.16, -0.38], [0.5, 0.02], [0.82, 0]), { fixed: ['feet'], hint: 'Danach die Seite wechseln.' }),
  def('bulgarian-split-squat', 'Bulgarian Split Squat', ['bulgarian-split-squat'], splitSquat([-0.1, 0.52, -0.42], [0.52, 0.06], [0.84, 0.06], 170), { fixed: ['feet'], props: [{ kind: 'box', at: [0, 0.22, -0.5], size: [0.7, 0.44, 0.34] }], hint: 'Danach die Seite wechseln.' }),
  def('reverse-lunge', 'Ausfallschritt rückwärts', ['reverse-lunge'], lunge(false), { hint: 'Danach die Seite wechseln.' }),
  def('forward-lunge', 'Ausfallschritt vorwärts', ['forward-lunge'], lunge(true), { hint: 'Leise aufsetzen. Danach die Seite wechseln.' }),
  def('hip-hinge', 'Hüftbeugung', ['hip-hinge-drill'], hinge(0), { fixed: ['feet'], hint: 'Die Bewegung kommt aus der Hüfte, nicht aus dem Rücken.' }),
  def('rdl', 'Rumänisches Kreuzheben', ['db-rdl'], hinge(-0.03), { fixed: ['feet'], props: [{ kind: 'dumbbells' }], hint: 'Gewichte nah an den Beinen führen.' }),
  def('glute-bridge', 'Glute Bridge', ['glute-bridge'], bridge(false, false), { hint: 'Oben das Gesäß anspannen, nicht ins Hohlkreuz drücken.' }),
  def('single-leg-glute-bridge', 'Einbeinige Glute Bridge', ['single-leg-glute-bridge'], bridge(true, false), { hint: 'Becken gerade halten. Danach die Seite wechseln.' }),
  def('hip-thrust', 'Hip Thrust', ['hip-thrust'], bridge(false, true), { props: [{ kind: 'box', at: [0, 0.2, -0.17], size: [1.1, 0.4, 0.34] }], hint: 'Schulterblätter liegen auf der Kante auf.' }),
  def('calf-raise', 'Wadenheben', ['calf-raise'], calfRaise(), { hint: 'Langsam absenken.' }),

  def('plank', 'Unterarmstütz', ['plank', 'rkc-plank'], forearmPlank(false), { fixed: HF, hint: 'Hüfte weder durchhängen lassen noch hochstrecken.' }),
  def('knee-plank', 'Unterarmstütz auf den Knien', ['knee-plank'], forearmPlank(true), { fixed: ['hands'], hint: 'Gerade Linie von Schulter bis Knie.' }),
  def('high-plank', 'Hoher Stütz', ['high-plank'], highPlank(), { fixed: HF, hint: 'Hände fest in den Boden drücken.' }),
  def('side-plank', 'Seitstütz', ['side-plank'], sidePlank(), { view: 20, hint: 'Danach die Seite wechseln.' }),
  def('hollow-hold', 'Hollow Hold', ['hollow-hold'], hollow(false), { hint: 'Hebt sich der untere Rücken, die Beine höher nehmen.' }),
  def('tuck-hollow-hold', 'Hollow Hold gehockt', ['tuck-hollow-hold'], hollow(true), { hint: 'Leichtere Variante mit angezogenen Knien.' }),
  def('crunch', 'Crunch', ['crunch'], crunch(), { fixed: ['feet'], hint: 'Nicht am Kopf ziehen.' }),
  def('lying-leg-raise', 'Beinheben im Liegen', ['lying-leg-raise'], legRaise(), { fixed: ['hands'], hint: 'Nur so tief, wie der untere Rücken am Boden bleibt.' }),
  def('v-up', 'V-Up', ['v-up'], vUp(), { hint: 'Kontrolliert ablegen.' }),
  def('dead-bug', 'Dead Bug', ['dead-bug'], deadBug(), { hint: 'Unterer Rücken bleibt die ganze Zeit am Boden.' }),
  def('bird-dog', 'Bird Dog', ['bird-dog'], birdDog(), { hint: 'Becken gerade halten.' }),
  def('mountain-climber', 'Mountain Climber', ['mountain-climber', 'mountain-climber-slow'], mountainClimber(), { fixed: ['hands'], hint: 'Hüfte tief halten, Schultern über den Händen.' }),
  def('superman', 'Superman Hold', ['superman-hold'], superman(), { hint: 'Nur leicht anheben, Nacken lang.' }),
  def('l-sit', 'L-Sit', ['l-sit'], lSit(false), { fixed: ['hands'], props: [{ kind: 'parallel', y: 0.08, z: 0, x: 0.2 }], hint: 'Erst die gehockte Variante sicher halten.' }),
  def('tuck-l-sit', 'L-Sit gehockt', ['tuck-l-sit'], lSit(true), { fixed: ['hands'], props: [{ kind: 'parallel', y: 0.08, z: 0, x: 0.2 }], hint: 'Schultern weg von den Ohren.' }),

  def('overhead-press', 'Schulterdrücken', ['db-shoulder-press'], press(), { fixed: ['feet'], props: [{ kind: 'dumbbells' }], hint: 'Gesäß und Bauch anspannen.' }),
  def('barbell-press', 'Langhantel-Schulterdrücken', ['barbell-overhead-press'], press(), { fixed: ['feet'], props: [{ kind: 'barbell' }], hint: 'Gesäß und Bauch anspannen.' }),
  def('curl', 'Bizepscurl', ['db-curl'], curl(), { fixed: ['feet'], props: [{ kind: 'dumbbells' }], hint: 'Ohne Schwung aus dem Rücken.' }),
  def('lateral-raise', 'Seitheben', ['db-lateral-raise'], raise(true), { fixed: ['feet'], props: [{ kind: 'dumbbells' }], view: 20, hint: 'Leichtes Gewicht genügt.' }),
  def('front-raise', 'Frontheben', ['db-front-raise'], raise(false), { fixed: ['feet'], props: [{ kind: 'dumbbells' }], hint: 'Leichtes Gewicht genügt.' }),
  def('floor-press', 'Bankdrücken am Boden', ['db-floor-press'], floorPress(false), { props: [{ kind: 'dumbbells' }], hint: 'Oberarme sanft aufsetzen.' }),
  def('bench-press', 'Bankdrücken mit Kurzhanteln', ['db-bench-press'], floorPress(true), { fixed: ['feet'], props: [{ kind: 'dumbbells' }, { kind: 'box', at: [0, 0.2, -0.32], size: [0.32, 0.4, 1.2] }], hint: 'Schulterblätter zusammen, Füße fest am Boden.' }),

  def('jumping-jacks', 'Hampelmann', ['jumping-jacks'], jacks(), { view: 15, hint: 'Weich auf den Vorfüßen landen.' }),
  def('high-knees', 'Kniehebelauf', ['high-knees'], highKnees(0.42, 0.35), { hint: 'Aufrecht bleiben.' }),
  def('marching', 'Marschieren auf der Stelle', ['marching-in-place'], highKnees(0.3, 0.6), { hint: 'Ruhiges Tempo zum Aufwärmen.' }),
  def('cat-cow', 'Katze-Kuh', ['cat-cow'], catCow(), { hint: 'Langsam mit der Atmung bewegen.' }),
  def('cobra', 'Kobra', ['cobra-stretch'], cobra(), { fixed: ['hands'], hint: 'Nur so hoch, wie es im Rücken angenehm ist.' }),
  def('childs-pose', 'Kindhaltung', ['childs-pose'], childsPose(), { fixed: HF, hint: 'Entspannt in den Bauch atmen.' }),
  def('seated-forward-fold', 'Vorbeuge im Sitzen', ['seated-forward-fold'], forwardFold(), { hint: 'Dehnung darf ziehen, nicht schmerzen.' }),
];

const BY_EXERCISE = new Map(MOTIONS.flatMap((m) => m.exercises.map((e) => [e, m] as const)));
export const motionForExercise = (exerciseId: string): Motion | null => BY_EXERCISE.get(exerciseId) ?? null;
export const motionById = (id: string) => MOTIONS.find((m) => m.id === id) ?? null;
export const animatedExerciseIds = () => [...BY_EXERCISE.keys()];
