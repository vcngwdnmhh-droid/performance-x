import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import { POSE_PATH } from '@/core/env';
import type { Landmark } from './analyzer';

/**
 * Local pose detection (MediaPipe Pose Landmarker "lite"). Runtime and model
 * come from our own origin; frames never leave the device. The library is
 * pinned to 0.10.21 because later versions contain usage logging (ADR-050).
 */
export interface PoseDetector {
  detect(source: HTMLVideoElement | HTMLCanvasElement, timeMs: number): Landmark[] | null;
  close(): void;
}

export class PoseError extends Error {}

/** Above this time per picture the GPU path is not worth it. */
const SLOW_MS = 60;

/** Time per picture after a warm-up (the first call compiles shaders). */
function speed(task: PoseLandmarker): number {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  c.getContext('2d')?.fillRect(0, 0, 256, 256);
  let ms = 0;
  for (let i = 1; i <= 3; i++) {
    const t = performance.now();
    task.detectForVideo(c, i);
    ms = performance.now() - t;
  }
  return ms;
}

/**
 * Prefers the GPU, but devices without a real one emulate it – then the plain
 * CPU path is several times faster. Measured, not guessed.
 */
async function fastest(create: (d: 'GPU' | 'CPU') => Promise<PoseLandmarker>): Promise<PoseLandmarker> {
  let gpu: PoseLandmarker;
  let gpuMs: number;
  try {
    gpu = await create('GPU');
    gpuMs = speed(gpu);
  } catch {
    return create('CPU');
  }
  if (gpuMs <= SLOW_MS) return gpu;
  const cpu = await create('CPU').catch(() => null);
  if (!cpu) return gpu;
  if (speed(cpu) < gpuMs) {
    gpu.close();
    return cpu;
  }
  cpu.close();
  return gpu;
}

export async function createPoseDetector(): Promise<PoseDetector> {
  let task: PoseLandmarker;
  try {
    const { PoseLandmarker: Task } = await import('@mediapipe/tasks-vision');
    const files = { wasmLoaderPath: `${POSE_PATH}/vision_wasm_internal.js`, wasmBinaryPath: `${POSE_PATH}/vision_wasm_internal.wasm` };
    const create = (delegate: 'GPU' | 'CPU') =>
      Task.createFromOptions(files, {
        baseOptions: { modelAssetPath: `${import.meta.env.BASE_URL}pose/pose_landmarker_lite.task`, delegate },
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
    task = await fastest(create);
  } catch {
    throw new PoseError('Die Bewegungserkennung konnte nicht geladen werden. Beim ersten Mal ist eine Internetverbindung nötig (ca. 15 MB). Auf sehr alten Geräten läuft sie nicht.');
  }
  // The detector requires strictly increasing timestamps, also across seeks and new videos.
  // It starts above the timestamps used for the speed check.
  let last = 10;
  return {
    detect(source, timeMs) {
      last = Math.max(last + 1, Math.round(timeMs));
      const p = task.detectForVideo(source, last).landmarks[0];
      return p ? p.map((l) => ({ x: l.x, y: l.y, v: l.visibility ?? 0 })) : null;
    },
    close: () => task.close(),
  };
}

const EDGES: readonly [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32],
];

/** Skeleton overlay; uncertain joints are drawn hollow and dashed. */
export function drawPose(ctx: CanvasRenderingContext2D, p: readonly Landmark[] | null, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);
  if (!p) return;
  const unit = Math.max(2, Math.min(w, h) / 160);
  ctx.lineWidth = unit;
  ctx.lineCap = 'round';
  for (const [a, b] of EDGES) {
    const A = p[a];
    const B = p[b];
    if (!A || !B || Math.min(A.v, B.v) < 0.3) continue;
    const sure = Math.min(A.v, B.v) >= 0.5;
    ctx.strokeStyle = sure ? '#6fe0ff' : 'rgba(251, 191, 36, 0.8)';
    ctx.setLineDash(sure ? [] : [unit * 2, unit * 2]);
    ctx.beginPath();
    ctx.moveTo(A.x * w, A.y * h);
    ctx.lineTo(B.x * w, B.y * h);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (let i = 11; i < 33; i++) {
    const L = p[i];
    if (!L || L.v < 0.3 || (i > 16 && i < 23)) continue;
    ctx.beginPath();
    ctx.arc(L.x * w, L.y * h, unit * 1.6, 0, Math.PI * 2);
    ctx.fillStyle = L.v >= 0.5 ? '#ffffff' : 'rgba(251, 191, 36, 0.35)';
    ctx.fill();
  }
}
