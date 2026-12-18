/**
 * Minimal ZIP reader (ADR-033): central directory incl. ZIP64, entries are
 * streamed from the Blob and inflated with the platform's DecompressionStream.
 * No third-party code; the archive is untrusted – sizes and offsets are
 * checked against the file size.
 */

export interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
  size: number;
  localOffset: number;
}

export class ZipError extends Error {}

const u16 = (v: DataView, o: number) => v.getUint16(o, true);
const u32 = (v: DataView, o: number) => v.getUint32(o, true);
const u64 = (v: DataView, o: number) => Number(v.getBigUint64(o, true));

async function bytes(blob: Blob, start: number, end: number): Promise<DataView> {
  return new DataView(await blob.slice(start, end).arrayBuffer());
}

export async function isZip(blob: Blob): Promise<boolean> {
  if (blob.size < 4) return false;
  const v = await bytes(blob, 0, 4);
  return u32(v, 0) === 0x04034b50;
}

export async function listZip(blob: Blob): Promise<ZipEntry[]> {
  const size = blob.size;
  if (size < 22) throw new ZipError('Die Datei ist zu klein für ein ZIP-Archiv.');
  const tailLen = Math.min(size, 65_557);
  const tail = await bytes(blob, size - tailLen, size);
  let eocd = -1;
  for (let i = tailLen - 22; i >= 0; i--)
    if (u32(tail, i) === 0x06054b50) {
      eocd = i;
      break;
    }
  if (eocd < 0) throw new ZipError('Kein gültiges ZIP-Archiv (Inhaltsverzeichnis fehlt).');
  let count = u16(tail, eocd + 10);
  let cdSize = u32(tail, eocd + 12);
  let cdOffset = u32(tail, eocd + 16);
  // ZIP64: locator directly before the EOCD record.
  if ((cdOffset === 0xffffffff || count === 0xffff || cdSize === 0xffffffff) && eocd >= 20 && u32(tail, eocd - 20) === 0x07064b50) {
    const z64 = u64(tail, eocd - 20 + 8);
    const rec = await bytes(blob, z64, Math.min(size, z64 + 56));
    if (u32(rec, 0) !== 0x06064b50) throw new ZipError('Beschädigtes ZIP64-Archiv.');
    count = u64(rec, 32);
    cdSize = u64(rec, 40);
    cdOffset = u64(rec, 48);
  }
  if (cdOffset + cdSize > size || count > 1_000_000) throw new ZipError('Beschädigtes ZIP-Archiv.');
  const cd = await bytes(blob, cdOffset, cdOffset + cdSize);
  const out: ZipEntry[] = [];
  const dec = new TextDecoder();
  let p = 0;
  for (let i = 0; i < count; i++) {
    if (p + 46 > cd.byteLength || u32(cd, p) !== 0x02014b50) throw new ZipError('Beschädigtes ZIP-Inhaltsverzeichnis.');
    const method = u16(cd, p + 10);
    let compressedSize = u32(cd, p + 20);
    let usize = u32(cd, p + 24);
    const nameLen = u16(cd, p + 28);
    const extraLen = u16(cd, p + 30);
    const commentLen = u16(cd, p + 32);
    let localOffset = u32(cd, p + 42);
    const name = dec.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nameLen));
    // ZIP64 extra field (id 0x0001) holds the 64-bit values that are 0xFFFFFFFF above.
    let e = p + 46 + nameLen;
    const eEnd = e + extraLen;
    while (e + 4 <= eEnd) {
      const id = u16(cd, e);
      const len = u16(cd, e + 2);
      if (id === 0x0001) {
        let q = e + 4;
        if (usize === 0xffffffff) {
          usize = u64(cd, q);
          q += 8;
        }
        if (compressedSize === 0xffffffff) {
          compressedSize = u64(cd, q);
          q += 8;
        }
        if (localOffset === 0xffffffff) localOffset = u64(cd, q);
      }
      e += 4 + len;
    }
    if (localOffset + compressedSize > size) throw new ZipError('Beschädigtes ZIP-Archiv (Eintrag außerhalb der Datei).');
    out.push({ name, method, compressedSize, size: usize, localOffset });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

/** Decompressed byte stream of one entry (stored or deflate). */
export async function openEntry(blob: Blob, entry: ZipEntry): Promise<ReadableStream<Uint8Array>> {
  const head = await bytes(blob, entry.localOffset, Math.min(blob.size, entry.localOffset + 30));
  if (u32(head, 0) !== 0x04034b50) throw new ZipError('Beschädigter ZIP-Eintrag.');
  const dataStart = entry.localOffset + 30 + u16(head, 26) + u16(head, 28);
  const raw = blob.slice(dataStart, dataStart + entry.compressedSize).stream() as ReadableStream<Uint8Array>;
  if (entry.method === 0) return raw;
  if (entry.method !== 8) throw new ZipError('Nicht unterstützte ZIP-Komprimierung.');
  if (typeof DecompressionStream === 'undefined') throw new ZipError('Dieses Gerät kann ZIP-Dateien nicht entpacken (iOS 16.4 oder neuer nötig). Entpacke die Datei und wähle die export.xml.');
  return raw.pipeThrough(new DecompressionStream('deflate-raw') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>);
}

export async function readEntryText(blob: Blob, entry: ZipEntry, maxBytes = 50 * 1024 * 1024): Promise<string> {
  if (entry.size > maxBytes) throw new ZipError('Eintrag zu groß.');
  const reader = (await openEntry(blob, entry)).pipeThrough(new TextDecoderStream() as unknown as ReadableWritablePair<string, Uint8Array>).getReader();
  let text = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    text += value;
    if (text.length > maxBytes) throw new ZipError('Eintrag zu groß.');
  }
  return text;
}
