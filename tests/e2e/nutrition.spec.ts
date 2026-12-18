import { chromium, expect, test, type Page } from '@playwright/test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { prepareZXingModule, writeBarcode } from 'zxing-wasm/writer';

const CODE = '4006381333931';

async function onboard(page: Page) {
  await page.goto('./');
  await page.getByRole('button', { name: 'Einrichtung starten' }).click();
  await page.getByLabel('Name').fill('Koch Test');
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: /Weiter/ }).click();
  await page.getByRole('button', { name: /PERFORMANCE X starten/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Koch Test');
}

/** Fake Open Food Facts: tests never call the real service. Returns the requested URLs. */
async function mockOff(page: Page): Promise<string[]> {
  const urls: string[] = [];
  await page.route('https://world.openfoodfacts.org/**', (route) => {
    urls.push(route.request().url());
    const headers = { 'access-control-allow-origin': '*' };
    if (!route.request().url().includes(CODE)) return route.fulfill({ status: 404, headers, json: { status: 0 } });
    return route.fulfill({ headers, json: { status: 1, product: { product_name_de: 'Testriegel', brands: 'Testmarke', ingredients_text_de: 'Hafer, <img src=x onerror=alert(1)> _Haselnüsse_', allergens_tags: ['en:nuts'], nutriments: { 'energy-kcal_100g': 400, fat_100g: 12.5 } } } });
  });
  await page.route('https://search.openfoodfacts.org/**', (route) => {
    urls.push(route.request().url());
    return route.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { hits: [{ code: CODE, product_name: 'Testriegel', brands: ['xx:testmarke'], quantity: '50 g' }] } });
  });
  return urls;
}

async function barcodePng(): Promise<Buffer> {
  const wasm = readFileSync(createRequire(import.meta.url).resolve('zxing-wasm/writer/zxing_writer.wasm'));
  prepareZXingModule({ overrides: { wasmBinary: wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength) as ArrayBuffer } });
  const r = await writeBarcode(CODE, { format: 'EAN13', scale: 4, addQuietZones: true });
  return Buffer.from(await r.image!.arrayBuffer());
}

test('cookbook: search, favourite, portions, shopping list and plan', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/ernaehrung/rezepte');
  await page.getByLabel('Suche').fill('kokosmilch');
  await page.getByRole('link', { name: /Kichererbsen-Curry/ }).click();
  await page.getByRole('button', { name: 'Als Favorit' }).click();
  await expect(page.getByRole('button', { name: 'Favorit entfernen' })).toBeVisible();
  await page.getByRole('button', { name: 'Portionen verringern' }).click();
  await page.getByRole('button', { name: 'Portionen verringern' }).click();
  await expect(page.getByText('150 g Reis')).toBeVisible();

  await page.getByRole('button', { name: 'Auf die Einkaufsliste' }).click();
  const shop = page.getByRole('dialog', { name: 'Auf die Einkaufsliste' });
  await shop.getByLabel(/Currypulver/).uncheck();
  await shop.getByRole('button', { name: '8 übernehmen' }).click();
  await page.getByRole('button', { name: 'Einplanen', exact: true }).click();
  await page.getByRole('dialog', { name: 'Einplanen' }).getByRole('button', { name: 'Einplanen' }).click();
  await expect(page.getByText('Mahlzeit eingeplant.')).toBeVisible();

  // Dashboard shows today's plan.
  await page.goto('./#/');
  await expect(page.getByText('Kichererbsen-Curry mit Kokosmilch')).toBeVisible();

  // The list can be edited.
  await page.goto('./#/ernaehrung/einkauf');
  await expect(page.getByText('150 g Reis')).toBeVisible();
  await expect(page.getByText('Currypulver')).toHaveCount(0);
  await page.getByLabel('Neuer Artikel').fill('Brot');
  await page.getByRole('button', { name: 'Dazu' }).click();
  await page.getByRole('button', { name: 'Brot bearbeiten' }).click();
  const item = page.getByRole('dialog', { name: 'Artikel bearbeiten' });
  await item.getByLabel('Menge').fill('2');
  await item.getByRole('button', { name: 'Speichern' }).click();
  // The row moves to the other card as soon as it is checked.
  await page.getByLabel(/2 Brot/).click();
  await page.getByRole('button', { name: 'Abgehakte entfernen' }).click();
  await expect(page.getByText('2 Brot')).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('150 g Reis')).toBeVisible();
});

