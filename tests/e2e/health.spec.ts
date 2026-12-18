import { expect, test, type Page } from '@playwright/test';
import { deflateRawSync } from 'node:zlib';

async function onboard(page: Page) {
  await page.goto('./');
  await page.getByRole('button', { name: 'Einrichtung starten' }).click();
  await page.getByLabel('Name').fill('Health Test');
  await page.getByLabel('Alter (optional)').fill('17');
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: /Weiter/ }).click();
  await page.getByRole('button', { name: /PERFORMANCE X starten/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Health Test');
}

const W = 'Apple Watch';
const rec = (type: string, s: string, e: string, v: string | number, src = W) => `<Record type="${type}" sourceName="${src}" startDate="${s}" endDate="${e}" value="${v}"/>`;
const sleep = (s: string, e: string, stage: string) => rec('HKCategoryTypeIdentifierSleepAnalysis', s, e, `HKCategoryValueSleepAnalysis${stage}`);

/** Small but realistic export: 10 nights, resting HR, steps from two sources, a workout with route. */
function exportXml(): string {
  const r: string[] = ['<?xml version="1.0" encoding="UTF-8"?>', '<HealthData locale="de_DE">', '<Me HKCharacteristicTypeIdentifierDateOfBirth="2009-01-01"/>'];
  for (let d = 1; d <= 10; d++) {
    const day = `2026-12-${String(d + 1).padStart(2, '0')}`;
    const prev = `2026-12-${String(d).padStart(2, '0')}`;
    r.push(sleep(`${prev} 23:00:00 +0100`, `${day} 03:00:00 +0100`, 'AsleepCore'));
    r.push(sleep(`${day} 03:00:00 +0100`, `${day} 07:00:00 +0100`, 'AsleepREM'));
    r.push(rec('HKQuantityTypeIdentifierRestingHeartRate', `${day} 00:00:00 +0100`, `${day} 23:00:00 +0100`, 58 + (d % 3)));
    r.push(rec('HKQuantityTypeIdentifierStepCount', `${day} 10:00:00 +0100`, `${day} 10:30:00 +0100`, 4000));
    r.push(rec('HKQuantityTypeIdentifierStepCount', `${day} 10:05:00 +0100`, `${day} 10:40:00 +0100`, 3500, 'iPhone'));
  }
  r.push(`<Workout workoutActivityType="HKWorkoutActivityTypeRunning" duration="25" durationUnit="min" sourceName="${W}" startDate="2026-12-05 17:00:00 +0100" endDate="2026-12-05 17:25:00 +0100"><WorkoutStatistics type="HKQuantityTypeIdentifierDistanceWalkingRunning" sum="4.1" unit="km"/><WorkoutRoute><FileReference path="/workout-routes/route_1.gpx"/></WorkoutRoute></Workout>`);
  r.push('</HealthData>');
  return r.join('\n');
}
const GPX = `<gpx><trk><trkseg>${Array.from({ length: 20 }, (_, i) => `<trkpt lat="50.${String(i).padStart(3, '0')}" lon="8.0"><ele>100</ele><time>2026-12-05T16:${String(i).padStart(2, '0')}:00Z</time></trkpt>`).join('')}</trkseg></trk></gpx>`;

function zip(files: Record<string, string>): Buffer {
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const data = Buffer.from(content);
    const comp = deflateRawSync(data);
    const n = Buffer.from(name);
    const l = Buffer.alloc(30);
    l.writeUInt32LE(0x04034b50, 0);
    l.writeUInt16LE(8, 8);
    l.writeUInt32LE(comp.length, 18);
    l.writeUInt32LE(data.length, 22);
    l.writeUInt16LE(n.length, 26);
    parts.push(l, n, comp);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(8, 10);
    c.writeUInt32LE(comp.length, 20);
    c.writeUInt32LE(data.length, 24);
    c.writeUInt16LE(n.length, 28);
    c.writeUInt32LE(offset, 42);
    central.push(c, n);
    offset += 30 + n.length + comp.length;
  }
  const cd = Buffer.concat(central);
  const e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0);
  e.writeUInt16LE(Object.keys(files).length, 8);
  e.writeUInt16LE(Object.keys(files).length, 10);
  e.writeUInt32LE(cd.length, 12);
  e.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, cd, e]);
}

