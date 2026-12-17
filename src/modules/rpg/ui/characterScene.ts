import * as THREE from 'three';
import type { CharacterLook } from '@/validation/rpg';
import { itemById } from '../inventory';

/**
 * Procedural 3D character (ADR-027): built from primitives at runtime – no
 * external models or textures. Stylised, unrelated to the user's body.
 */

export type Anim = 'idle' | 'levelup' | 'victory';

export interface SceneOptions {
  motion: boolean;
  pixelRatio: number;
  accent: string;
}

export interface CharacterScene {
  setLook(look: CharacterLook): void;
  play(anim: Exclude<Anim, 'idle'>): void;
  rotateBy(rad: number): void;
  resize(w: number, h: number): void;
  dispose(): void;
}

const mat = (color: string, rough = 0.7) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.05 });

function capsule(r: number, h: number, m: THREE.Material) {
  return new THREE.Mesh(new THREE.CapsuleGeometry(r, h, 6, 16), m);
}

interface Rig {
  root: THREE.Group;
  body: THREE.Group;
  torso: THREE.Mesh;
  armL: THREE.Group;
  armR: THREE.Group;
  aura: THREE.Points | null;
  ring: THREE.Mesh | null;
}

function buildCharacter(look: CharacterLook, accent: string): Rig {
  const top = itemById.get(look.top);
  const bottom = itemById.get(look.bottom);
  const head = itemById.get(look.headwear);
  const aura = itemById.get(look.aura);
  const skin = mat(look.skin, 0.8);
  const topM = mat(top?.color ?? '#2f7bff', top?.variant === 'hoodie' ? 0.9 : 0.75);
  const bottomM = mat(bottom?.color ?? '#111318');
  const shoeM = mat(itemById.get(look.shoes)?.color ?? '#f1f4fa', 0.5);
  const hairM = mat(look.hairColor, 0.95);
  const dark = mat('#15171d', 0.4);

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Legs
  const longLegs = bottom?.variant === 'joggers' || bottom?.variant === 'tights';
  for (const x of [-0.16, 0.16]) {
    const leg = capsule(0.12, 0.72, longLegs ? bottomM : skin);
    leg.position.set(x, 0.56, 0);
    body.add(leg);
    if (!longLegs) {
      const short = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.14, 0.34, 16), bottomM);
      short.position.set(x, 0.86, 0);
      body.add(short);
    }
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.36), shoeM);
    shoe.position.set(x, 0.07, 0.05);
    body.add(shoe);
  }
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 20), bottomM);
  hips.position.y = 1.02;
  body.add(hips);

  // Torso
  const torso = capsule(0.31, 0.46, topM);
  torso.position.y = 1.4;
  body.add(torso);
  if (top?.variant === 'hoodie') {
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 10, 24), topM);
    hood.rotation.x = Math.PI / 2;
    hood.position.set(0, 1.78, -0.05);
    body.add(hood);
  }
  // Rank emblem
  const emblem = new THREE.Mesh(new THREE.CircleGeometry(0.07, 24), new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.6 }));
  emblem.position.set(0.12, 1.55, 0.305);
  body.add(emblem);

  // Arms (pivot at the shoulder so they can be raised)
  const arm = (side: 1 | -1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.42, 1.68, 0);
    const sleeves = top?.variant !== 'tank';
    const upper = capsule(0.095, 0.3, sleeves ? topM : skin);
    upper.position.y = -0.22;
    const lower = capsule(0.085, 0.3, top?.variant === 'hoodie' ? topM : skin);
    lower.position.y = -0.58;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), skin);
    hand.position.y = -0.8;
    g.add(upper, lower, hand);
    g.rotation.z = side * 0.12;
    body.add(g);
    return g;
  };
  const armL = arm(-1);
  const armR = arm(1);

  // Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.16, 12), skin);
  neck.position.y = 1.84;
  const headM = new THREE.Mesh(new THREE.SphereGeometry(0.26, 28, 22), skin);
  headM.position.y = 2.08;
  body.add(neck, headM);
  for (const x of [-0.09, 0.09]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), dark);
    eye.position.set(x, 2.1, 0.235);
    body.add(eye);
  }

  // Hair
  const capGeo = (ry: number) => new THREE.SphereGeometry(0.275, 28, 16, 0, Math.PI * 2, 0, ry);
  if (look.hairStyle === 'buzz') {
    const h = new THREE.Mesh(capGeo(Math.PI / 2.6), hairM);
    h.position.y = 2.09;
    body.add(h);
  } else {
    const h = new THREE.Mesh(capGeo(Math.PI / 2.1), hairM);
    h.position.y = 2.09;
    h.rotation.x = -0.15;
    body.add(h);
    if (look.hairStyle === 'spiky') {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 8), hairM);
        c.position.set(Math.cos(a) * 0.15, 2.32, Math.sin(a) * 0.15);
        c.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
        body.add(c);
      }
    }
    if (look.hairStyle === 'long') {
      const tail = capsule(0.07, 0.32, hairM);
      tail.position.set(0, 1.92, -0.3);
      tail.rotation.x = 0.35;
      body.add(tail);
    }
  }

  // Headwear
  if (head?.variant === 'headband' && head.color) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.035, 10, 32), mat(head.color));
    band.rotation.x = Math.PI / 2;
    band.position.y = 2.2;
    body.add(band);
  }
  if (head?.variant === 'cap' && head.color) {
    const cm = mat(head.color);
    const cap = new THREE.Mesh(capGeo(Math.PI / 2.2), cm);
    cap.scale.setScalar(1.06);
    cap.position.y = 2.1;
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 24, 1, false, -Math.PI / 2, Math.PI), cm);
    visor.position.set(0, 2.2, 0.18);
    body.add(cap, visor);
  }

  // Floor shadow
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.35 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.005;
  root.add(shadow);

  // Aura: glowing ring + floating particles
  let points: THREE.Points | null = null;
  let ring: THREE.Mesh | null = null;
  if (aura?.color) {
    ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.7, 48), new THREE.MeshBasicMaterial({ color: aura.color, transparent: true, opacity: 0.7, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.01;
    root.add(ring);
    const n = 80;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.55 + Math.random() * 0.25;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = Math.random() * 2.4;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    points = new THREE.Points(g, new THREE.PointsMaterial({ color: aura.color, size: 0.04, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    root.add(points);
  }
  return { root, body, torso, armL, armR, aura: points, ring };
}

function disposeTree(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const material = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(material)) material.forEach((x) => x.dispose());
    else material?.dispose();
  });
}

