/// <reference lib="webworker" />
import { runAppleImport } from './importRun';

/**
 * Web Worker for the Apple-Health import (ADR-033). Receives the File,
 * streams it, posts progress and the aggregated result. Never touches the
 * database – the main thread writes only after the user confirmed.
 */
const signal = { cancelled: false };

self.onmessage = (e: MessageEvent<{ type: 'start'; file: File } | { type: 'cancel' }>) => {
  if (e.data.type === 'cancel') {
    signal.cancelled = true;
    return;
  }
  const started = Date.now();
  runAppleImport(e.data.file, (done, total, phase) => self.postMessage({ type: 'progress', done, total, phase }), signal)
    .then((result) => self.postMessage({ type: 'done', result, ms: Date.now() - started }))
    .catch((err: unknown) => self.postMessage({ type: 'error', message: err instanceof Error ? err.message : 'Import fehlgeschlagen.' }));
};
