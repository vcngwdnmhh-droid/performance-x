import { chromium, expect, test, type Page } from '@playwright/test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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

/** Films the app's own squat animation: no pictures of real people are needed for the tests. */
async function filmSquat(page: Page, seconds: number): Promise<{ webm: Buffer; frames: string[] }> {
  await page.goto('./#/uebungen/bodyweight-squat');
  await expect(page.getByText('Animation wird geladen …')).toHaveCount(0, { timeout: 20_000 });
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Nächste Phase' }).click();
  await page.getByRole('button', { name: 'Nächste Phase' }).click();
  await page.getByRole('button', { name: 'Abspielen' }).click();
  return page
    .evaluate(async (sec) => {
      const src = document.querySelector('canvas')!;
      const v = document.createElement('video');
      v.muted = true;
      v.srcObject = src.captureStream(30);
      await v.play();
      const c = document.createElement('canvas');
      c.width = 480;
      c.height = 480;
      const x = c.getContext('2d', { willReadFrequently: true })!;
      const rec = new MediaRecorder(c.captureStream(30), { mimeType: 'video/webm;codecs=vp8', videoBitsPerSecond: 4_000_000 });
      const parts: Blob[] = [];
      rec.ondataavailable = (e) => parts.push(e.data);
      const frames: string[] = [];
      const t0 = performance.now();
      let next = 0;
      rec.start();
      await new Promise<void>((done) => {
        const draw = () => {
          const t = (performance.now() - t0) / 1000;
          x.fillStyle = '#c9ced8';
          x.fillRect(0, 0, 480, 480);
          const f = Math.min(480 / v.videoWidth, 480 / v.videoHeight) * 0.95;
          x.drawImage(v, (480 - v.videoWidth * f) / 2, (480 - v.videoHeight * f) / 2, v.videoWidth * f, v.videoHeight * f);
          // Ten pictures per second for the fake camera (luma only).
          if (t >= next) {
            next += 0.1;
            const d = x.getImageData(0, 0, 480, 480).data;
            let s = '';
            for (let i = 0; i < d.length; i += 4) s += String.fromCharCode(16 + Math.round((d[i]! * 0.3 + d[i + 1]! * 0.59 + d[i + 2]! * 0.11) * 0.86));
            frames.push(btoa(s));
          }
          if (t < sec) requestAnimationFrame(draw);
          else done();
        };
        draw();
      });
      const stopped = new Promise((r) => (rec.onstop = r));
      rec.stop();
      await stopped;
      const url = await new Promise<string>((r) => {
        const f = new FileReader();
        f.onload = () => r(f.result as string);
        f.readAsDataURL(new Blob(parts));
      });
      return { webm: url.slice(url.indexOf(',') + 1), frames };
    }, seconds)
    .then((r) => ({ webm: Buffer.from(r.webm, 'base64'), frames: r.frames }));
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
  await page.getByRole('button', { name: 'Nächste Phase' }).click();
  const first = await page.getByText(/^[12]\/2/).textContent();
  await page.getByRole('button', { name: 'Nächste Phase' }).click();
  await expect(page.getByText(/^[12]\/2/)).not.toHaveText(first!);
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
  const { webm } = await filmSquat(page, 8);
  await page.goto('./#/bodylab/technik');
  await page.getByRole('radio', { name: 'Kniebeuge' }).click();
  await page.getByRole('radio', { name: 'Video' }).click();
  await page.getByLabel('Eigenes Video auswählen').setInputFiles({ name: 'squat.webm', mimeType: 'video/webm', buffer: webm });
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
  const { frames } = await filmSquat(p, 7);
  await p.goto('./#/bodylab/technik');
  await p.getByRole('button', { name: 'Kamera starten' }).click();
  await expect(p.getByRole('alert')).toContainText('wähle', { ignoreCase: true });
  await helper.close();

  const dir = mkdtempSync(join(tmpdir(), 'px-'));
  const file = join(dir, 'cam.y4m');
  const chroma = Buffer.alloc(2 * 240 * 240, 128);
  writeFileSync(file, Buffer.concat([Buffer.from('YUV4MPEG2 W480 H480 F10:1 Ip A1:1 C420jpeg\n'), ...frames.flatMap((f) => [Buffer.from('FRAME\n'), Buffer.from(f, 'base64'), chroma])]));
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
  const { webm } = await filmSquat(page, 4.6);
  await page.goto('./#/bodylab/technik/vergleich');
  await page.getByRole('radio', { name: 'Kniebeuge' }).click();
  for (const l of ['Erstes Video', 'Zweites Video']) await page.locator('label', { hasText: l }).locator('input').setInputFiles({ name: 'a.webm', mimeType: 'video/webm', buffer: webm });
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
