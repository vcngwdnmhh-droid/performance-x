import type { TrackPoint } from '@/validation/performance';
import type { HealthMetric } from '@/validation/health';
import { parseHealthDate, type HealthAggregator, type SleepKind } from './aggregate';

/**
 * Streaming reader for Apple Health's export.xml (ADR-033). Text arrives in
 * chunks; only <Record> and <Workout> elements are extracted with a small
 * attribute parser – no DOM, constant memory. The file is untrusted: unknown
 * types are skipped, every value is checked by the aggregator. Personal
 * characteristics (<Me …>, birth date) are never read.
 */

const QUANTITY: Record<string, HealthMetric> = {
  HKQuantityTypeIdentifierStepCount: 'steps',
  HKQuantityTypeIdentifierDistanceWalkingRunning: 'distance',
  HKQuantityTypeIdentifierRestingHeartRate: 'restingHr',
  HKQuantityTypeIdentifierHeartRateVariabilitySDNN: 'hrv',
  HKQuantityTypeIdentifierHeartRate: 'heartRate',
};

const SLEEP: Record<string, SleepKind> = {
  HKCategoryValueSleepAnalysisInBed: 'inBed',
  HKCategoryValueSleepAnalysisAsleep: 'asleep',
  HKCategoryValueSleepAnalysisAsleepUnspecified: 'asleep',
  HKCategoryValueSleepAnalysisAsleepCore: 'core',
  HKCategoryValueSleepAnalysisAsleepDeep: 'deep',
  HKCategoryValueSleepAnalysisAsleepREM: 'rem',
  HKCategoryValueSleepAnalysisAwake: 'awake',
};

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e: string) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : (ENTITIES[e] ?? '')));

export function attributes(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /([A-Za-z_][\w.-]*)="([^"]*)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(tag))) out[m[1]!] = decode(m[2]!);
  return out;
}

/** Distance in km from Apple units. */
export function toKm(value: number, unit: string | undefined): number | null {
  switch ((unit ?? 'km').toLowerCase()) {
    case 'km':
      return value;
    case 'm':
      return value / 1000;
    case 'mi':
      return value * 1.609344;
    case 'yd':
      return value * 0.0009144;
    case 'ft':
      return value * 0.0003048;
    default:
      return null;
  }
}

export class AppleXmlScanner {
  private buf = '';
  constructor(readonly agg: HealthAggregator) {}

  push(text: string) {
    this.buf += text;
    let pos = 0;
    for (;;) {
      const r = this.buf.indexOf('<Record ', pos);
      const w = this.buf.indexOf('<Workout ', pos);
      const start = r === -1 ? w : w === -1 ? r : Math.min(r, w);
      if (start === -1) {
        // Keep a short tail – a tag may be split between chunks.
        pos = Math.max(pos, this.buf.length - 16);
        break;
      }
      const isWorkout = start === w;
      const tagEnd = this.buf.indexOf('>', start);
      if (tagEnd === -1) {
        pos = start;
        break;
      }
      const openTag = this.buf.slice(start, tagEnd + 1);
      let end = tagEnd + 1;
      let inner = '';
      if (!openTag.endsWith('/>')) {
        const close = isWorkout ? '</Workout>' : '</Record>';
        const c = this.buf.indexOf(close, tagEnd);
        if (c === -1) {
          pos = start;
          break;
        }
        inner = this.buf.slice(tagEnd + 1, c);
        end = c + close.length;
      }
      if (isWorkout) this.workout(openTag, inner);
      else this.record(openTag);
      pos = end;
    }
    this.buf = this.buf.slice(pos);
  }

  private record(tag: string) {
    const a = attributes(tag);
    const type = a.type ?? '';
    const source = (a.sourceName ?? 'Unbekannt').slice(0, 80);
    const start = a.startDate ? parseHealthDate(a.startDate) : null;
    const end = a.endDate ? parseHealthDate(a.endDate) : null;
    if (!start || !end) return this.agg.ignore();
    const metric = QUANTITY[type];
    if (metric) {
      let v = Number(a.value);
      if (metric === 'distance') v = toKm(v, a.unit) ?? NaN;
      return this.agg.addQuantity(metric, start, v, source);
    }
    if (type === 'HKCategoryTypeIdentifierSleepAnalysis') {
      const kind = SLEEP[a.value ?? ''];
      if (!kind) return this.agg.ignore();
      return this.agg.addSleep({ start, end, kind, source });
    }
    this.agg.ignore();
  }

  private workout(tag: string, inner: string) {
    const a = attributes(tag);
    const start = a.startDate ? parseHealthDate(a.startDate) : null;
    const end = a.endDate ? parseHealthDate(a.endDate) : null;
    if (!start || !end) return this.agg.ignore();
    let duration = Number(a.duration);
    if ((a.durationUnit ?? 'min') === 's') duration /= 60;
    if ((a.durationUnit ?? 'min') === 'h') duration *= 60;
    if (!Number.isFinite(duration)) duration = (end.ms - start.ms) / 60_000;
    let km: number | null = a.totalDistance ? toKm(Number(a.totalDistance), a.totalDistanceUnit) : null;
    if (km === null) {
      // Newer exports: <WorkoutStatistics type="…Distance…" sum="5.2" unit="km"/>
      const stat = /<WorkoutStatistics[^>]*type="HKQuantityTypeIdentifierDistance[^"]*"[^>]*>/.exec(inner);
      if (stat) {
        const s = attributes(stat[0]);
        km = toKm(Number(s.sum), s.unit);
      }
    }
    const route = /<FileReference[^>]*path="([^"]+)"/.exec(inner);
    this.agg.addWorkout({
      type: (a.workoutActivityType ?? 'HKWorkoutActivityTypeOther').slice(0, 80),
      start,
      end,
      durationMin: Math.round(duration * 10) / 10,
      distanceKm: km !== null && Number.isFinite(km) && km >= 0 && km < 1000 ? Math.round(km * 100) / 100 : null,
      source: (a.sourceName ?? 'Unbekannt').slice(0, 80),
      routePath: route ? decode(route[1]!) : null,
    });
  }
}

/** Minimal GPX reader for the worker (no DOMParser there). Apple route files are regular. */
export function parseGpxText(text: string, maxPoints = 50_000): TrackPoint[] {
  const out: TrackPoint[] = [];
  const re = /<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) && out.length < maxPoints) {
    const a = attributes(m[1]!);
    const lat = Number(a.lat);
    const lon = Number(a.lon);
    if (!(lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180)) continue;
    const ele = /<ele>([^<]+)<\/ele>/.exec(m[2]!);
    const time = /<time>([^<]+)<\/time>/.exec(m[2]!);
    const e = ele ? Number(ele[1]) : NaN;
    const t = time ? Date.parse(time[1]!) : NaN;
    out.push({ lat, lon, ele: Number.isFinite(e) && e > -500 && e < 9000 ? Math.round(e * 10) / 10 : null, t: Number.isFinite(t) && t >= 0 ? t : null, acc: null });
  }
  return out;
}
