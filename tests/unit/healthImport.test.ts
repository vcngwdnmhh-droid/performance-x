// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { deflateRawSync } from 'node:zlib';
import { HealthAggregator, buildNights, nightKey, parseHealthDate } from '@/modules/health/aggregate';
import { AppleXmlScanner, attributes, parseGpxText, toKm } from '@/modules/health/appleXml';
import { listZip, ZipError } from '@/modules/health/zip';
import { runAppleImport } from '@/modules/health/importRun';

const W = 'Apple Watch von Test';
const P = 'iPhone von Test';
const rec = (type: string, start: string, end: string, value: string | number, source = W, unit = '') =>
  `<Record type="${type}" sourceName="${source}" unit="${unit}" creationDate="${end}" startDate="${start}" endDate="${end}" value="${value}"/>`;

const XML = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<HealthData locale="de_DE">',
  '<Me HKCharacteristicTypeIdentifierDateOfBirth="2009-05-01" HKCharacteristicTypeIdentifierBiologicalSex="HKBiologicalSexMale"/>',
  // Steps: same hour from Watch (900) and iPhone (700) → 900 counted; another hour iPhone only (300)
  rec('HKQuantityTypeIdentifierStepCount', '2026-12-10 08:00:00 +0100', '2026-12-10 08:30:00 +0100', 900),
  rec('HKQuantityTypeIdentifierStepCount', '2026-12-10 08:05:00 +0100', '2026-12-10 08:40:00 +0100', 700, P),
  rec('HKQuantityTypeIdentifierStepCount', '2026-12-10 12:00:00 +0100', '2026-12-10 12:20:00 +0100', 300, P),
  // Distance in miles
  rec('HKQuantityTypeIdentifierDistanceWalkingRunning', '2026-12-10 08:00:00 +0100', '2026-12-10 08:30:00 +0100', 1, P, 'mi'),
  // Heart rate with nested metadata (not self-closing)
  `<Record type="HKQuantityTypeIdentifierHeartRate" sourceName="${W}" unit="count/min" startDate="2026-12-10 09:00:00 +0100" endDate="2026-12-10 09:00:00 +0100" value="60"><MetadataEntry key="HKMetadataKeyHeartRateMotionContext" value="1"/></Record>`,
  rec('HKQuantityTypeIdentifierHeartRate', '2026-12-10 10:00:00 +0100', '2026-12-10 10:00:00 +0100', 100, W, 'count/min'),
  rec('HKQuantityTypeIdentifierRestingHeartRate', '2026-12-10 00:00:00 +0100', '2026-12-10 23:59:00 +0100', 58, W, 'count/min'),
  rec('HKQuantityTypeIdentifierRestingHeartRate', '2026-12-10 00:00:00 +0100', '2026-12-10 23:59:00 +0100', 64, 'Fremde App'),
  rec('HKQuantityTypeIdentifierHeartRateVariabilitySDNN', '2026-12-10 03:00:00 +0100', '2026-12-10 03:01:00 +0100', 70, W, 'ms'),
  // Body data must be ignored
  rec('HKQuantityTypeIdentifierBodyMass', '2026-12-10 07:00:00 +0100', '2026-12-10 07:00:00 +0100', 60, P, 'kg'),
  // Sleep night to 2026-12-11: iPhone in bed, watch stages; a nap on the 11th afternoon
  rec('HKCategoryTypeIdentifierSleepAnalysis', '2026-12-10 22:30:00 +0100', '2026-12-11 07:00:00 +0100', 'HKCategoryValueSleepAnalysisInBed', P),
  rec('HKCategoryTypeIdentifierSleepAnalysis', '2026-12-10 23:00:00 +0100', '2026-12-11 02:00:00 +0100', 'HKCategoryValueSleepAnalysisAsleepCore'),
  rec('HKCategoryTypeIdentifierSleepAnalysis', '2026-12-11 02:00:00 +0100', '2026-12-11 03:30:00 +0100', 'HKCategoryValueSleepAnalysisAsleepDeep'),
  rec('HKCategoryTypeIdentifierSleepAnalysis', '2026-12-11 03:30:00 +0100', '2026-12-11 03:40:00 +0100', 'HKCategoryValueSleepAnalysisAwake'),
  rec('HKCategoryTypeIdentifierSleepAnalysis', '2026-12-11 03:40:00 +0100', '2026-12-11 06:40:00 +0100', 'HKCategoryValueSleepAnalysisAsleepREM'),
  rec('HKCategoryTypeIdentifierSleepAnalysis', '2026-12-11 14:00:00 +0100', '2026-12-11 14:40:00 +0100', 'HKCategoryValueSleepAnalysisAsleepUnspecified', P),
  `<Workout workoutActivityType="HKWorkoutActivityTypeRunning" duration="30.5" durationUnit="min" sourceName="${W}" startDate="2026-12-12 17:00:00 +0100" endDate="2026-12-12 17:30:30 +0100">`,
  '<WorkoutStatistics type="HKQuantityTypeIdentifierDistanceWalkingRunning" startDate="x" endDate="y" sum="5.2" unit="km"/>',
  '<WorkoutRoute sourceName="x"><FileReference path="/workout-routes/route_2026-12-12_5.30pm.gpx"/></WorkoutRoute>',
  '</Workout>',
  '</HealthData>',
].join('\n');

