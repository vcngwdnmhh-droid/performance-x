import { chromium, expect, test, type Page } from '@playwright/test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

async function onboard(page: Page) {
  await page.goto('./');
  await page.getByRole('button', { name: 'Einrichtung starten' }).click();
  await page.getByLabel('Name').fill('Body Test');
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: /Weiter/ }).click();
  await page.getByRole('button', { name: /PERFORMANCE X starten/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Body Test');
}

const model = (page: Page) => page.getByRole('img', { name: /3D-Anatomiemodell/ });
const loaded = (page: Page) => expect(page.getByText('3D-Modell wird geladen …')).toHaveCount(0, { timeout: 20_000 });

/** The app's own figure doing squats (8 s, own asset): no pictures of real people are needed. */
const FILM = join(import.meta.dirname, '../fixtures/squat-figure.webm');

/** Decodes the film to luma pictures for Chromium's fake camera. */
async function decode(page: Page): Promise<string[]> {
  await page.route('**/film.webm', (r) => r.fulfill({ contentType: 'video/webm', body: readFileSync(FILM) }));
  return page.evaluate(async () => {
    const v = document.createElement('video');
    v.muted = true;
    v.src = URL.createObjectURL(await (await fetch('./film.webm')).blob());
    await new Promise((r) => (v.onloadeddata = r));
    const c = document.createElement('canvas');
    c.width = 320;
    c.height = 320;
    const x = c.getContext('2d', { willReadFrequently: true })!;
    const out: string[] = [];
    for (let t = 0.2; t < 7.4; t += 0.1) {
      await new Promise((r) => {
        v.onseeked = r;
        v.currentTime = t;
      });
      x.drawImage(v, 0, 0, 320, 320);
      const d = x.getImageData(0, 0, 320, 320).data;
      let s = '';
      for (let i = 0; i < d.length; i += 4) s += String.fromCharCode(16 + Math.round((d[i]! * 0.3 + d[i + 1]! * 0.59 + d[i + 2]! * 0.11) * 0.86));
      out.push(btoa(s));
    }
    return out;
  });
}

test('anatomy: choose, isolate, layers, tap in the model, works offline afterwards', async ({ page, context }) => {
  await onboard(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
  await page.reload();
  await page.goto('./#/bodylab');
  await loaded(page);
  await page.getByLabel('Suche').fill('trizeps');
  await page.getByRole('button', { name: /Trizeps/ }).click();
  await expect(page.getByRole('heading', { name: 'Trizeps', exact: true })).toBeVisible();
  await expect(page.getByText('M. triceps brachii').first()).toBeVisible();
  await expect(page.getByText('Noch kein Training dafür eingetragen.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Passende Übungen' })).toBeVisible();
  await page.getByRole('button', { name: 'Allein zeigen' }).click();
  await expect(page.getByRole('button', { name: 'Alles zeigen' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Auswahl aufheben' }).click();
  await page.getByRole('button', { name: 'Vorn', exact: true }).click();
  await page.waitForTimeout(300);
  // The middle of the picture shows the front of the trunk.
  const box = (await model(page).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2 + 6, box.y + box.height * 0.42);
  await expect(page.getByRole('button', { name: 'Allein zeigen' })).toBeVisible();
  await page.getByRole('button', { name: 'Muskeln', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Muskeln', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Vergrößern' }).click();
  await context.setOffline(true);
  await page.reload();
  await loaded(page);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await context.setOffline(false);
});

test('muscle map shows documented sets only', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/bodylab/muskelkarte');
  await expect(page.getByText('In diesem Zeitraum ist nichts eingetragen')).toBeVisible();
  await page.goto('./#/training/nachtrag');
  await page.getByRole('button', { name: 'Übung', exact: true }).click();
  await page.getByPlaceholder(/Übung suchen/).fill('plank');
  await page.getByRole('dialog').getByRole('button').filter({ hasText: /Plank/ }).first().click();
  await page.getByLabel('Satz 1 Sek.').fill('45');
  await page.getByRole('button', { name: 'Einheit speichern' }).click();
  await expect(page).toHaveURL(/training\/einheit\//);
  await page.goto('./#/bodylab/muskelkarte');
  await loaded(page);
  await expect(page.getByText('In diesem Zeitraum ist nichts eingetragen')).toHaveCount(0);
  const trained = page.locator('button[aria-pressed]').filter({ hasNotText: 'nichts eingetragen' }).filter({ hasText: /\d$/ });
  expect(await trained.count()).toBeGreaterThan(0);
  await trained.first().click();
  await expect(page.getByText(/Zuletzt am/)).toBeVisible();
  await expect(page.getByText(/misst keine Muskelaktivierung/)).toBeVisible();
});

test('exercise animation: play, phases, speed; missing ones are marked honestly', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/bodylab/animationen');
  await page.getByLabel('Suche').fill('push-up');
  await page.getByRole('link', { name: /Pike/ }).first().click();
  await expect(page.getByText('Animation wird geladen …')).toHaveCount(0, { timeout: 20_000 });
  await page.getByRole('button', { name: 'Pause' }).click();
  // Let the label settle after pausing, then every click moves exactly one phase.
  await page.waitForTimeout(150);
  const label = page.getByText(/^[12]\/2/);
  const other = (await label.textContent())!.startsWith('1') ? [/^2\/2/, /^1\/2/] : [/^1\/2/, /^2\/2/];
  for (const expected of other) {
    await page.getByRole('button', { name: 'Nächste Phase' }).click();
    await expect(label).toHaveText(expected);
  }
  await page.getByRole('radio', { name: '¼×' }).click();
  await page.getByRole('button', { name: 'Abspielen' }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.goto('./#/uebungen/muscle-up');
  await expect(page.getByText(/noch keine geprüfte 3D-Animation/)).toBeVisible();
});

test('technique lab: video analysis counts, can be corrected and saves numbers only', async ({ page }) => {
  test.setTimeout(120_000);
  const foreign: string[] = [];
  await onboard(page);
  const own = new URL(page.url()).origin;
  page.on('request', (r) => !/^(blob|data):/.test(r.url()) && new URL(r.url()).origin !== own && foreign.push(r.url()));
  await page.goto('./#/bodylab/technik');
  await page.getByRole('radio', { name: 'Kniebeuge' }).click();
  await page.getByRole('radio', { name: 'Video' }).click();
  await page.getByLabel('Eigenes Video auswählen').setInputFiles(FILM);
  await page.getByRole('button', { name: 'Video auswerten' }).click();
  await expect(page.getByText('Auswertung', { exact: true })).toBeVisible({ timeout: 90_000 });
  await expect(page.getByText('Automatisch erkannt: 2')).toBeVisible();
  await expect(page.getByText(/Alle Winkel sind Schätzungen/)).toBeVisible();
  await page.getByRole('button', { name: 'Wiederholungen (korrigierbar) erhöhen' }).click();
  await page.getByRole('button', { name: 'Zahlen speichern' }).click();
  await expect(page.getByText('3 Wdh.')).toBeVisible();
  await expect(page.getByText(/korrigiert/)).toBeVisible();
  expect(foreign).toEqual([]);
  // Nothing that looks like a picture or video is stored.
  const kinds = await page.evaluate(async () => {
    const name = (await indexedDB.databases())[0]!.name!;
    const db = await new Promise<IDBDatabase>((r) => (indexedDB.open(name).onsuccess = (e) => r((e.target as IDBOpenDBRequest).result)));
    const rows = await new Promise<Record<string, unknown>[]>((r) => (db.transaction('techniqueResults').objectStore('techniqueResults').getAll().onsuccess = (e) => r((e.target as IDBRequest<Record<string, unknown>[]>).result)));
    return rows.map((x) => JSON.stringify(x).length);
  });
  expect(kinds).toHaveLength(1);
  expect(kinds[0]!).toBeLessThan(1500);
});

test('technique lab: live camera counts; denied camera is explained', async ({ baseURL }) => {
  test.setTimeout(120_000);
  const helper = await chromium.launch();
  const p = await (await helper.newContext({ baseURL: baseURL! })).newPage();
  await onboard(p);
  const frames = await decode(p);
  await p.goto('./#/bodylab/technik');
  await p.getByRole('button', { name: 'Kamera starten' }).click();
  await expect(p.getByRole('alert')).toContainText('wähle', { ignoreCase: true });
  await helper.close();

  const dir = mkdtempSync(join(tmpdir(), 'px-'));
  const file = join(dir, 'cam.y4m');
  const chroma = Buffer.alloc(2 * 160 * 160, 128);
  writeFileSync(file, Buffer.concat([Buffer.from('YUV4MPEG2 W320 H320 F10:1 Ip A1:1 C420jpeg\n'), ...frames.flatMap((f) => [Buffer.from('FRAME\n'), Buffer.from(f, 'base64'), chroma])]));
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${file}`] });
  try {
    const context = await browser.newContext({ baseURL: baseURL!, permissions: ['camera'] });
    const page = await context.newPage();
    await onboard(page);
    await page.goto('./#/bodylab/technik');
    await page.getByRole('radio', { name: 'Kniebeuge' }).click();
    await page.getByRole('button', { name: 'Kamera starten' }).click();
    await expect.poll(async () => Number(await page.getByTestId('count').textContent().catch(() => '0')), { timeout: 45_000 }).toBeGreaterThanOrEqual(2);
    await page.getByRole('button', { name: 'Beenden und auswerten' }).click();
    await expect(page.getByText(/Automatisch erkannt: \d/)).toBeVisible();
    // The camera is really off afterwards.
    expect(await page.evaluate(() => document.querySelector('video')?.srcObject ?? null)).toBeNull();
  } finally {
    await browser.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('technique lab: two videos side by side with the same phase', async ({ page }) => {
  test.setTimeout(150_000);
  await onboard(page);
  await page.goto('./#/bodylab/technik/vergleich');
  await page.getByRole('radio', { name: 'Kniebeuge' }).click();
  for (const l of ['Erstes Video', 'Zweites Video']) await page.locator('label', { hasText: l }).locator('input').setInputFiles(FILM);
  await page.getByRole('button', { name: 'Bewegungen auswerten' }).click();
  const slider = page.getByRole('slider');
  await expect(slider).toBeVisible({ timeout: 120_000 });
  await slider.fill('1');
  await expect(page.getByText('Bewegungsphase: Umkehrpunkt')).toBeVisible();
  const times = await page.evaluate(() => [...document.querySelectorAll('video')].map((v) => v.currentTime));
  expect(times[0]).toBeGreaterThan(0.5);
  expect(Math.abs(times[0]! - times[1]!)).toBeLessThan(0.3);
});

test('no V9 page overflows horizontally', async ({ page }, info) => {
  await onboard(page);
  const width = info.project.use.viewport!.width;
  for (const path of ['bodylab', 'bodylab?teil=trapezius-upper', 'bodylab/muskelkarte', 'bodylab/animationen', 'bodylab/technik', 'bodylab/technik/vergleich', 'uebungen/push-up']) {
    await page.goto(`./#/${path}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
  }
});