/** Throws if WebGL is unavailable – the caller falls back to the 2D character. */
export function createCharacterScene(canvas: HTMLCanvasElement, look: CharacterLook, opts: SceneOptions): CharacterScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(opts.pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 1.35, 5.6);
  camera.lookAt(0, 1.2, 0);
  scene.add(new THREE.HemisphereLight('#cfe0ff', '#0b1222', 1.4));
  const key = new THREE.DirectionalLight('#ffffff', 2.2);
  key.position.set(2.5, 4, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight(opts.accent, 1.6);
  rim.position.set(-3, 2.5, -2.5);
  scene.add(rim);

  let rig = buildCharacter(look, opts.accent);
  scene.add(rig.root);
  let yaw = -0.35;
  let anim: { kind: Exclude<Anim, 'idle'>; start: number } | null = null;
  let raf = 0;
  let disposed = false;

  const render = (t: number) => {
    rig.root.rotation.y = yaw;
    const time = t / 1000;
    let jump = 0;
    let armUp = 0;
    let spin = 0;
    if (anim) {
      const dur = anim.kind === 'levelup' ? 1400 : 1600;
      const p = Math.min(1, (t - anim.start) / dur);
      if (anim.kind === 'levelup') {
        jump = Math.sin(p * Math.PI) * 0.45;
        spin = p * Math.PI * 2;
        armUp = Math.sin(p * Math.PI) * 2.4;
      } else {
        armUp = p < 0.25 ? (p / 0.25) * 2.7 : p > 0.8 ? ((1 - p) / 0.2) * 2.7 : 2.7;
        jump = p > 0.25 && p < 0.8 ? Math.abs(Math.sin((p - 0.25) * Math.PI * 4)) * 0.12 : 0;
      }
      if (p >= 1) anim = null;
    }
    const breathe = opts.motion ? Math.sin(time * 2.1) : 0;
    rig.torso.scale.set(1 + breathe * 0.012, 1 + breathe * 0.018, 1 + breathe * 0.012);
    rig.body.position.y = jump + (opts.motion ? breathe * 0.008 : 0);
    rig.body.rotation.y = spin;
    rig.armL.rotation.z = -0.12 - armUp - (opts.motion ? breathe * 0.03 : 0);
    rig.armR.rotation.z = 0.12 + armUp + (opts.motion ? breathe * 0.03 : 0);
    if (rig.aura) {
      rig.aura.rotation.y = opts.motion ? time * 0.35 : 0;
      (rig.aura.material as THREE.PointsMaterial).opacity = 0.6 + (opts.motion ? Math.sin(time * 3) * 0.25 : 0.2);
    }
    renderer.render(scene, camera);
  };

  const loop = (t: number) => {
    if (disposed) return;
    render(t);
    if (opts.motion || anim) raf = requestAnimationFrame(loop);
    else raf = 0;
  };
  const kick = () => {
    if (!raf && !disposed) raf = requestAnimationFrame(loop);
  };
  kick();

  return {
    setLook(next) {
      scene.remove(rig.root);
      disposeTree(rig.root);
      rig = buildCharacter(next, opts.accent);
      scene.add(rig.root);
      kick();
    },
    play(kind) {
      // Respect "Animationen aus" / reduced motion completely.
      if (!opts.motion) return;
      anim = { kind, start: performance.now() };
      kick();
    },
    rotateBy(rad) {
      yaw += rad;
      kick();
    },
    resize(w, h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      kick();
    },
    dispose() {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      disposeTree(rig.root);
      renderer.dispose();
    },
  };
}
