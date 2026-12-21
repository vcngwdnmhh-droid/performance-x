import * as THREE from 'three';
import type { Anatomy } from '../anatomyFile';
import { structureById, STRUCTURES, type LayerId } from '../structures';
import type { Quality } from './quality';
import { createStage, type Stage } from './stage';

/** Anatomy viewer (ADR-047): right half from the file, left half mirrored. */

export interface AnatomyView {
  layers: ReadonlySet<LayerId>;
  /** Shown alone; null = everything of the layers. */
  isolated: ReadonlySet<string> | null;
  selected: ReadonlySet<string>;
  /** Structure id → colour (muscle map); null = natural colours. */
  colors: ReadonlyMap<string, string> | null;
}

export interface AnatomyScene {
  stage: Stage;
  apply(view: AnatomyView): void;
  resetCamera(azimuth?: number): void;
  focus(ids: ReadonlySet<string>): void;
  dispose(): void;
}

const LAYER_COLOR: Record<LayerId, string> = { muscle: '#b4483f', bone: '#e6dcc4', tendon: '#dfe3ea', joint: '#7fc4ff' };
const SELECT = '#ffd84d';

export function createAnatomyScene(canvas: HTMLCanvasElement, anatomy: Anatomy, quality: Quality, onPick: (id: string | null) => void, onLost: () => void): AnatomyScene {
  const stage = createStage(canvas, quality, onLost);
  const root = new THREE.Group();
  stage.scene.add(root);
  const meshes = new Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[]>();
  const material = (id: string) => {
    const s = structureById(id);
    return new THREE.MeshStandardMaterial({ color: LAYER_COLOR[s?.layer ?? 'bone'], roughness: 0.62, metalness: 0, side: THREE.DoubleSide });
  };
  const place = (id: string, geometry: THREE.BufferGeometry, mirrored: boolean, at?: [number, number, number]) => {
    const mesh = new THREE.Mesh(geometry, material(id));
    mesh.name = id;
    if (at) mesh.position.set(mirrored ? -at[0] : at[0], at[1], at[2]);
    else if (mirrored) mesh.scale.x = -1;
    root.add(mesh);
    meshes.set(id, [...(meshes.get(id) ?? []), mesh]);
  };
  for (const c of anatomy.chunks) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(c.positions, 3));
    g.setIndex(new THREE.BufferAttribute(c.indices, 1));
    g.computeVertexNormals();
    place(c.id, g, false);
    if (!c.mid) place(c.id, g, true);
  }
  for (const j of anatomy.joints) {
    const r = j.id === 'hip' || j.id === 'knee' || j.id === 'shoulder' ? 0.034 : 0.024;
    const g = new THREE.SphereGeometry(r, 20, 14);
    place(j.id, g, false, j.p);
    place(j.id, g, true, j.p);
  }

  const center = new THREE.Vector3(0, anatomy.height / 2, 0);
  const resetCamera = (azimuth = 0) => {
    stage.frame(center, anatomy.height * 0.52, 0.42);
    stage.look(azimuth, 4);
  };

  const apply = (v: AnatomyView) => {
    const focusOn = v.selected.size > 0 && !v.isolated;
    for (const [id, list] of meshes) {
      const s = structureById(id);
      const layer = s?.layer ?? 'bone';
      const on = v.isolated ? v.isolated.has(id) : v.layers.has(layer);
      const selected = v.selected.has(id);
      const natural = v.colors && layer === 'muscle' ? (v.colors.get(id) ?? '#4b5672') : LAYER_COLOR[layer];
      for (const m of list) {
        m.visible = on || selected;
        const mat = m.material;
        mat.color.set(selected && !v.colors ? SELECT : natural);
        mat.emissive.set(selected ? SELECT : '#000000');
        mat.emissiveIntensity = selected ? 0.22 : 0;
        // Everything else becomes see-through, so deep structures stay visible.
        const ghost = focusOn && !selected;
        const glass = s?.schematic === true && !selected;
        mat.transparent = ghost || glass;
        mat.opacity = ghost ? 0.14 : glass ? 0.55 : 1;
        mat.depthWrite = !ghost;
        mat.needsUpdate = true;
        m.renderOrder = ghost ? 1 : 0;
      }
    }
    stage.invalidate();
  };

  const focus = (ids: ReadonlySet<string>) => {
    const box = new THREE.Box3();
    // One side is enough: otherwise paired structures would never get closer.
    for (const id of ids) {
      const m = meshes.get(id)?.[0];
      if (m) box.expandByObject(m);
    }
    if (box.isEmpty()) return;
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    stage.frame(sphere.center, Math.max(0.12, sphere.radius * 1.25));
    // Show the side on which the structure lies (the framed half is the right one).
    stage.look(sphere.center.z < -0.02 ? 200 : -20, 6);
  };

  // A tap selects; a drag rotates.
  const ray = new THREE.Raycaster();
  let down: { x: number; y: number; t: number } | null = null;
  const onDown = (e: PointerEvent) => {
    down = e.isPrimary ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
  };
  const onUp = (e: PointerEvent) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || performance.now() - down.t > 600) return;
    down = null;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), stage.camera);
    const hit = ray.intersectObjects(
      root.children.filter((c) => c.visible),
      false,
    )[0];
    onPick(hit?.object.name ?? null);
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);

  return {
    stage,
    apply,
    resetCamera,
    focus,
    dispose() {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      meshes.clear();
      stage.dispose();
    },
  };
}

/** Every structure must exist in the file and vice versa (checked by tests). */
export const expectedIds = () => STRUCTURES.map((s) => s.id);
