import { expect, test, type Page } from '@playwright/test';

async function completeOnboarding(page: Page, name = 'E2E Nutzer') {
  await page.goto('./');
  await page.getByRole('button', { name: 'Einrichtung starten' }).click();
  await page.getByLabel('Name').fill(name);
  await page.getByRole('button', { name: /Weiter/ }).click();
  await page.getByRole('button', { name: 'Klimmzugstange' }).click();
  await page.getByRole('button', { name: /Weiter/ }).click();
  await page.getByLabel('Saubere Liegestütze').fill('10');
  await page.getByRole('button', { name: /Weiter/ }).click();
  await page.getByRole('button', { name: 'Schulterkraft' }).click();
  await page.getByRole('button', { name: /Weiter/ }).click();
  await page.getByRole('button', { name: /PERFORMANCE X starten/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(name);
}

test('onboarding → dashboard, data survives a reload', async ({ page }) => {
  await completeOnboarding(page);
  await expect(page.locator('[data-widget="baseline"]')).toContainText('10');
  await expect(page.locator('[data-widget="goals"]')).toContainText('Schulterkraft');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('E2E Nutzer');
});

test('settings are stored locally and applied', async ({ page }) => {
  await completeOnboarding(page);
  await page.goto('./#/einstellungen');
  await page.getByRole('radiogroup', { name: 'Akzentfarbe' }).getByRole('radio', { name: 'Cyan' }).click();
  await page.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio', { name: 'OLED Schwarz' }).click();
  // Wait until both changes are applied (= persisted and re-read) before reloading.
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'cyan');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'oled');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'cyan');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'oled');
});

test('profile can be edited', async ({ page }) => {
  await completeOnboarding(page);
  await page.goto('./#/profil');
  await page.getByLabel('Name').fill('Umbenannt');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('Profil gespeichert.')).toBeVisible();
  await page.goto('./#/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Umbenannt');
});

test('every primary navigation target renders (no dead links)', async ({ page, isMobile }) => {
  await completeOnboarding(page);
  const nav = page.getByRole('navigation', { name: 'Hauptnavigation' }).filter({ visible: true });
  for (const label of ['Training', 'Coach', 'Analyse', 'Profil', 'Home']) {
    await nav.getByRole('link', { name: label }).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  if (isMobile) await expect(page.locator('aside')).toBeHidden();
});

test('JSON backup export downloads a valid file', async ({ page }) => {
  await completeOnboarding(page);
  await page.goto('./#/einstellungen/daten');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'JSON-Backup herunterladen' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^performance-x-backup-development-.*\.json$/);
  const path = await download.path();
  const { readFile } = await import('node:fs/promises');
  const json = JSON.parse(await readFile(path, 'utf-8'));
  expect(json.format).toBe('performance-x-backup');
  expect(json.tables.profiles[0].name).toBe('E2E Nutzer');
});

test('reset requires typed confirmation and returns to onboarding', async ({ page }) => {
  await completeOnboarding(page);
  await page.goto('./#/einstellungen/daten');
  const del = page.getByRole('button', { name: 'Endgültig löschen' });
  await expect(del).toBeDisabled();
  await page.getByLabel(/Zur Bestätigung/).fill('LÖSCHEN');
  await del.click();
  await expect(page.getByRole('button', { name: 'Einrichtung starten' })).toBeVisible();
});

test('PWA: manifest, icons and CSP are served', async ({ page, request }) => {
  await page.goto('./');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBeTruthy();
  const manifest = await (await request.get(href!)).json();
  expect(manifest.display).toBe('standalone');
  expect(manifest.lang).toBe('de');
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
  expect((await request.get('icons/apple-touch-icon.png')).ok()).toBe(true);
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("connect-src 'self'");
});

test('app starts offline after the first visit', async ({ page, context }) => {
  await completeOnboarding(page, 'Offline Test');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // Wait until the service worker controls the page (precache finished).
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Offline Test');
  await expect(page.getByText('Offline – lokale Daten verfügbar')).toBeVisible();
  await page.goto('./#/einstellungen');
  await expect(page.getByRole('heading', { name: 'Anpassen' })).toBeVisible();
  await context.setOffline(false);
});
