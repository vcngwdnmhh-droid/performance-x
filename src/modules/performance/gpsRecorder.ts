import { useSyncExternalStore } from 'react';
import { appendTrackPoints, finishTrack, startTrack } from '@/db/performanceRepository';
import type { Track, TrackPoint } from '@/validation/performance';

/**
 * Foreground GPS recorder (ADR-021). A module-level singleton so recording
 * continues while the user switches pages inside the app. Points are buffered
 * and written in small batches; nothing is sent anywhere.
 */

export interface RecorderState {
  trackId: string | null;
  watching: boolean;
  points: number;
  lastAccuracy: number | null;
  lastFixAt: number | null;
  error: string | null;
}

let state: RecorderState = { trackId: null, watching: false, points: 0, lastAccuracy: null, lastFixAt: null, error: null };
const listeners = new Set<() => void>();
let watchId: number | null = null;
let buffer: TrackPoint[] = [];
let flushTimer: number | null = null;

function set(p: Partial<RecorderState>) {
  state = { ...state, ...p };
  listeners.forEach((l) => l());
}

export const gpsSupported = () => typeof navigator !== 'undefined' && 'geolocation' in navigator;

const ERRORS: Record<number, string> = {
  1: 'Standortzugriff wurde nicht erlaubt. Du kannst ihn in den Einstellungen des Browsers bzw. unter iOS „Einstellungen → Datenschutz → Ortungsdienste“ freigeben.',
  2: 'Standort derzeit nicht verfügbar (z. B. kein GPS-Empfang).',
  3: 'Kein Standort innerhalb der Wartezeit – die Aufzeichnung versucht es weiter.',
};

async function flush() {
  if (!state.trackId || buffer.length === 0) return;
  const batch = buffer;
  buffer = [];
  const ok = await appendTrackPoints(state.trackId, batch);
  if (!ok) {
    set({ error: 'Maximale Punktzahl erreicht oder Aufzeichnung beendet – Aufnahme gestoppt.' });
    await stopRecording();
  }
}

function watch(trackId: string) {
  if (!gpsSupported()) {
    set({ error: 'Dieses Gerät/dieser Browser unterstützt keine Standortbestimmung.' });
    return;
  }
  stopWatch();
  set({ trackId, watching: true, error: null });
  watchId = navigator.geolocation.watchPosition(
    (pos) => {
      const p: TrackPoint = {
        t: Math.round(pos.timestamp),
        lat: pos.coords.latitude,
        lon: pos.coords.longitude,
        ele: pos.coords.altitude === null ? null : Math.round(pos.coords.altitude * 10) / 10,
        acc: Math.round(pos.coords.accuracy),
      };
      buffer.push(p);
      set({ points: state.points + 1, lastAccuracy: p.acc, lastFixAt: p.t, error: state.error && state.error.startsWith('Kein Standort') ? null : state.error });
      if (buffer.length >= 5) void flush();
    },
    (err) => {
      set({ error: ERRORS[err.code] ?? 'Standortfehler.' });
      if (err.code === 1) stopWatch();
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 },
  );
  flushTimer = window.setInterval(() => void flush(), 10_000);
}

function stopWatch() {
  if (watchId !== null && gpsSupported()) navigator.geolocation.clearWatch(watchId);
  watchId = null;
  if (flushTimer !== null) window.clearInterval(flushTimer);
  flushTimer = null;
  set({ watching: false });
}

export async function startRecording(name: string, sessionId: string | null): Promise<Track> {
  const t = await startTrack(name, sessionId);
  set({ points: 0, lastAccuracy: null, lastFixAt: null });
  watch(t.id);
  return t;
}

/** Continues a recording that is still marked as running (e.g. after the app was reloaded). */
export function resumeRecording(track: Track) {
  set({ points: track.points.length });
  watch(track.id);
}

export async function stopRecording(): Promise<Track | null> {
  const id = state.trackId;
  stopWatch();
  await flush();
  set({ trackId: null, points: 0 });
  return id ? finishTrack(id) : null;
}

/** Ends a running recording that has no active watcher (after reload) without resuming. */
export async function finishOrphan(id: string): Promise<Track | null> {
  return finishTrack(id);
}

export function useRecorder(): RecorderState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}
