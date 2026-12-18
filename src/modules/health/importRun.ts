import type { TrackPoint } from '@/validation/performance';
import { HealthAggregator, type AggregateResult } from './aggregate';
import { AppleXmlScanner, parseGpxText } from './appleXml';
import { isZip, listZip, openEntry, readEntryText, ZipError } from './zip';

/**
 * One Apple-Health import run (used by the Web Worker and by tests). Reads a
 * ZIP export or a plain export.xml, streams it through the scanner and
 * collects routes of the found workouts. Nothing is written to the database.
 */

export interface ImportOutput extends AggregateResult {
  routes: { path: string; points: TrackPoint[] }[];
}

export type Progress = (done: number, total: number, phase: 'xml' | 'routes') => void;

const MAX_ROUTE_POINTS_TOTAL = 1_000_000;

async function pump(stream: ReadableStream<Uint8Array>, total: number, scanner: AppleXmlScanner, onProgress: Progress, signal?: { cancelled: boolean }) {
  const reader = stream.getReader();
  const dec = new TextDecoder();
  let done = 0;
  let last = 0;
  for (;;) {
    if (signal?.cancelled) {
      await reader.cancel();
      throw new ZipError('Abgebrochen.');
    }
    const r = await reader.read();
    if (r.done) break;
    done += r.value.byteLength;
    scanner.push(dec.decode(r.value, { stream: true }));
    if (done - last > 2_000_000) {
      last = done;
      onProgress(done, total, 'xml');
    }
  }
  scanner.push(dec.decode());
  onProgress(total, total, 'xml');
}

export async function runAppleImport(file: Blob, onProgress: Progress = () => undefined, signal?: { cancelled: boolean }): Promise<ImportOutput> {
  const agg = new HealthAggregator();
  const scanner = new AppleXmlScanner(agg);
  const routes: ImportOutput['routes'] = [];
  if (await isZip(file)) {
    const entries = await listZip(file);
    const xml = entries.find((e) => /(^|\/)export\.xml$/i.test(e.name)) ?? entries.find((e) => /\.xml$/i.test(e.name) && !/cda/i.test(e.name));
    if (!xml) throw new ZipError('Im ZIP wurde keine export.xml gefunden. Bitte den Export aus der Health-App verwenden.');
    await pump(await openEntry(file, xml), xml.size, scanner, onProgress, signal);
    const result = agg.result();
    const wanted = result.workouts.map((w) => w.routePath).filter((p): p is string => !!p);
    let budget = MAX_ROUTE_POINTS_TOTAL;
    for (let i = 0; i < wanted.length && budget > 0; i++) {
      const path = wanted[i]!.replace(/^\/+/, '');
      const entry = entries.find((e) => e.name.endsWith(path));
      if (!entry) continue;
      try {
        const points = parseGpxText(await readEntryText(file, entry), Math.min(50_000, budget));
        budget -= points.length;
        if (points.length >= 2) routes.push({ path: wanted[i]!, points });
      } catch {
        // A broken route file must not break the import.
      }
      onProgress(i + 1, wanted.length, 'routes');
    }
    return { ...result, routes };
  }
  // Plain export.xml (e.g. unzipped on a PC).
  const head = await file.slice(0, 200).text();
  if (!/<\?xml|<HealthData/.test(head)) throw new ZipError('Das ist weder ein Apple-Health-Export (ZIP) noch eine export.xml.');
  await pump(file.stream() as ReadableStream<Uint8Array>, file.size, scanner, onProgress, signal);
  return { ...agg.result(), routes };
}