const GPX = `<?xml version="1.0"?><gpx><trk><trkseg>${Array.from({ length: 5 }, (_, i) => `<trkpt lon="8.${i}" lat="50.0${i}"><ele>${100 + i}</ele><time>2026-12-12T16:0${i}:00Z</time></trkpt>`).join('')}</trkseg></trk></gpx>`;

/** Builds a real ZIP (deflate) in memory. */
function zip(files: Record<string, string>): Blob {
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const data = Buffer.from(content, 'utf8');
    const comp = deflateRawSync(data);
    const nameB = Buffer.from(name, 'utf8');
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameB.length, 26);
    parts.push(local, nameB, comp);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(20, 4);
    c.writeUInt16LE(20, 6);
    c.writeUInt16LE(8, 10);
    c.writeUInt32LE(comp.length, 20);
    c.writeUInt32LE(data.length, 24);
    c.writeUInt16LE(nameB.length, 28);
    c.writeUInt32LE(offset, 42);
    central.push(c, nameB);
    offset += 30 + nameB.length + comp.length;
  }
  const cd = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(Object.keys(files).length, 8);
  eocd.writeUInt16LE(Object.keys(files).length, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return new Blob([...parts, cd, eocd].map((b) => new Uint8Array(b)));
}

describe('health dates', () => {
  it('parses Apple and ISO formats and keeps local wall-clock time', () => {
    const a = parseHealthDate('2026-12-10 23:30:00 +0100')!;
    expect(a).toMatchObject({ local: '2026-12-10 23:30', date: '2026-12-10', hour: 23 });
    expect(a.ms).toBe(Date.UTC(2026, 11, 10, 22, 30));
    expect(parseHealthDate('2026-12-10T08:00:00Z')!.ms).toBe(Date.UTC(2026, 11, 10, 8));
    expect(parseHealthDate('kaputt')).toBeNull();
  });

  it('assigns sleep to the wake-up night', () => {
    expect(nightKey(parseHealthDate('2026-12-11 07:00:00 +0100')!)).toBe('2026-12-11');
    expect(nightKey(parseHealthDate('2026-12-10 23:30:00 +0100')!)).toBe('2026-12-11');
  });

  it('decodes attributes and converts distance units', () => {
    expect(attributes('<Record sourceName="A &amp; B" value="3"/>')).toEqual({ sourceName: 'A & B', value: '3' });
    expect(toKm(1, 'mi')).toBeCloseTo(1.609, 3);
    expect(toKm(500, 'm')).toBe(0.5);
    expect(toKm(1, 'parsec')).toBeNull();
  });
});