test('Apple Health ZIP is imported in the worker, previewed, saved and not duplicated', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/gesundheit/import');
  const file = { name: 'export.zip', mimeType: 'application/zip', buffer: zip({ 'apple_health_export/export.xml': exportXml(), 'apple_health_export/workout-routes/route_1.gpx': GPX }) };
  await page.getByLabel('Apple-Health-Export auswählen').setInputFiles(file);
  const dlg = page.getByRole('dialog', { name: 'Vorschau' });
  await expect(dlg.getByText('10 Nächte')).toBeVisible({ timeout: 20_000 });
  await expect(dlg.getByText('1 Workouts')).toBeVisible();
  await dlg.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText(/10 Nächte, 1 Workouts, 1 Routen/)).toBeVisible();
  // Re-import → same data, no duplicates.
  await page.getByRole('button', { name: 'Fertig' }).click();
  await page.getByLabel('Apple-Health-Export auswählen').setInputFiles(file);
  await page.getByRole('dialog', { name: 'Vorschau' }).getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText(/Import gespeichert/)).toBeVisible();
  await page.goto('./#/gesundheit/schlaf');
  await page.getByRole('radio', { name: '30 Nächte' }).click();
  await expect(page.getByText('In der Empfehlung')).toBeVisible();
  await expect(page.locator('li', { hasText: /Schätzung der Uhr/ })).toHaveCount(10);
  // Steps: watch beats iPhone in the same hour → 4000, not 7500.
  await page.goto('./#/gesundheit');
  await expect(page.getByText('4.000')).toBeVisible();
  // Route shows up under Strecken.
  await page.goto('./#/analyse/strecken');
  await expect(page.getByText(/Laufen 05\.12\.2026/)).toBeVisible();
  // With an import history the pages must still fit the phone width.
  const width = page.viewportSize()?.width ?? 0;
  for (const r of ['gesundheit/import', 'gesundheit', 'gesundheit/schlaf', 'gesundheit/labor', 'gesundheit/bericht']) {
    await page.goto(`./#/${r}`);
    await expect(page.locator('main h1').first()).toBeVisible();
    expect(await page.evaluate((w) => document.documentElement.scrollWidth - w, width), `overflow on #/${r} with data`).toBeLessThanOrEqual(1);
  }
});

test('import can be cancelled and wrong files are rejected', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/gesundheit/import');
  await page.getByLabel('Apple-Health-Export auswählen').setInputFiles({ name: 'foto.zip', mimeType: 'application/zip', buffer: zip({ 'bild.txt': 'x' }) });
  await expect(page.getByText(/keine export.xml/)).toBeVisible({ timeout: 15_000 });
  await page.getByLabel('Apple-Health-Export auswählen').setInputFiles({ name: 'x.xml', mimeType: 'text/xml', buffer: Buffer.from('hallo') });
  await expect(page.getByText(/weder ein Apple-Health-Export/)).toBeVisible({ timeout: 15_000 });
});

test('diary, manual sleep and recovery work without any import', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/gesundheit');
  await expect(page.getByText('zu wenig Daten')).toBeVisible();
  await page.getByRole('button', { name: 'Eintragen' }).click();
  await page.getByRole('dialog').getByLabel('Eingeschlafen').fill('22:30');
  await page.getByRole('dialog').getByLabel('Aufgewacht', { exact: true }).fill('07:00');
  await page.getByRole('dialog').getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('8 h 30 min').first()).toBeVisible();
  await page.goto('./#/gesundheit/tagebuch');
  await page.getByRole('radiogroup', { name: /Energie/ }).getByRole('radio', { name: '4' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('Tagebuch gespeichert.')).toBeVisible();
  await page.goto('./#/gesundheit');
  await expect(page.getByText('gut erholt')).toBeVisible();
  await page.goto('./#/gesundheit/tagebuch');
  await page.getByRole('switch', { name: 'Ich bin krank' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText(/Gute Besserung/)).toBeVisible();
  await page.goto('./#/gesundheit');
  await expect(page.getByText('eher erschöpft')).toBeVisible();
});

test('shortcut JSON can be pasted', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/gesundheit/import');
  await page.getByLabel('oder einfügen').fill(JSON.stringify({ format: 'performance-x-health', version: 1, samples: [{ type: 'restingHr', start: '2026-12-17T00:00:00+01:00', end: '2026-12-17T23:00:00+01:00', value: 57 }] }));
  await page.getByRole('button', { name: 'Eingefügtes prüfen' }).click();
  await page.getByRole('dialog', { name: 'Vorschau' }).getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText(/1 Tageswerte/)).toBeVisible();
});

test('no V6 page overflows horizontally', async ({ page }) => {
  await onboard(page);
  const width = page.viewportSize()?.width ?? 0;
  for (const r of ['gesundheit', 'gesundheit/schlaf', 'gesundheit/tagebuch', 'gesundheit/import', 'gesundheit/labor', 'gesundheit/bericht']) {
    await page.goto(`./#/${r}`);
    await expect(page.locator('main h1').first()).toBeVisible();
    const over = await page.evaluate((w) => document.documentElement.scrollWidth - w, width);
    expect(over, `horizontal overflow on #/${r}`).toBeLessThanOrEqual(1);
  }
});
