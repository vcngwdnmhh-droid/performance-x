/// <reference lib="webworker" />
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';

/**
 * Barcode decoding off the main thread. The WASM file comes from our own
 * bundle (the library's default would be a CDN). Images never leave the device.
 */
prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) } });

self.onmessage = (e: MessageEvent<{ id: number; image: ImageData }>) => {
  const { id, image } = e.data;
  readBarcodes(image, { formats: ['EAN13', 'EAN8', 'UPCA'], tryHarder: true, maxNumberOfSymbols: 4 })
    .then((list) => self.postMessage({ id, codes: list.filter((r) => r.isValid).map((r) => r.text) }))
    .catch(() => self.postMessage({ id, error: true }));
};
