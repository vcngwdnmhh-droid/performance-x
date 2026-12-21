import type { Rep, TechniqueExercise } from '@/validation/bodylab';

/**
 * Technique analysis from 2D body landmarks (ADR-050). One camera gives
 * estimates, no exact 3D measurement: every value carries a visibility
 * quality, and with poor visibility nothing is counted or judged.
 * Pure and incremental – works for live camera and imported videos.
 */
export interface Landmark {
  x: number;
  y: number;
  /** Visibility 0–1. */
  v: number;
}

/** MediaPipe Pose indices, [left, right]. */
export const LM = { shoulder: [11, 12], elbow: [13, 14], wrist: [15, 16], hip: [23, 24], knee: [25, 26], ankle: [27, 28] } as const;
type Joint = keyof typeof LM;

export const GOOD = 0.65;
/** Below this visibility nothing is counted. */
export const MIN_QUALITY = 0.5;

export function angle(a: Landmark, b: Landmark, c: Landmark, aspect: number): number {
  const u = [(a.x - b.x) * aspect, a.y - b.y] as const;
  const w = [(c.x - b.x) * aspect, c.y - b.y] as const;
  const l = Math.hypot(...u) * Math.hypot(...w);
  if (l < 1e-9) return 180;
  return (Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1]) / l))) * 180) / Math.PI;
}

interface Config {
  need: readonly Joint[];
  /** Angle that opens and closes during a repetition. */
  signal: 'elbow' | 'knee';
  open: number;
  closed: number;
  /** Is the body in the position of this exercise at all? */
  valid: (m: Metrics) => boolean;
  position: string;
}

export interface Metrics {
  side: 0 | 1;
  quality: number;
  elbow: number;
  knee: number;
  /** Shoulder–hip–ankle (180 = straight line). */
  line: number;
  /** Shoulder–hip–knee. */
  hip: number;
  /** Torso against the vertical: 0 upright, 90 horizontal, 180 upside down. */
  tilt: number;
  /** Hip above (+) or below (−) the line shoulder–ankle, in torso lengths. */
  sag: number;
  wristsAboveShoulders: boolean;
  /** Shoulder width relative to torso length: small = seen from the side. */
  frontal: number;
}

export const CONFIG: Record<Exclude<TechniqueExercise, 'plank'>, Config> = {
  'push-up': { need: ['shoulder', 'elbow', 'wrist', 'hip', 'ankle'], signal: 'elbow', open: 150, closed: 105, valid: (m) => m.tilt > 50 && m.tilt < 125, position: 'Liegestützposition, von der Seite gefilmt' },
  squat: { need: ['shoulder', 'hip', 'knee', 'ankle'], signal: 'knee', open: 155, closed: 115, valid: (m) => m.tilt < 65, position: 'aufrecht stehen, ganzer Körper im Bild, von der Seite gefilmt' },
  'pull-up': { need: ['shoulder', 'elbow', 'wrist', 'hip'], signal: 'elbow', open: 145, closed: 90, valid: (m) => m.wristsAboveShoulders && m.tilt < 60, position: 'an der Stange hängen, Hände und Hüfte im Bild' },
  'pike-push-up': { need: ['shoulder', 'elbow', 'wrist', 'hip', 'ankle'], signal: 'elbow', open: 145, closed: 110, valid: (m) => m.tilt > 95 && m.line < 140, position: 'Hüfte hoch, Hände am Boden, von der Seite gefilmt' },
  lunge: { need: ['shoulder', 'hip', 'knee', 'ankle'], signal: 'knee', open: 150, closed: 115, valid: (m) => m.tilt < 50, position: 'aufrecht stehen, ganzer Körper im Bild, von der Seite gefilmt' },
};
const PLANK_NEED: readonly Joint[] = ['shoulder', 'hip', 'ankle'];
export const positionHint = (e: TechniqueExercise) => (e === 'plank' ? 'Stützposition, von der Seite gefilmt' : CONFIG[e].position);

