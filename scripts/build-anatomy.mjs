/**
 * Builds the anatomy model of the Body Lab from BodyParts3D meshes (ADR-047).
 *
 *   node scripts/build-anatomy.mjs <folder with stl/FMA….stl and parts.txt>
 *
 * Source: BodyParts3D, © The Database Center for Life Science, CC BY 4.0
 * (STL mirror: github.com/Kevin-Mattheus-Moerman/BodyParts3D, 2c83c69).
 * Changes made here: selection, right half only (the app mirrors it), grouping
 * into structures, simplification, quantisation.
 *
 * Output: public/bodylab/anatomy-{low,medium,high}.bin (gzip), see
 * src/modules/bodylab/anatomyFile.ts for the reader.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';

const src = process.argv[2];
if (!src) throw new Error('Quellordner fehlt.');
const OUT = 'public/bodylab';
/** Triangle budget of the stored half (rendered about twice). */
const LODS = { low: 36_000, medium: 90_000, high: 190_000 };

const ord = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
const R = (...n) => n.map((x) => `right ${x}`);
const of = (...n) => n.map((x) => x.replace('@', 'right'));

/** structure id → { mid?: parts on the midline, right?: parts of the right side } */
const STRUCTURES = {
  // Muscles
  'pectoralis-major': { right: of('clavicular part of @ pectoralis major', 'sternocostal part of @ pectoralis major', 'abdominal part of @ pectoralis major') },
  'pectoralis-minor': { right: R('pectoralis minor') },
  'deltoid-front': { right: of('clavicular part of @ deltoid') },
  'deltoid-side': { right: of('acromial part of @ deltoid') },
  'deltoid-rear': { right: of('spinal part of @ deltoid') },
  'serratus-anterior': { right: R('serratus anterior') },
  'latissimus-dorsi': { right: R('latissimus dorsi') },
  'teres-major': { right: R('teres major') },
  'trapezius-upper': { right: of('descending part of @ trapezius') },
  'trapezius-middle': { right: of('transverse part of @ trapezius') },
  'trapezius-lower': { right: of('ascending part of @ trapezius') },
  rhomboids: { right: R('rhomboid major', 'rhomboid minor') },
  supraspinatus: { right: R('supraspinatus') },
  infraspinatus: { right: R('infraspinatus muscle', 'teres minor') },
  'erector-spinae': { right: R('iliocostalis lumborum', 'iliocostalis thoracis', 'longissimus thoracis', 'spinalis thoracis') },
  multifidus: { right: R('multifidus') },
  'biceps-brachii': { right: of('short head of @ biceps brachii', 'long head of @ biceps brachii') },
  brachialis: { right: R('brachialis') },
  coracobrachialis: { right: R('coracobrachialis') },
  'triceps-brachii': { right: of('medial head of @ triceps brachii', 'lateral head of @ triceps brachii', 'long head of @ triceps brachii') },
  brachioradialis: { right: R('brachioradialis') },
  'forearm-flexors': { right: [...R('flexor carpi radialis', 'flexor digitorum profundus', 'flexor pollicis longus'), ...of('humeral head of @ flexor carpi ulnaris', 'ulnar head of @ flexor carpi ulnaris', 'humeroulnar head of @ flexor digitorum superficialis', 'radial head of @ flexor digitorum superficialis', 'humeral head of @ pronator teres', 'ulnar head of @ pronator teres')] },
  'forearm-extensors': { right: R('extensor carpi radialis longus', 'extensor carpi radialis brevis', 'extensor digitorum', 'extensor digiti minimi', 'extensor pollicis brevis', 'extensor pollicis longus', 'extensor indicis') },
  'rectus-abdominis': { right: R('rectus abdominis') },
  'external-oblique': { right: R('external oblique') },
  'internal-oblique': { right: R('internal oblique') },
  'transversus-abdominis': { right: R('transversus abdominis') },
  iliopsoas: { right: R('iliacus', 'psoas major') },
  sartorius: { right: R('sartorius') },
  'gluteus-maximus': { right: R('gluteus maximus') },
  'gluteus-medius': { right: R('gluteus medius', 'gluteus minimus') },
  'tensor-fasciae-latae': { right: R('tensor fasciae latae') },
  'rectus-femoris': { right: R('rectus femoris') },
  'vastus-lateralis': { right: R('vastus lateralis') },
  'vastus-medialis': { right: R('vastus medialis') },
  'vastus-intermedius': { right: R('vastus intermedius') },
  'biceps-femoris': { right: of('long head of @ biceps femoris', 'short head of @ biceps femoris') },
  semitendinosus: { right: R('semitendinosus') },
  semimembranosus: { right: R('semimembranosus') },
  adductors: { right: R('adductor brevis', 'adductor longus', 'adductor magnus', 'adductor minimus') },
  gracilis: { right: R('gracilis') },
  gastrocnemius: { right: of('medial head of @ gastrocnemius', 'lateral head of @ gastrocnemius') },
  soleus: { right: R('soleus') },
  'deep-calf': { right: R('tibialis posterior', 'flexor hallucis longus', 'flexor digitorum longus') },
  'tibialis-anterior': { right: R('tibialis anterior') },
  'toe-extensors': { right: R('extensor hallucis longus', 'extensor digitorum longus', 'fibularis tertius') },
  fibularis: { right: R('fibularis longus', 'fibularis brevis') },
  // Bones
  skull: { mid: ['occipital bone', 'frontal bone', 'sphenoid bone', 'vomer'], right: R('temporal bone', 'parietal bone', 'zygomatic bone', 'lacrimal bone', 'nasal bone', 'maxilla', 'palatine bone') },
  mandible: { mid: ['mandible'] },
  'cervical-spine': { mid: ['atlas', 'axis', ...ord.slice(2, 7).map((o) => `${o} cervical vertebra`)] },
  'thoracic-spine': { mid: ord.map((o) => `${o} thoracic vertebra`) },
  'lumbar-spine': { mid: ord.slice(0, 5).map((o) => `${o} lumbar vertebra`) },
  sacrum: { mid: ['sacrum'] },
  sternum: { mid: ['manubrium', 'body of sternum', 'xiphoid process'] },
  ribs: { right: ord.map((o) => `right ${o} rib`) },
  clavicle: { right: R('clavicle') },
  scapula: { right: R('scapula') },
  humerus: { right: R('humerus') },
  radius: { right: R('radius') },
  ulna: { right: R('ulna') },
  'hand-bones': { right: [...R('trapezoid', 'scaphoid', 'lunate', 'triquetral', 'pisiform', 'trapezium', 'capitate', 'hamate'), ...ord.slice(0, 5).map((o) => `right ${o} metacarpal bone`), ...['thumb', 'index finger', 'middle finger', 'ring finger', 'little finger'].flatMap((f) => ['proximal', ...(f === 'thumb' ? [] : ['middle']), 'distal'].map((p) => `${p} phalanx of right ${f}`))] },
  'hip-bone': { right: R('hip bone') },
  femur: { right: R('femur') },
  patella: { right: R('patella') },
  tibia: { right: R('tibia') },
  fibula: { right: R('fibula') },
  'foot-bones': { right: [...R('talus', 'calcaneus', 'medial cuneiform bone', 'intermediate cuneiform bone', 'lateral cuneiform bone', 'cuboid bone'), 'navicular bone of right foot', ...ord.slice(0, 5).map((o) => `right ${o} metatarsal bone`), ...['big', 'second', 'third', 'fourth', 'little'].flatMap((t) => ['proximal', ...(t === 'big' ? [] : ['middle']), 'distal'].map((p) => `${p} phalanx of right ${t} toe`))] },
  // Tendons and ligaments
  'achilles-tendon': { right: R('calcaneal tendon') },
  'iliotibial-tract': { right: R('iliotibial tract') },
  'inguinal-ligament': { right: R('inguinal ligament') },
  'flexor-retinaculum': { right: ['flexor retinaculum of right wrist'] },
  'plantar-ligament': { right: R('long plantar ligament') },
  // Joints: cartilage from the data set
  'intervertebral-discs': { mid: ['intervertebral disk of axis', ...ord.slice(2, 7).map((o) => `intervertebral disk of ${o} cervical vertebra`), ...ord.map((o) => `intervertebral disk of ${o} thoracic vertebra`), ...ord.slice(0, 5).map((o) => `intervertebral disk of ${o} lumbar vertebra`)] },
  'costal-cartilage': { right: ord.slice(0, 7).map((o) => `right ${o} costal cartilage`) },
};
/** Schematic joint markers: centre of the region where two bones are closest. */
const JOINTS = {
  shoulder: ['right humerus', 'right scapula'],
  elbow: ['right humerus', 'right ulna'],
  wrist: ['right radius', 'right lunate'],
  hip: ['right femur', 'right hip bone'],
  knee: ['right femur', 'right tibia'],
  ankle: ['right tibia', 'right talus'],
};

