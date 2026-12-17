import { expect, test, type Page } from '@playwright/test';

async function onboard(page: Page) {
  await page.goto('./');
  await page.getByRole('button', { name: 'Einrichtung starten' }).click();
  await page.getByLabel('Name').fill('Analyse Test');
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: /Weiter/ }).click();
  await page.getByRole('button', { name: /PERFORMANCE X starten/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Analyse Test');
}

/** Logs a past session with one exercise and one set via "Nachtragen". */
async function logSession(page: Page, reps: string, time = '17:00') {
  await page.goto('./#/training/nachtrag');
  await page.getByLabel('Startzeit').fill(time);
  await page.getByRole('button', { name: 'Übung' }).click();
  await page.getByPlaceholder(/Übung suchen/).fill('Liegestütz');
  await page.getByRole('dialog').getByRole('button', { name: /^Liegestütz\b/ }).first().click();
  await page.getByLabel('Satz 1 Wdh.').fill(reps);
  await page.getByRole('button', { name: 'Einheit speichern' }).click();
  await expect(page.getByText('Einheit nachgetragen.').last()).toBeVisible();
  // The app redirects to the new session – wait for it before navigating on.
  await expect(page).toHaveURL(/#\/training\/einheit\//);
}

test('analysis, records, set correction and wrapped use real data', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/analyse');
  await expect(page.getByText('Noch keine abgeschlossenen Einheiten')).toBeVisible();
  await logSession(page, '10', '08:00');
  await logSession(page, '14', '18:00');

  await page.goto('./#/analyse');
  const overview = page.locator('section', { has: page.getByRole('heading', { name: 'Übersicht' }) });
  await expect(overview.getByText('Einheiten', { exact: true })).toBeVisible();
  await expect(overview).toContainText('24'); // reps 10 + 14
  await expect(page.getByText('Neueste Rekorde')).toBeVisible();

  await page.goto('./#/analyse/rekorde');
  await expect(page.getByText('14 Wdh.').first()).toBeVisible();

  // Correct the best set → record recalculated.
  await page.goto('./#/training/verlauf');
  await page.getByRole('main').getByRole('link', { name: /Training/ }).first().click();
  await page.getByRole('button', { name: /Satz 1 korrigieren/ }).click();
  await page.getByRole('dialog').getByLabel('Wiederholungen').fill('9');
  await page.getByRole('dialog').getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText(/Satz korrigiert/)).toBeVisible();
  await page.goto('./#/analyse/rekorde');
  await expect(page.getByText('10 Wdh.').first()).toBeVisible();

  await page.goto('./#/analyse/rueckblick');
  await expect(page.getByText(/Einheiten?$/).first()).toBeVisible();
  await page.getByRole('button', { name: 'Weiter' }).click();
  await expect(page.getByText('Trainingszeit')).toBeVisible();
});

test('goals: validation, create, complete, archive list', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/analyse/ziele');
  await page.getByRole('button', { name: 'Neues Ziel' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('alert')).toContainText('Bitte');
  await page.getByLabel('Art des Ziels').selectOption('custom');
  await page.getByRole('dialog').getByLabel('Titel').fill('Handstand an der Wand 30 s');
  await page.getByRole('dialog').getByRole('button', { name: 'Zwischenziel' }).click();
  await page.getByLabel('Zwischenziel 1', { exact: true }).fill('Erste 10 s');
  await page.getByRole('dialog').getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Handstand an der Wand 30 s' })).toBeVisible();
  const ms = page.getByRole('checkbox', { name: /Zwischenziel Erste 10 s/ });
  await ms.click(); // saved to the database, then shown as checked
  await expect(ms).toBeChecked();
  await page.getByRole('button', { name: 'Erledigt' }).click();
  await expect(page.getByText('Keine aktiven Ziele')).toBeVisible();
  await page.getByRole('button', { name: /Erledigte & archivierte/ }).click();
  await expect(page.getByText('Handstand an der Wand 30 s')).toBeVisible();
});

test('GPX import draws a route with distance and elevation', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/analyse/strecken');
  const pts = Array.from({ length: 30 }, (_, i) => `<trkpt lat="${(50 + i * 0.001).toFixed(4)}" lon="8.0000"><ele>${100 + i}</ele><time>2026-12-01T10:${String(i).padStart(2, '0')}:00Z</time></trkpt>`).join('');
  const gpx = `<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Testrunde</name><trkseg>${pts}</trkseg></trk></gpx>`;
  await page.getByLabel('GPX-Datei auswählen').setInputFiles({ name: 'runde.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(gpx) });
  await expect(page.getByRole('heading', { level: 1, name: 'Testrunde' })).toBeVisible();
  await expect(page.getByRole('img', { name: /Streckenverlauf, 3,2\d* km/ })).toBeVisible();
  await expect(page.getByText('Höhenprofil')).toBeVisible();
  await page.getByRole('button', { name: 'Strecke löschen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
  await expect(page.getByText('Noch keine Strecken')).toBeVisible();
});

test('rejects an invalid GPX file', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/analyse/strecken');
  await page.getByLabel('GPX-Datei auswählen').setInputFiles({ name: 'boese.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from('<html><script>alert(1)</script></html>') });
  await expect(page.getByText('Die Datei ist keine GPX-Datei.')).toBeVisible();
});

test('exports CSV and opens the printable report', async ({ page }) => {
  await onboard(page);
  await logSession(page, '12');
  await page.goto('./#/analyse/export');
  const [csv] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Alle Sätze (CSV)' }).click()]);
  expect(csv.suggestedFilename()).toMatch(/^performance-x-saetze-\d{4}-\d{2}-\d{2}\.csv$/);
  const { readFile } = await import('node:fs/promises');
  const text = await readFile((await csv.path())!, 'utf-8');
  expect(text).toContain('Datum;Einheit;Nachgetragen');
  expect(text).toContain(';12;');
  await page.getByRole('link', { name: 'Bericht öffnen' }).click();
  await expect(page.getByText('PERFORMANCE X · Leistungsbericht')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Drucken / Als PDF sichern' })).toBeVisible();
});

test('statistics cards can be hidden and the layout persists', async ({ page }) => {
  await onboard(page);
  await logSession(page, '8');
  await page.goto('./#/analyse');
  await expect(page.getByRole('heading', { name: 'Muskelgruppen' })).toBeVisible();
  await page.getByRole('button', { name: 'Anpassen' }).click();
  await page.getByRole('dialog').getByRole('switch', { name: 'Muskelgruppen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Muskelgruppen' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Übersicht' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Muskelgruppen' })).toHaveCount(0);
});

test('no V4 page overflows horizontally', async ({ page }) => {
  await onboard(page);
  await logSession(page, '11');
  const width = page.viewportSize()?.width ?? 0;
  for (const r of ['analyse', 'analyse/rekorde', 'analyse/ziele', 'analyse/rueckblick', 'analyse/strecken', 'analyse/export', 'analyse/bericht?zeitraum=30']) {
    await page.goto(`./#/${r}`);
    await expect(page.locator('main h1, main [class*="px-display"]').first()).toBeVisible();
    const over = await page.evaluate((w) => document.documentElement.scrollWidth - w, width);
    expect(over, `horizontal overflow on #/${r}`).toBeLessThanOrEqual(1);
  }
});