export function measure(p: readonly Landmark[], exercise: TechniqueExercise, aspect: number): Metrics | null {
  if (p.length < 33) return null;
  const need = exercise === 'plank' ? PLANK_NEED : CONFIG[exercise].need;
  const at = (j: Joint, s: 0 | 1) => p[LM[j][s]]!;
  const vis = (s: 0 | 1) => need.reduce((n, j) => n + at(j, s).v, 0) / need.length;
  const worst = (s: 0 | 1) => Math.min(...need.map((j) => at(j, s).v));
  let side: 0 | 1 = vis(0) >= vis(1) ? 0 : 1;
  const kneeOf = (s: 0 | 1) => angle(at('hip', s), at('knee', s), at('ankle', s), aspect);
  // Lunges: follow the leg that bends more, if it is visible.
  if (exercise === 'lunge' && worst(0) >= MIN_QUALITY && worst(1) >= MIN_QUALITY) side = kneeOf(0) <= kneeOf(1) ? 0 : 1;
  const [sh, el, wr, hi, kn, an] = (['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle'] as const).map((j) => at(j, side)) as [Landmark, Landmark, Landmark, Landmark, Landmark, Landmark];
  const dx = (sh.x - hi.x) * aspect;
  const dy = hi.y - sh.y;
  const torso = Math.max(1e-6, Math.hypot(dx, dy));
  // Vertical distance of the hip from the line shoulder–ankle (image y grows downwards).
  const span = (an.x - sh.x) * aspect;
  const t = Math.abs(span) < 1e-6 ? 0 : ((hi.x - sh.x) * aspect) / span;
  const lineY = sh.y + (an.y - sh.y) * t;
  return {
    side,
    // Mean, but one hidden joint must not be averaged away.
    quality: Math.min(vis(side), worst(side) + 0.2),
    elbow: angle(sh, el, wr, aspect),
    knee: angle(hi, kn, an, aspect),
    line: angle(sh, hi, an, aspect),
    hip: angle(sh, hi, kn, aspect),
    tilt: (Math.atan2(Math.abs(dx), dy) * 180) / Math.PI,
    sag: (lineY - hi.y) / torso,
    wristsAboveShoulders: wr.y < sh.y,
    frontal: (Math.abs(p[11]!.x - p[12]!.x) * aspect) / torso,
  };
}

export type LiveState = 'searching' | 'position' | 'ready' | 'moving' | 'holding';

export interface Live {
  state: LiveState;
  reps: number;
  /** Movements that did not reach the full range. */
  partial: number;
  holdSec: number;
  metrics: Metrics | null;
  /** Smoothed signal angle (elbow or knee), body line for planks. */
  angle: number | null;
}

/** Time without usable detection after which a running repetition is dropped. */
const GAP = 0.8;

export class TechniqueAnalyzer {
  readonly reps: Rep[] = [];
  /** Recorded curve for charts and comparisons. */
  readonly curve: { t: number; angle: number | null }[] = [];
  private partial = 0;
  private phase: 'unknown' | 'open' | 'closing' | 'opening' = 'unknown';
  private smooth: number | null = null;
  private raw: number[] = [];
  private lastOk = -Infinity;
  private start = 0;
  private turn = 0;
  private min = 180;
  private qSum = 0;
  private qN = 0;
  private hold = 0;
  private bestHold = 0;
  private holdLast: number | null = null;
  private frames = 0;
  private okFrames = 0;
  private allQ = 0;
  private lines: number[] = [];
  private sags: number[] = [];
  private tilts: number[] = [];
  private frontal = 0;
  readonly exercise: TechniqueExercise;
  private readonly aspect: number;

  constructor(exercise: TechniqueExercise, aspect: number) {
    this.exercise = exercise;
    this.aspect = aspect;
  }

  push(tSec: number, points: readonly Landmark[] | null): Live {
    this.frames++;
    const m = points ? measure(points, this.exercise, this.aspect) : null;
    if (!m || m.quality < MIN_QUALITY) {
      this.curve.push({ t: tSec, angle: null });
      if (tSec - this.lastOk > GAP) this.drop();
      return this.live('searching', m);
    }
    this.okFrames++;
    this.allQ += m.quality;
    this.frontal += m.frontal;
    if (this.exercise === 'plank') return this.plank(tSec, m);

    const c = CONFIG[this.exercise];
    if (!c.valid(m)) {
      this.curve.push({ t: tSec, angle: null });
      if (tSec - this.lastOk > GAP) this.drop();
      return this.live('position', m);
    }
    if (tSec - this.lastOk > GAP) this.drop();
    this.lastOk = tSec;
    const a = this.filter(m[c.signal]);
    this.curve.push({ t: tSec, angle: a });
    this.step(tSec, a, m, c);
    return this.live(this.phase === 'closing' || this.phase === 'opening' ? 'moving' : 'ready', m);
  }