const fma = new Map(
  readFileSync(join(src, 'parts.txt'), 'utf-8')
    .split('\n')
    .map((l) => l.trimEnd().split('\t'))
    .filter((c) => c.length >= 2)
    .map((c) => [c[1], c[0]]),
);

/** Reads a binary STL and welds identical vertices. Units: mm → m, axes → Y up, Z towards the viewer (front). */
const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name);
  const id = fma.get(name);
  if (!id) throw new Error(`Unbekannter Teil: ${name}`);
  const b = readFileSync(join(src, 'stl', `${id}.stl`));
  const n = b.readUInt32LE(80);
  const map = new Map();
  const pos = [];
  const idx = new Uint32Array(n * 3);
  let k = 0;
  for (let t = 0; t < n; t++) {
    const tri = [];
    for (let v = 0; v < 3; v++) {
      const o = 84 + t * 50 + 12 + v * 12;
      const x = b.readFloatLE(o);
      const y = b.readFloatLE(o + 4);
      const z = b.readFloatLE(o + 8);
      const key = `${Math.round(x * 100)},${Math.round(y * 100)},${Math.round(z * 100)}`;
      let i = map.get(key);
      if (i === undefined) {
        i = pos.length / 3;
        map.set(key, i);
        pos.push(x / 1000, z / 1000, -y / 1000);
      }
      tri.push(i);
    }
    if (tri[0] !== tri[1] && tri[1] !== tri[2] && tri[0] !== tri[2]) {
      idx[k++] = tri[0];
      idx[k++] = tri[1];
      idx[k++] = tri[2];
    }
  }
  const mesh = { pos: Float32Array.from(pos), idx: idx.slice(0, k) };
  cache.set(name, mesh);
  return mesh;
}

