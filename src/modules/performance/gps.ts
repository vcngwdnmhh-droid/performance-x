import { MAX_TRACK_POINTS, trackPointSchema, type TrackPoint } from '@/validation/performance';

/**
 * GPS/GPX helpers (ADR-021). Pure functions; tracks never leave the device.
 */

/** Points worse than this horizontal accuracy are ignored for distance. */
export const MAX_ACCURACY_M = 50;
/**
 * No point for longer than this = GPS gap (not counted as distance). Own live
 * recordings sample about every second, so 30 s is a real signal loss. Imported
 * GPX files often use "smart recording" (one point per 30–60 s on straight
 * stretches), so only pauses longer than 5 min count as gaps there.
 */
export const GAP_MS = 30_000;
export const GPX_GAP_MS = 300_000;
export const gapFor = (source: 'gps' | 'gpx' | 'health') => (source === 'gps' ? GAP_MS : GPX_GAP_MS);
/** Elevation changes below this are treated as noise. */
const ELE_NOISE_M = 3;

const R = 6371.0088;
const rad = (d: number) => (d * Math.PI) / 180;

export function haversineKm(a: Pick<TrackPoint, 'lat' | 'lon'>, b: Pick<TrackPoint, 'lat' | 'lon'>): number {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

const usable = (p: TrackPoint) => p.acc === null || p.acc <= MAX_ACCURACY_M;

export interface Gap {
  /** Index of the last point before and the first point after the gap. */
  from: number;
  to: number;
  ms: number;
}

export interface TrackStats {
  distanceKm: number;
  /** Time between first and last timestamp, null without times. */
  durationMs: number | null;
  /** Duration minus gaps. */
  movingMs: number | null;
  avgKmh: number | null;
  gaps: Gap[];
  elevationGainM: number | null;
  elevationLossM: number | null;
  minEle: number | null;
  maxEle: number | null;
  points: number;
}

export function isGap(a: TrackPoint, b: TrackPoint, gapMs = GAP_MS): boolean {
  return a.t !== null && b.t !== null && b.t - a.t > gapMs;
}

export function trackStats(all: readonly TrackPoint[], gapMs = GAP_MS): TrackStats {
  const pts = all.filter(usable);
  let km = 0;
  const gaps: Gap[] = [];
  let gapTotalMs = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    if (isGap(a, b, gapMs)) {
      gaps.push({ from: i - 1, to: i, ms: b.t! - a.t! });
      gapTotalMs += b.t! - a.t!;
      continue;
    }
    km += haversineKm(a, b);
  }
  const times = pts.map((p) => p.t).filter((t): t is number => t !== null);
  const durationMs = times.length >= 2 ? times[times.length - 1]! - times[0]! : null;
  const movingMs = durationMs === null ? null : Math.max(0, durationMs - gapTotalMs);
  // Elevation with a noise threshold (hysteresis) – GPS altitude is jumpy.
  const eles = pts.map((p) => p.ele).filter((e): e is number => e !== null);
  let gain: number | null = null;
  let loss: number | null = null;
  if (eles.length >= 2) {
    gain = 0;
    loss = 0;
    let ref = eles[0]!;
    for (const e of eles.slice(1)) {
      const d = e - ref;
      if (d >= ELE_NOISE_M) {
        gain += d;
        ref = e;
      } else if (d <= -ELE_NOISE_M) {
        loss += -d;
        ref = e;
      }
    }
    gain = Math.round(gain);
    loss = Math.round(loss);
  }
  return {
    distanceKm: Math.round(km * 1000) / 1000,
    durationMs,
    movingMs,
    avgKmh: movingMs && movingMs > 0 && km > 0 ? Math.round((km / (movingMs / 3_600_000)) * 10) / 10 : null,
    gaps,
    elevationGainM: gain,
    elevationLossM: loss,
    minEle: eles.length ? Math.round(Math.min(...eles)) : null,
    maxEle: eles.length ? Math.round(Math.max(...eles)) : null,
    points: all.length,
  };
}

/* ───────────── Rendering helpers ───────────── */

/** Keeps at most `max` points (always first and last). */
export function downsample<T>(pts: readonly T[], max = 2000): T[] {
  if (pts.length <= max) return [...pts];
  const step = (pts.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => pts[Math.round(i * step)]!);
}

/**
 * Projects a track into an SVG box (equirectangular with latitude correction –
 * accurate enough for routes of a few hundred km). The track is first split
 * into segments at GPS gaps, then each segment is thinned to keep the drawing
 * light – so real gaps stay visible even on very long tracks.
 */