  /** Median of three against outliers, then light smoothing. */
  private filter(v: number): number {
    this.raw.push(v);
    if (this.raw.length > 3) this.raw.shift();
    const med = [...this.raw].sort((x, y) => x - y)[Math.floor(this.raw.length / 2)]!;
    this.smooth = this.smooth === null ? med : this.smooth + (med - this.smooth) * 0.6;
    return this.smooth;
  }

  private step(t: number, a: number, m: Metrics, c: Config) {
    if (this.phase === 'unknown') {
      if (a >= c.open) this.phase = 'open';
      return;
    }
    if (this.phase === 'open') {
      if (a >= c.open - 6) {
        this.start = t;
        return;
      }
      this.phase = 'closing';
      this.min = a;
      this.turn = t;
      this.qSum = 0;
      this.qN = 0;
      this.lines = [];
      this.sags = [];
      this.tilts = [];
    }
    this.qSum += m.quality;
    this.qN++;
    this.lines.push(m.line);
    this.sags.push(m.sag);
    this.tilts.push(m.tilt);
    if (a < this.min) {
      this.min = a;
      this.turn = t;
    }
    if (this.phase === 'closing' && a > this.min + 12) this.phase = 'opening';
    if (this.phase === 'opening' && a < this.min + 6) this.phase = 'closing';
    if (a >= c.open) {
      const dur = t - this.start;
      if (this.min <= c.closed && dur >= 0.5 && dur <= 30) {
        this.reps.push({ start: r2(this.start), turn: r2(this.turn), end: r2(t), minAngle: Math.round(this.min), maxAngle: Math.round(a), quality: r2(this.qSum / this.qN) });
        this.collect();
      } else if (this.min < c.open - 20) this.partial++;
      this.phase = 'open';
      this.start = t;
    }
  }

  private readonly body: { line: number; sag: number; tilt: number }[] = [];
  private collect() {
    const avg = (v: number[]) => v.reduce((x, y) => x + y, 0) / Math.max(1, v.length);
    this.body.push({ line: avg(this.lines), sag: avg(this.sags), tilt: Math.max(...this.tilts) });
  }

  private plank(t: number, m: Metrics): Live {
    const ok = m.tilt > 55 && m.tilt < 115 && m.line >= 150;
    this.curve.push({ t, angle: m.line });
    if (ok) {
      const dt = this.holdLast === null ? 0 : t - this.holdLast;
      if (dt <= GAP) this.hold += dt;
      else this.hold = 0;
      this.holdLast = t;
      this.lastOk = t;
      this.bestHold = Math.max(this.bestHold, this.hold);
      this.sags.push(m.sag);
      this.lines.push(m.line);
    } else if (this.holdLast !== null && t - this.holdLast > GAP) {
      this.hold = 0;
      this.holdLast = null;
    }
    return this.live(ok ? 'holding' : 'position', m);
  }

  private drop() {
    this.phase = 'unknown';
    this.smooth = null;
    this.raw = [];
  }

  private live(state: LiveState, metrics: Metrics | null): Live {
    return { state, reps: this.reps.length, partial: this.partial, holdSec: this.hold, metrics, angle: this.exercise === 'plank' ? (metrics?.line ?? null) : this.smooth };
  }

  result(): Analysis {
    const quality = this.okFrames ? r2(this.allQ / this.okFrames) : null;
    const seen = this.frames ? this.okFrames / this.frames : 0;
    return {
      exercise: this.exercise,
      reps: [...this.reps],
      partial: this.partial,
      holdSec: Math.round(this.bestHold * 10) / 10,
      quality,
      seen: r2(seen),
      curve: this.curve,
      hints: this.hints(quality, seen),
    };
  }