function area({ pos, idx }) {
  let a = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const [p, q, r] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
    const u = [pos[q] - pos[p], pos[q + 1] - pos[p + 1], pos[q + 2] - pos[p + 2]];
    const v = [pos[r] - pos[p], pos[r + 1] - pos[p + 1], pos[r + 2] - pos[p + 2]];
    a += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
  }
  return a;
}

function compact(pos, idx) {
  const order = new Map();
  const outIdx = new Uint32Array(idx.length);
  for (let i = 0; i < idx.length; i++) {
    let n = order.get(idx[i]);
    if (n === undefined) {
      n = order.size;
      order.set(idx[i], n);
    }
    outIdx[i] = n;
  }
  const out = new Float32Array(order.size * 3);
  for (const [o, n] of order) out.set(pos.subarray(o * 3, o * 3 + 3), n * 3);
  return { pos: out, idx: outIdx };
}

await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;

const chunks = Object.entries(STRUCTURES).flatMap(([id, s]) => [...(s.mid ? [{ id, mid: true, parts: s.mid }] : []), ...(s.right ? [{ id, mid: false, parts: s.right }] : [])]);
let total = 0;
const min = [Infinity, Infinity, Infinity];
const max = [-Infinity, -Infinity, -Infinity];
for (const c of chunks) {
  // Small parts get relatively more triangles (square root), so hands and feet stay readable.
  c.weights = c.parts.map((p) => {
    const m = load(p);
    for (let i = 0; i < m.pos.length; i++) {
      min[i % 3] = Math.min(min[i % 3], m.pos[i]);
      max[i % 3] = Math.max(max[i % 3], m.pos[i]);
    }
    return area(m) ** 0.75;
  });
  total += c.weights.reduce((a, b) => a + b, 0);
}
/** Midline: the vertebrae define x = 0 of the mirrored model. */
const spine = load('fifth lumbar vertebra').pos;
let left = Infinity;
let right = -Infinity;
for (let i = 0; i < spine.length; i += 3) {
  left = Math.min(left, spine[i]);
  right = Math.max(right, spine[i]);
}
const cx = (left + right) / 2;
const cz = (min[2] + max[2]) / 2;
const origin = [cx, min[1], cz];
const span = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]) * 1.02;
const q = (v, a) => Math.round(((v - origin[a]) / span) * 32767);