describe('Apple export parsing', () => {
  const parse = (chunkSize: number) => {
    const agg = new HealthAggregator();
    const s = new AppleXmlScanner(agg);
    for (let i = 0; i < XML.length; i += chunkSize) s.push(XML.slice(i, i + chunkSize));
    return agg.result();
  };

  it('gives the same result regardless of chunk boundaries', () => {
    expect(parse(7)).toEqual(parse(100_000));
  });

  it('dedupes steps per hour, aggregates heart rate, prefers the watch, ignores body data', () => {
    const r = parse(13);
    const day = (m: string) => r.days.find((d) => d.metric === m && d.date === '2026-12-10');
    expect(day('steps')!.value).toBe(1200); // 900 (watch beats iPhone in the same hour) + 300
    expect(day('distance')!.value).toBeCloseTo(1.61, 2);
    expect(day('heartRate')).toMatchObject({ value: 80, min: 60, max: 100, count: 2 });
    expect(day('restingHr')).toMatchObject({ value: 58, sources: [W] });
    expect(day('hrv')!.value).toBe(70);
    expect(r.days.some((d) => (d.metric as string) === 'bodyMass')).toBe(false);
    expect(r.ignored).toBeGreaterThanOrEqual(1);
    expect(JSON.stringify(r)).not.toContain('2009-05-01'); // birth date never read
  });

  it('builds the night from watch stages, keeps in-bed time and drops the nap', () => {
    const n = parse(50).nights;
    expect(n).toHaveLength(1);
    expect(n[0]).toMatchObject({ date: '2026-12-11', start: '2026-12-10 23:00', end: '2026-12-11 06:40', source: W, inBedMin: 510, awakeMin: 10 });
    expect(n[0]!.stages).toEqual({ core: 180, deep: 90, rem: 180 });
    expect(n[0]!.asleepMin).toBe(450);
  });

  it('reads workouts with distance and route reference', () => {
    const w = parse(50).workouts[0]!;
    expect(w).toMatchObject({ label: 'Laufen', durationMin: 30.5, distanceKm: 5.2, routePath: '/workout-routes/route_2026-12-12_5.30pm.gpx' });
  });

  it('nights without any asleep sample are skipped', () => {
    const t = (s: string) => parseHealthDate(s)!;
    expect(buildNights([{ start: t('2026-12-10 22:00:00 +0100'), end: t('2026-12-11 06:00:00 +0100'), kind: 'inBed', source: P }])).toEqual([]);
  });
});

describe('zip + full import run', () => {
  it('imports a real ZIP export including the workout route', async () => {
    const file = zip({ 'apple_health_export/export.xml': XML, 'apple_health_export/workout-routes/route_2026-12-12_5.30pm.gpx': GPX });
    const entries = await listZip(file);
    expect(entries.map((e) => e.name)).toContain('apple_health_export/export.xml');
    const progress: number[] = [];
    const out = await runAppleImport(file, (d) => progress.push(d));
    expect(out.nights).toHaveLength(1);
    expect(out.routes).toHaveLength(1);
    expect(out.routes[0]!.points).toHaveLength(5);
    expect(progress.length).toBeGreaterThan(0);
  });

  it('accepts a plain export.xml and rejects other files', async () => {
    const out = await runAppleImport(new Blob([XML]));
    expect(out.counts.sleep).toBe(6);
    await expect(runAppleImport(new Blob(['hallo welt']))).rejects.toThrow(/weder/);
    await expect(runAppleImport(zip({ 'foo.txt': 'x' }))).rejects.toThrow(/keine export.xml/);
    await expect(listZip(new Blob([new Uint8Array([0x50, 0x4b, 3, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])]))).rejects.toThrow(ZipError);
  });

  it('cancels on request', async () => {
    await expect(runAppleImport(new Blob([XML]), () => undefined, { cancelled: true })).rejects.toThrow('Abgebrochen.');
  });

  it('parses GPX text without DOM', () => {
    expect(parseGpxText(GPX)[0]).toMatchObject({ lat: 50, lon: 8, ele: 100 });
    expect(parseGpxText('<trkpt lat="999" lon="1"></trkpt>')).toEqual([]);
  });
});