  private hints(quality: number | null, seen: number): Hint[] {
    const out: Hint[] = [];
    if (quality === null || quality < MIN_QUALITY || seen < 0.3) return [{ kind: 'quality', text: 'Zu wenig erkannt für eine Aussage. Ganzer Körper ins Bild, gutes Licht, Kamera ruhig aufstellen.' }];
    if (quality < GOOD || seen < 0.6) out.push({ kind: 'quality', text: 'Die Erkennung war unsicher. Nimm die Werte nur als grobe Richtung.' });
    if (this.frontal / this.okFrames > 0.75 && this.exercise !== 'pull-up') out.push({ kind: 'quality', text: 'Die Kamera steht eher vor dir. Von der Seite sind die Winkel deutlich verlässlicher.' });
    if (quality < GOOD) return out;
    const half = (n: number) => n >= Math.max(1, this.reps.length / 2);
    const count = (f: (b: { line: number; sag: number; tilt: number }) => boolean) => this.body.filter(f).length;
    if (this.exercise === 'plank') {
      const sag = this.sags.reduce((a, b) => a + b, 0) / Math.max(1, this.sags.length);
      if (this.sags.length && sag < -0.12) out.push({ kind: 'form', text: 'Die Hüfte hing im Schnitt etwas durch. Bauch und Gesäß anspannen.' });
      if (this.sags.length && sag > 0.18) out.push({ kind: 'form', text: 'Die Hüfte war im Schnitt etwas hoch. Etwas absenken, bis der Körper eine Linie bildet.' });
      return out;
    }
    if (!this.reps.length) {
      out.push({ kind: 'form', text: this.partial ? 'Es wurden nur Teilbewegungen erkannt. Vielleicht war der Bewegungsumfang klein oder die Kamera ungünstig.' : `Keine vollständige Wiederholung erkannt. Ausgangsposition: ${positionHint(this.exercise)}.` });
      return out;
    }
    if (this.exercise === 'push-up') {
      if (half(count((b) => b.line < 160 && b.sag < -0.1))) out.push({ kind: 'form', text: 'Die Hüfte hing bei mehreren Wiederholungen etwas durch. Rumpf fester anspannen.' });
      if (half(count((b) => b.line < 160 && b.sag > 0.15))) out.push({ kind: 'form', text: 'Die Hüfte war bei mehreren Wiederholungen eher hoch. Auf eine gerade Linie achten.' });
    }
    if (this.exercise === 'squat' && half(count((b) => b.tilt > 55))) out.push({ kind: 'form', text: 'Der Oberkörper war weit nach vorn geneigt. Brust etwas aufrechter halten, wenn es sich gut anfühlt.' });
    const down = this.reps.filter((r) => r.turn - r.start < 0.6).length;
    if (half(down)) out.push({ kind: 'tempo', text: 'Das Absenken war sehr schnell. Zwei bis drei Sekunden geben mehr Kontrolle.' });
    if (this.partial > 0) out.push({ kind: 'form', text: `${this.partial} Teilbewegung${this.partial === 1 ? '' : 'en'} nicht gezählt, weil der volle Umfang nicht erkannt wurde.` });
    if (!out.length) out.push({ kind: 'ok', text: 'Keine Auffälligkeiten in den geschätzten Werten.' });
    return out;
  }
}

export interface Hint {
  kind: 'quality' | 'form' | 'tempo' | 'ok';
  text: string;
}

export interface Analysis {
  exercise: TechniqueExercise;
  reps: Rep[];
  partial: number;
  holdSec: number;
  quality: number | null;
  /** Share of frames with a usable detection. */
  seen: number;
  curve: { t: number; angle: number | null }[];
  hints: Hint[];
}

const r2 = (v: number) => Math.round(v * 100) / 100;

export interface Summary {
  downSec: number | null;
  upSec: number | null;
  /** Mean range of motion in degrees (estimate). */
  range: number | null;
  minAngle: number | null;
  /** Mean angular speed on the way up, degrees per second. */
  speedUp: number | null;
}

export function summarizeReps(reps: readonly Rep[]): Summary {
  if (!reps.length) return { downSec: null, upSec: null, range: null, minAngle: null, speedUp: null };
  const avg = (f: (r: Rep) => number) => reps.reduce((n, r) => n + f(r), 0) / reps.length;
  return {
    downSec: r2(avg((r) => r.turn - r.start)),
    upSec: r2(avg((r) => r.end - r.turn)),
    range: Math.round(avg((r) => r.maxAngle - r.minAngle)),
    minAngle: Math.round(avg((r) => r.minAngle)),
    speedUp: Math.round(avg((r) => (r.maxAngle - r.minAngle) / Math.max(0.1, r.end - r.turn))),
  };
}

/** Where is time `t` within its repetition? 0–1 down, 1–2 up; null outside. */
export function repPhase(reps: readonly Rep[], t: number): { rep: number; phase: number } | null {
  const i = reps.findIndex((r) => t >= r.start && t <= r.end);
  const r = reps[i];
  if (!r) return null;
  return { rep: i, phase: t <= r.turn ? (t - r.start) / Math.max(0.01, r.turn - r.start) : 1 + (t - r.turn) / Math.max(0.01, r.end - r.turn) };
}
export function timeAtPhase(r: Rep, phase: number): number {
  return phase <= 1 ? r.start + phase * (r.turn - r.start) : r.turn + (phase - 1) * (r.end - r.turn);
}