const joints = Object.entries(JOINTS).map(([id, [a, b]]) => {
  const A = load(a).pos;
  const B = load(b).pos;
  const cell = 0.006;
  const grid = new Map();
  for (let i = 0; i < B.length; i += 3) grid.set(`${Math.round(B[i] / cell)},${Math.round(B[i + 1] / cell)},${Math.round(B[i + 2] / cell)}`, i);
  const s = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < A.length; i += 3) {
    const g = [Math.round(A[i] / cell), Math.round(A[i + 1] / cell), Math.round(A[i + 2] / cell)];
    let hit = false;
    for (let d = 0; d < 27 && !hit; d++) hit = grid.has(`${g[0] + (d % 3) - 1},${g[1] + (Math.floor(d / 3) % 3) - 1},${g[2] + Math.floor(d / 9) - 1}`);
    if (hit) {
      for (let k = 0; k < 3; k++) s[k] += A[i + k];
      n++;
    }
  }
  if (!n) throw new Error(`Gelenk ${id}: Knochen berühren sich nicht`);
  return { id, p: s.map((v, k) => Math.round((v / n - origin[k]) * 10000) / 10000) };
});

const zig = (v) => (v < 0 ? -v * 2 - 1 : v * 2);
mkdirSync(OUT, { recursive: true });
for (const [lod, budget] of Object.entries(LODS)) {
  const meta = [];
  const vbytes = [];
  const ibytes = [];
  let tris = 0;
  for (const c of chunks) {
    const pos = [];
    const idx = [];
    c.parts.forEach((p, k) => {
      const m = load(p);
      const target = Math.max(72, Math.round((c.weights[k] / total) * budget) * 3);
      const [res] = target < m.idx.length ? MeshoptSimplifier.simplify(m.idx, m.pos, 3, target, 1, []) : [m.idx];
      const s = compact(m.pos, res);
      const base = pos.length / 3;
      for (const v of s.pos) pos.push(v);
      for (const i of s.idx) idx.push(i + base);
    });
    const I = Uint32Array.from(idx);
    const [remap, unique] = MeshoptEncoder.reorderMesh(I, true, true);
    const P = new Int32Array(unique * 3);
    for (let i = 0; i < pos.length / 3; i++) if (remap[i] !== 0xffffffff) for (let a = 0; a < 3; a++) P[remap[i] * 3 + a] = q(pos[i * 3 + a], a);
    // Positions: delta to the previous vertex, zigzag, split into low/high bytes (compresses better).
    const lo = [];
    const hi = [];
    for (let i = 0; i < P.length; i++) {
      const d = zig(P[i] - (i >= 3 ? P[i - 3] : 0));
      lo.push(d & 255);
      hi.push(d >> 8);
    }
    vbytes.push(...lo, ...hi);
    // Indices: delta to the previous index, zigzag, LEB128.
    let prev = 0;
    const start = ibytes.length;
    for (const i of I) {
      let d = zig(i - prev);
      prev = i;
      while (d > 127) {
        ibytes.push((d & 127) | 128);
        d >>= 7;
      }
      ibytes.push(d);
    }
    meta.push([c.id, c.mid ? 1 : 0, unique, I.length, ibytes.length - start]);
    tris += I.length / 3;
  }
  const json = Buffer.from(JSON.stringify({ format: 'px-anatomy', version: 1, span: span / 32767, height: max[1] - min[1], chunks: meta, joints, source: 'BodyParts3D, © The Database Center for Life Science, CC BY 4.0 (modified)' }));
  const head = Buffer.alloc(4);
  head.writeUInt32LE(json.length);
  const file = gzipSync(Buffer.concat([head, json, Buffer.from(vbytes), Buffer.from(ibytes)]), { level: 9 });
  writeFileSync(join(OUT, `anatomy-${lod}.bin`), file);
  console.warn(`${lod}: ${meta.length} Teile, ${tris} Dreiecke (halb), ${(file.length / 1024).toFixed(0)} KB`);
}
console.warn('Gelenke', JSON.stringify(joints), 'Höhe', (max[1] - min[1]).toFixed(3), 'x-Bereich', (min[0] - cx).toFixed(3), (max[0] - cx).toFixed(3), 'z', (min[2] - cz).toFixed(3), (max[2] - cz).toFixed(3));
