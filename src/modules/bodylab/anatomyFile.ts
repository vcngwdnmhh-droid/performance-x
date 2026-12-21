/**
 * Reader for the compact anatomy files written by scripts/build-anatomy.mjs:
 * gzip( u32 header length · JSON header · positions · indices ).
 * Plain JavaScript on purpose – no WASM decoder needed.
 */
export type Detail = 'low' | 'medium' | 'high';

export interface AnatomyChunk {
  id: string;
  /** true: lies on the midline and must not be mirrored. */
  mid: boolean;
  positions: Float32Array;
  indices: Uint16Array | Uint32Array;
}

export interface Anatomy {
  /** Height of the figure in metres. */
  height: number;
  chunks: AnatomyChunk[];
  joints: { id: string; p: [number, number, number] }[];
}

interface Header {
  format: string;
  version: number;
  span: number;
  height: number;
  chunks: [string, number, number, number, number][];
  joints: { id: string; p: [number, number, number] }[];
}

const unzig = (v: number) => (v & 1 ? -((v + 1) >> 1) : v >> 1);

export function decodeAnatomy(bytes: Uint8Array): Anatomy {
  const len = new DataView(bytes.buffer, bytes.byteOffset, 4).getUint32(0, true);
  if (len > 100_000 || len + 4 > bytes.length) throw new Error('Anatomiedatei beschädigt.');
  const head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + len))) as Header;
  if (head.format !== 'px-anatomy' || head.version !== 1) throw new Error('Unbekanntes Anatomieformat.');
  let v = 4 + len;
  let k = v + head.chunks.reduce((n, c) => n + c[2] * 6, 0);
  const chunks = head.chunks.map(([id, mid, vertices, count, size]): AnatomyChunk => {
    const n = vertices * 3;
    const positions = new Float32Array(n);
    const last = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const a = i % 3;
      last[a] = last[a]! + unzig(bytes[v + i]! | (bytes[v + n + i]! << 8));
      positions[i] = last[a]! * head.span;
    }
    v += n * 2;
    const indices = vertices > 65_535 ? new Uint32Array(count) : new Uint16Array(count);
    const end = k + size;
    let prev = 0;
    for (let i = 0; i < count; i++) {
      let shift = 0;
      let d = 0;
      let byte: number;
      do {
        if (k >= end) throw new Error('Anatomiedatei beschädigt.');
        byte = bytes[k++]!;
        d |= (byte & 127) << shift;
        shift += 7;
      } while (byte & 128);
      prev += unzig(d);
      if (prev < 0 || prev >= vertices) throw new Error('Anatomiedatei beschädigt.');
      indices[i] = prev;
    }
    return { id, mid: mid === 1, positions, indices };
  });
  return { height: head.height, chunks, joints: head.joints };
}

export async function loadAnatomy(detail: Detail, signal: AbortSignal): Promise<Anatomy> {
  const res = await fetch(`${import.meta.env.BASE_URL}bodylab/anatomy-${detail}.bin`, { signal });
  if (!res.ok || !res.body) throw new Error('Das 3D-Modell konnte nicht geladen werden.');
  const raw = new Uint8Array(await res.arrayBuffer());
  // Some servers already unpack gzip; the magic number tells which case it is.
  if (raw[0] !== 0x1f || raw[1] !== 0x8b) return decodeAnatomy(raw);
  if (typeof DecompressionStream === 'undefined') throw new Error('Dein Browser ist zu alt für das 3D-Modell (iOS 16.4 oder neuer nötig).');
  const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'));
  return decodeAnatomy(new Uint8Array(await new Response(stream).arrayBuffer()));
}