export function projectTrack(all: readonly TrackPoint[], width: number, height: number, opts: { pad?: number; gapMs?: number; maxPoints?: number } = {}): { segments: string[]; gapLines: [number, number, number, number][]; start: [number, number] | null; end: [number, number] | null } {
  const pad = opts.pad ?? 12;
  const gapMs = opts.gapMs ?? GAP_MS;
  const maxPoints = opts.maxPoints ?? 3000;
  const pts = all.filter(usable);
  if (pts.length < 2) return { segments: [], gapLines: [], start: null, end: null };
  const lat0 = pts.reduce((n, p) => n + p.lat, 0) / pts.length;
  const kx = Math.cos(rad(lat0));
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.lon * kx);
    maxX = Math.max(maxX, p.lon * kx);
    minY = Math.min(minY, p.lat);
    maxY = Math.max(maxY, p.lat);
  }
  const span = Math.max(maxX - minX, maxY - minY) || 1e-9;
  const scale = Math.min((width - 2 * pad) / (maxX - minX || span), (height - 2 * pad) / (maxY - minY || span));
  const ox = (width - (maxX - minX) * scale) / 2;
  const oy = (height - (maxY - minY) * scale) / 2;
  const P = (p: TrackPoint): [number, number] => [Math.round((ox + (p.lon * kx - minX) * scale) * 10) / 10, Math.round((height - oy - (p.lat - minY) * scale) * 10) / 10];
  // Split at gaps on the full-resolution data.
  const parts: TrackPoint[][] = [[pts[0]!]];
  for (let i = 1; i < pts.length; i++) {
    if (isGap(pts[i - 1]!, pts[i]!, gapMs)) parts.push([]);
    parts[parts.length - 1]!.push(pts[i]!);
  }
  const segments: string[] = [];
  const gapLines: [number, number, number, number][] = [];
  parts.forEach((part, k) => {
    if (k > 0) {
      const a = P(parts[k - 1]![parts[k - 1]!.length - 1]!);
      const b = P(part[0]!);
      gapLines.push([a[0], a[1], b[0], b[1]]);
    }
    if (part.length < 2) return;
    const budget = Math.max(2, Math.round((maxPoints * part.length) / pts.length));
    segments.push(downsample(part, budget).map((p) => P(p).join(',')).join(' '));
  });
  return { segments, gapLines, start: P(pts[0]!), end: P(pts[pts.length - 1]!) };
}

/** Elevation over distance (km) – only points with elevation. */
export function elevationProfile(all: readonly TrackPoint[], gapMs = GAP_MS): { km: number; ele: number }[] {
  const pts = all.filter(usable);
  const out: { km: number; ele: number }[] = [];
  let km = 0;
  for (let i = 0; i < pts.length; i++) {
    if (i > 0 && !isGap(pts[i - 1]!, pts[i]!, gapMs)) km += haversineKm(pts[i - 1]!, pts[i]!);
    const e = pts[i]!.ele;
    if (e !== null) out.push({ km: Math.round(km * 1000) / 1000, ele: e });
  }
  return out;
}

/* ───────────── GPX import (untrusted input) ───────────── */

export const MAX_GPX_BYTES = 15 * 1024 * 1024;

export class GpxError extends Error {}

/**
 * Parses a GPX document. The file is untrusted: it is parsed as XML (no
 * scripts, no external entities in browsers), every point is validated, and
 * size/point limits apply.
 */
export function parseGpx(xml: string, parser: DOMParser = new DOMParser()): { name: string | null; points: TrackPoint[] } {
  if (xml.length > MAX_GPX_BYTES) throw new GpxError('Die Datei ist zu groß (max. 15 MB).');
  const doc = parser.parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new GpxError('Die Datei ist kein gültiges GPX/XML.');
  const root = doc.documentElement;
  if (!root || root.localName !== 'gpx') throw new GpxError('Die Datei ist keine GPX-Datei.');
  const nodes = [...Array.from(doc.getElementsByTagNameNS('*', 'trkpt')), ...Array.from(doc.getElementsByTagNameNS('*', 'rtept'))];
  if (!nodes.length) throw new GpxError('Die GPX-Datei enthält keine Streckenpunkte.');
  if (nodes.length > MAX_TRACK_POINTS) throw new GpxError(`Zu viele Punkte (${nodes.length}, max. ${MAX_TRACK_POINTS}).`);
  const child = (el: Element, name: string) => Array.from(el.children).find((c) => c.localName === name)?.textContent?.trim() ?? null;
  const points: TrackPoint[] = [];
  for (const el of nodes) {
    const lat = Number(el.getAttribute('lat'));
    const lon = Number(el.getAttribute('lon'));
    const eleText = child(el, 'ele');
    const timeText = child(el, 'time');
    const t = timeText ? Date.parse(timeText) : NaN;
    const ele = eleText !== null && eleText !== '' ? Number(eleText) : NaN;
    const parsed = trackPointSchema.safeParse({ t: Number.isFinite(t) && t >= 0 ? t : null, lat, lon, ele: Number.isFinite(ele) ? Math.round(ele * 10) / 10 : null, acc: null });
    if (parsed.success) points.push(parsed.data);
  }
  if (points.length < 2) throw new GpxError('Zu wenige gültige Punkte in der Datei.');
  const nameEl = Array.from(doc.getElementsByTagNameNS('*', 'name'))[0]?.textContent?.trim() ?? null;
  return { name: nameEl ? nameEl.slice(0, 100) : null, points };
}

export function formatDuration(ms: number | null): string {
  if (ms === null) return 'nicht verfügbar';
  const s = Math.round(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min ${String(s % 60).padStart(2, '0')} s`;
}
