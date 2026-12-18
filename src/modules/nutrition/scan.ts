import { OCR_PATH } from '@/core/env';
import { normalizeBarcode } from './logic';

/** Camera-independent image helpers: barcode decoding and OCR, both local (ADR-041/042). */

export class ScanError extends Error {}

/** One worker per scanner; call `close()` when the scanner goes away. */
export class BarcodeReader {
  private readonly worker = new Worker(new URL('./barcodeWorker.ts', import.meta.url), { type: 'module' });
  private next = 1;
  private readonly pending = new Map<number, { resolve: (c: string | null) => void; reject: (e: Error) => void }>();

  constructor() {
    this.worker.onmessage = (e: MessageEvent<{ id: number; codes?: string[]; error?: boolean }>) => {
      const p = this.pending.get(e.data.id);
      this.pending.delete(e.data.id);
      if (e.data.error) p?.reject(new ScanError('Der Scanner konnte nicht geladen werden. Beim ersten Mal ist eine Internetverbindung nötig.'));
      else p?.resolve((e.data.codes ?? []).map(normalizeBarcode).find((c) => c !== null) ?? null);
    };
    this.worker.onerror = () => {
      for (const p of this.pending.values()) p.reject(new ScanError('Der Scanner konnte nicht geladen werden.'));
      this.pending.clear();
    };
  }

  /** Returns a valid barcode or null. */
  read(image: ImageData): Promise<string | null> {
    const id = this.next++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker.postMessage({ id, image }, [image.data.buffer]);
    });
  }

  close() {
    this.worker.terminate();
    this.pending.clear();
  }
}

const MAX_FILE = 30 * 1024 * 1024;

/** Draws an image file to a canvas, scaled down to `maxSide`. */
async function toCanvas(file: Blob, maxSide: number): Promise<HTMLCanvasElement> {
  if (file.size > MAX_FILE) throw new ScanError('Das Bild ist zu groß (max. 30 MB).');
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw new ScanError('Das Bild konnte nicht gelesen werden.');
  }
  const f = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bmp.width * f));
  canvas.height = Math.max(1, Math.round(bmp.height * f));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new ScanError('Das Bild konnte nicht verarbeitet werden.');
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return canvas;
}

export async function imageDataOf(file: Blob, maxSide = 1600): Promise<ImageData> {
  const c = await toCanvas(file, maxSide);
  return c.getContext('2d')!.getImageData(0, 0, c.width, c.height);
}

/** Greyscale + contrast stretch: packaging photos are often pale or uneven. Pure, in place. */
export function enhance(data: Uint8ClampedArray): void {
  const hist = new Uint32Array(256);
  for (let i = 0; i < data.length; i += 4) {
    const g = Math.round(data[i]! * 0.299 + data[i + 1]! * 0.587 + data[i + 2]! * 0.114);
    data[i] = g;
    hist[g]!++;
  }
  const total = data.length / 4;
  const at = (share: number) => {
    let sum = 0;
    for (let v = 0; v < 256; v++) {
      sum += hist[v]!;
      if (sum >= total * share) return v;
    }
    return 255;
  };
  const lo = at(0.01);
  const hi = Math.max(lo + 1, at(0.99));
  for (let i = 0; i < data.length; i += 4) {
    const v = ((data[i]! - lo) / (hi - lo)) * 255;
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
  }
}

/** Reads German text from a photo. Everything (engine, language data) is served by the app itself. */
export async function recognizeText(file: Blob, onProgress: (share: number) => void, signal: AbortSignal): Promise<string> {
  const canvas = await toCanvas(file, 2200);
  const ctx = canvas.getContext('2d')!;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  enhance(img.data);
  ctx.putImageData(img, 0, 0);

  const { createWorker, PSM } = await import('tesseract.js');
  if (signal.aborted) throw new DOMException('Abgebrochen', 'AbortError');
  const base = new URL(OCR_PATH, document.baseURI).href;
  let worker: Awaited<ReturnType<typeof createWorker>>;
  try {
    worker = await createWorker('deu', 1, {
      workerPath: `${base}/worker.min.js`,
      corePath: base,
      langPath: base,
      // The service worker caches these files – no second copy in IndexedDB, no blob: worker (CSP).
      cacheMethod: 'none',
      workerBlobURL: false,
      logger: (m) => {
        if (m.status === 'recognizing text') onProgress(m.progress);
      },
    });
  } catch {
    throw new ScanError('Die Texterkennung konnte nicht geladen werden. Beim ersten Mal ist eine Internetverbindung nötig (ca. 5 MB).');
  }
  const stop = () => void worker.terminate();
  signal.addEventListener('abort', stop);
  try {
    if (signal.aborted) throw new DOMException('Abgebrochen', 'AbortError');
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
    const aborted = new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(new DOMException('Abgebrochen', 'AbortError'))));
    const res = await Promise.race([worker.recognize(canvas), aborted]);
    return res.data.text.trim();
  } finally {
    signal.removeEventListener('abort', stop);
    await worker.terminate();
  }
}
