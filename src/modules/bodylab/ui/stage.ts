import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Quality } from './quality';

/**
 * Shared 3D stage: renderer, lights, orbit camera (rotate, zoom, pan by touch
 * or mouse) and an on-demand render loop. Nothing runs while the picture is
 * still or the page is hidden.
 */

export interface Stage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  canvas: HTMLCanvasElement;
  /** Draw one frame soon. */
  invalidate(): void;
  /** Called every frame while it returns true. */
  setTick(fn: ((dt: number) => boolean) | null): void;
  /** Moves the camera around the target; azimuth 0 = front, 90 = figure's left. */
  look(azimuth: number, elevation?: number): void;
  /** Frames an area: half height and half width around the target. */
  frame(center: THREE.Vector3, halfHeight: number, halfWidth?: number): void;
  zoom(factor: number): void;
  resize(w: number, h: number): void;
  dispose(): void;
}

export function createStage(canvas: HTMLCanvasElement, quality: Quality, onLost: () => void): Stage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality !== 'performance', alpha: true, powerPreference: quality === 'performance' ? 'low-power' : 'default' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'ultra' ? 2 : quality === 'balanced' ? 1.5 : 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 30);
  scene.add(new THREE.HemisphereLight('#dbe7ff', '#1b2236', 1.5));
  const key = new THREE.DirectionalLight('#ffffff', 2.1);
  const rim = new THREE.DirectionalLight('#7fb0ff', 1.1);
  scene.add(key, rim, key.target, rim.target);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = false;
  controls.minPolarAngle = 0.15;
  controls.maxPolarAngle = Math.PI - 0.15;
  controls.rotateSpeed = 0.8;

  let raf = 0;
  let last = 0;
  let dirty = true;
  let tick: ((dt: number) => boolean) | null = null;
  let disposed = false;
  // "Performance" aims for a steady 30 fps instead of 60.
  const minStep = quality === 'performance' ? 1000 / 31 : 0;

  const loop = (now: number) => {
    raf = 0;
    if (disposed) return;
    if (minStep && now - last < minStep && last) {
      raf = requestAnimationFrame(loop);
      return;
    }
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    const more = tick ? tick(dt) : false;
    if (dirty || more) {
      dirty = false;
      // Lights follow the camera so every side is readable.
      key.position.copy(camera.position).add(new THREE.Vector3(0.6, 1.2, 0));
      key.target.position.copy(controls.target);
      rim.position.copy(controls.target).multiplyScalar(2).sub(camera.position).add(new THREE.Vector3(0, 1.5, 0));
      rim.target.position.copy(controls.target);
      renderer.render(scene, camera);
    }
    if (more && !document.hidden) raf = requestAnimationFrame(loop);
    else last = 0;
  };
  const invalidate = () => {
    dirty = true;
    if (!raf && !disposed) raf = requestAnimationFrame(loop);
  };
  controls.addEventListener('change', invalidate);
  const onVisible = () => {
    if (!document.hidden) invalidate();
  };
  document.addEventListener('visibilitychange', onVisible);
  const lost = (e: Event) => {
    e.preventDefault();
    onLost();
  };
  canvas.addEventListener('webglcontextlost', lost);

  return {
    scene,
    camera,
    controls,
    canvas,
    invalidate,
    setTick(fn) {
      tick = fn;
      invalidate();
    },
    look(azimuth, elevation = 8) {
      const d = camera.position.distanceTo(controls.target);
      const a = (azimuth * Math.PI) / 180;
      const e = (elevation * Math.PI) / 180;
      camera.position.set(controls.target.x + d * Math.sin(a) * Math.cos(e), controls.target.y + d * Math.sin(e), controls.target.z + d * Math.cos(a) * Math.cos(e));
      controls.update();
      invalidate();
    },
    frame(center, halfHeight, halfWidth = halfHeight) {
      const dir = camera.position.clone().sub(controls.target);
      if (dir.lengthSq() < 1e-6) dir.set(0, 0.1, 1);
      const d = Math.max(halfHeight, halfWidth / camera.aspect) / Math.sin((camera.fov * Math.PI) / 360);
      controls.target.copy(center);
      controls.minDistance = Math.max(0.12, d * 0.12);
      controls.maxDistance = d * 2.5;
      camera.position.copy(center).add(dir.normalize().multiplyScalar(d));
      controls.update();
      invalidate();
    },
    zoom(factor) {
      const dir = camera.position.clone().sub(controls.target);
      const d = Math.max(controls.minDistance, Math.min(controls.maxDistance, dir.length() * factor));
      camera.position.copy(controls.target).add(dir.setLength(d));
      controls.update();
      invalidate();
    },
    resize(w, h) {
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      invalidate();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisible);
      canvas.removeEventListener('webglcontextlost', lost);
      controls.dispose();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          (o.geometry as THREE.BufferGeometry).dispose();
          for (const m of Array.isArray(o.material) ? o.material : [o.material]) (m as THREE.Material).dispose();
        }
      });
      renderer.dispose();
    },
  };
}