test('own recipe: create, cook with timer, resume after reload, delete', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/ernaehrung/rezepte/neu');
  await page.getByRole('button', { name: 'Rezept speichern' }).click();
  await expect(page.getByRole('alert')).toContainText('Gib dem Rezept einen Namen.');
  await page.getByLabel('Name des Rezepts').fill('Testnudeln');
  await page.getByLabel('Zutat 1', { exact: true }).fill('Nudeln');
  await page.getByLabel('Menge').fill('250');
  await page.getByLabel('Schritt 1', { exact: true }).fill('Nudeln kochen.');
  await page.getByLabel('Timer (optional)').fill('10');
  await page.getByRole('button', { name: 'Nudeln', exact: true }).click();
  await page.getByRole('button', { name: 'Schritt hinzufügen' }).click();
  await page.getByLabel('Schritt 2', { exact: true }).fill('Servieren.');
  await page.getByRole('button', { name: 'Rezept speichern' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Testnudeln');

  await page.getByRole('link', { name: 'Kochen', exact: true }).click();
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible();
  await expect(page.getByText('250 g Nudeln')).toBeVisible();
  await page.getByRole('button', { name: /Timer starten/ }).click();
  await expect(page.getByRole('timer')).toHaveText(/^(10:00|9:5\d)$/);
  await page.getByRole('button', { name: 'Weiter' }).click();
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  await page.waitForTimeout(300);
  await page.reload();
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  await expect(page.getByRole('timer')).toHaveText(/^9:5\d$/);
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible();
  await page.getByRole('button', { name: 'Weiter' }).click();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page).toHaveURL(/rezepte\/rec_[^/]+$/);

  await page.getByRole('button', { name: 'Rezept löschen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
  await expect(page).toHaveURL(/ernaehrung\/rezepte$/);
  await expect(page.getByRole('link', { name: /Testnudeln/ })).toHaveCount(0);
});

test('plan: week, meal prep with shelf-life warning, shopping list, month', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/ernaehrung/plan');
  await page.getByRole('button', { name: 'Woche vor' }).click();
  await page.getByRole('button', { name: /Mahlzeit am Montag/ }).click();
  const dlg = page.getByRole('dialog', { name: 'Mahlzeit planen' });
  await expect(dlg.getByRole('button', { name: 'Speichern' })).toBeDisabled();
  await dlg.getByLabel('Was gibt es?').fill('Kantine');
  await dlg.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('Kantine')).toBeVisible();
  await page.getByRole('button', { name: 'Kantine bearbeiten' }).click();
  const edit = page.getByRole('dialog', { name: 'Mahlzeit bearbeiten' });
  await edit.getByLabel('Was gibt es?').fill('Reste');
  await edit.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('Reste', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Meal Prep' }).click();
  const prep = page.getByRole('dialog', { name: 'Meal Prep planen' });
  await prep.getByLabel('Rezept').selectOption({ label: 'Chili sin Carne' });
  const boxes = prep.getByRole('checkbox');
  await boxes.nth(1).check();
  await boxes.nth(2).check();
  await expect(prep.getByRole('note')).toHaveCount(0);
  await boxes.nth(6).check();
  await expect(prep.getByRole('note')).toContainText('einfrieren');
  await boxes.nth(6).uncheck();
  await prep.getByRole('button', { name: 'Einplanen' }).click();
  await expect(page.getByRole('link', { name: 'Chili sin Carne' })).toHaveCount(2);

  await page.getByRole('button', { name: 'Woche auf die Einkaufsliste' }).click();
  await expect(page.getByText(/Ohne Rezept nicht enthalten: 1/)).toBeVisible();
  await page.getByRole('radio', { name: 'Monat' }).click();
  await expect(page.getByText(/\d+ Mahlzeiten in diesem Monat geplant|In diesem Monat ist noch nichts geplant/)).toBeVisible();
  await page.goto('./#/ernaehrung/einkauf');
  await expect(page.getByText('1 Dose Kidneybohnen')).toBeVisible();
});

test('preferences filter cookbook and generator; generated recipe can be saved', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/ernaehrung/vorlieben');
  await page.getByRole('radio', { name: 'Vegan' }).click();
  await page.getByRole('button', { name: 'Erdnüsse' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('Vorlieben gespeichert.')).toBeVisible();
  await page.goto('./#/ernaehrung/rezepte');
  await page.getByRole('button', { name: 'Passt zu mir' }).click();
  await expect(page.getByRole('link', { name: /Linsen-Bolognese/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Hafer-Dattel-Kugeln|Hähnchen-Wrap/ })).toHaveCount(0);
  await page.goto('./#/ernaehrung/generator');
  await page.getByLabel('Das soll rein (optional)').fill('Reis');
  await page.getByRole('button', { name: 'Rezept vorschlagen' }).click();
  await page.getByRole('button', { name: 'Ins Kochbuch speichern' }).click();
  await expect(page).toHaveURL(/rezepte\/rec_/);
  await expect(page.getByText('Aus dem Generator')).toBeVisible();
});

test('product: barcode from photo, cached offline, HTML stays text', async ({ page, context }) => {
  const urls = await mockOff(page);
  await onboard(page);
  await page.goto('./#/ernaehrung/scan');
  expect(urls).toEqual([]);
  await page.getByLabel('Foto eines Barcodes').setInputFiles({ name: 'code.png', mimeType: 'image/png', buffer: await barcodePng() });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Testriegel', { timeout: 15_000 });
  expect(urls).toHaveLength(1);
  expect(new URL(urls[0]!).pathname).toBe(`/api/v2/product/${CODE}`);
  await expect(page.getByText('Hafer, Haselnüsse')).toBeVisible();
  await expect(page.getByText('Schalenfrüchte (Nüsse)', { exact: true })).toBeVisible();
  await expect(page.getByText('nicht angegeben').first()).toBeVisible();

  // Second lookup comes from the local cache, even offline.
  await context.setOffline(true);
  await page.goto('./#/ernaehrung/scan');
  await page.getByLabel('Barcode eintippen').fill(CODE);
  await page.getByRole('button', { name: 'Suchen' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Testriegel');
  expect(urls).toHaveLength(1);
  await context.setOffline(false);
});

test('product: search, invalid and unknown barcode lead to an own product', async ({ page }) => {
  await mockOff(page);
  await onboard(page);
  await page.goto('./#/ernaehrung/scan');
  await page.getByLabel('Produktname').fill('riegel');
  await page.getByRole('button', { name: 'Finden' }).click();
  await page.getByRole('button', { name: /Testriegel/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Testriegel');
  await page.goto('./#/ernaehrung/scan');
  await page.getByLabel('Barcode eintippen').fill('4006381333930');
  await page.getByRole('button', { name: 'Suchen' }).click();
  await expect(page.getByRole('alert')).toContainText('kein gültiger Barcode');
  await page.getByLabel('Barcode eintippen').fill('96385074');
  await page.getByRole('button', { name: 'Suchen' }).click();
  await page.getByRole('link', { name: 'Produkt selbst anlegen' }).click();
  await expect(page.getByLabel('Barcode (optional)')).toHaveValue('96385074');
  await page.getByLabel('Name des Produkts').fill('Hofbrot');
  await page.getByLabel('Zutaten (optional)').fill('Roggenmehl, Wasser, Salz');
  await page.getByRole('button', { name: 'Übernehmen' }).click();
  await page.getByRole('button', { name: 'Produkt speichern' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hofbrot');
  await expect(page.getByText('Gluten (Getreide)', { exact: true })).toBeVisible();
});

test('label scanner reads German text locally and lets the user correct it', async ({ page }) => {
  test.setTimeout(90_000);
  const foreign: string[] = [];
  page.on('request', (r) => {
    if (!/^(blob:|data:)/.test(r.url()) && new URL(r.url()).origin !== new URL(page.url()).origin && page.url() !== 'about:blank') foreign.push(r.url());
  });
  await onboard(page);
  await page.goto('./#/ernaehrung/produkte/neu');
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 1100;
    c.height = 640;
    const x = c.getContext('2d')!;
    x.fillStyle = '#fff';
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#111';
    x.font = '38px Arial, sans-serif';
    ['Zutaten: Weizenmehl, Zucker, Butter, Salz.', '', 'Nährwerte pro 100 g', 'Energie 1950 kJ / 465 kcal', 'Fett 20,5 g', 'Kohlenhydrate 61 g', 'davon Zucker 18 g', 'Eiweiß 7,2 g'].forEach((t, i) => x.fillText(t, 40, 70 + i * 70));
    return c.toDataURL('image/png').split(',')[1]!;
  });
  await page.getByLabel('Foto von Zutaten oder Nährwerttabelle').setInputFiles({ name: 'label.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  const text = page.getByLabel('Erkannter Text – bitte korrigieren');
  await expect(text).toHaveValue(/Weizenmehl/, { timeout: 60_000 });
  await expect(text).toHaveValue(/465 kcal/);
  // Manual correction is what counts.
  await text.fill((await text.inputValue()).replace('465 kcal', '456 kcal'));
  await page.getByRole('button', { name: 'In die Felder übernehmen' }).click();
  await expect(page.getByLabel('Energie')).toHaveValue('456');
  await expect(page.getByLabel('Zutaten (optional)')).toHaveValue(/Weizenmehl, Zucker/);
  await page.getByLabel('Name des Produkts').fill('Kekse');
  await page.getByRole('button', { name: 'Produkt speichern' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kekse');
  expect(foreign).toEqual([]);
});

test('camera scanner finds a barcode in a live video and denied access has an alternative', async ({ baseURL }) => {
  // Chromium plays this file as camera: a raw Y4M video showing the barcode.
  const png = (await barcodePng()).toString('base64');
  const first = await chromium.launch();
  const helper = await first.newPage();
  const luma = await helper.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 1280;
    c.height = 720;
    const x = c.getContext('2d')!;
    x.fillStyle = '#ddd';
    x.fillRect(0, 0, 1280, 720);
    x.drawImage(img, (1280 - img.width * 1.5) / 2, (720 - img.height * 1.5) / 2, img.width * 1.5, img.height * 1.5);
    const d = x.getImageData(0, 0, 1280, 720).data;
    const y = new Uint8Array(1280 * 720);
    for (let i = 0; i < y.length; i++) y[i] = 16 + Math.round(d[i * 4]! * 0.86);
    const url = await new Promise<string>((done) => {
      const r = new FileReader();
      r.onload = () => done(r.result as string);
      r.readAsDataURL(new Blob([y]));
    });
    return url.split(',')[1]!;
  }, png);
  // Without the camera permission the app explains the alternatives.
  const denied = await first.newPage({ baseURL });
  await onboard(denied);
  await denied.goto('./#/ernaehrung/scan');
  await denied.getByRole('button', { name: 'Mit der Kamera scannen' }).click();
  await expect(denied.getByRole('status').filter({ hasText: /Ziffern ein/ })).toBeVisible();
  await first.close();

  // Short path: Chromium cannot open the fake camera file beyond the Windows path limit (260).
  const dir = mkdtempSync(join(tmpdir(), 'px-'));
  const file = join(dir, 'cam.y4m');
  const frame = Buffer.concat([Buffer.from('FRAME\n'), Buffer.from(luma, 'base64'), Buffer.alloc(2 * 640 * 360, 128)]);
  writeFileSync(file, Buffer.concat([Buffer.from('YUV4MPEG2 W1280 H720 F10:1 Ip A1:1 C420jpeg\n'), frame, frame]));
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${file}`] });
  try {
    const context = await browser.newContext({ baseURL, permissions: ['camera'] });
    const page = await context.newPage();
    const urls = await mockOff(page);
    await onboard(page);
    await page.goto('./#/ernaehrung/scan');
    await page.getByRole('button', { name: 'Mit der Kamera scannen' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Testriegel', { timeout: 20_000 });
    expect(urls).toHaveLength(1);
  } finally {
    await browser.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('no V7 page overflows horizontally', async ({ page }, info) => {
  await mockOff(page);
  await onboard(page);
  const width = info.project.use.viewport!.width;
  await page.goto('./#/ernaehrung/rezepte/rb_chili-sin-carne');
  await page.getByRole('button', { name: 'Auf die Einkaufsliste' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /übernehmen/ }).click();
  await page.getByRole('button', { name: 'Einplanen', exact: true }).click();
  await page.getByRole('dialog', { name: 'Einplanen' }).getByRole('button', { name: 'Einplanen' }).click();
  for (const path of ['', '/rezepte', '/rezepte/rb_chili-sin-carne', '/rezepte/rb_chili-sin-carne/bearbeiten', '/rezepte/rb_chili-sin-carne/kochen', '/generator', '/plan', '/einkauf', '/scan', '/produkte/neu', '/vorlieben']) {
    await page.goto(`./#/ernaehrung${path}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
  }
});
