import { expect, test } from '@playwright/test';

test('age can be typed freely (no 10/99 jump) and out-of-range is explained', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Einrichtung starten' }).click();
  const age = page.getByLabel('Alter (optional)');
  await age.pressSequentially('17');
  await expect(age).toHaveValue('17');
  await age.fill('');
  await age.pressSequentially('150');
  await page.getByLabel('Name').click();
  await expect(page.getByText('Bitte einen Wert von 10 bis 99 eingeben.')).toBeVisible();
  await age.fill('17');
  await page.getByLabel('Name').fill('Alter Test');
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: /Weiter/ }).click();
  await expect(page.getByText('17 Jahre')).toBeVisible();
});

test('an unfinished setup survives closing the app and can be resumed', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Einrichtung starten' }).click();
  await page.getByLabel('Name').fill('Fortsetzen');
  await page.getByLabel('Alter (optional)').fill('17');
  await page.getByRole('button', { name: /Weiter/ }).click();
  await page.getByRole('button', { name: 'Klimmzugstange' }).click();
  // The draft is written to IndexedDB right after each change (async, a few ms).
  await page.waitForTimeout(500);
  // Simulate iOS killing the app in the background.
  await page.reload();
  await page.getByRole('button', { name: /Einrichtung fortsetzen \(2\/5\)/ }).click();
  await expect(page.getByRole('button', { name: 'Klimmzugstange' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /Zurück/ }).click();
  await expect(page.getByLabel('Name')).toHaveValue('Fortsetzen');
  await expect(page.getByLabel('Alter (optional)')).toHaveValue('17');
  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: /Weiter|PERFORMANCE X starten/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Fortsetzen');
  // After finishing, a reload keeps the profile – no new setup.
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Fortsetzen');
  await expect(page.getByRole('button', { name: 'Einrichtung starten' })).toHaveCount(0);
});

test.describe('in Safari on an iPhone (not installed)', () => {
  test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  test('explains that Safari and the Home Screen app store separately', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByText('Wichtig auf dem iPhone')).toBeVisible();
    await expect(page.getByText(/Teilen → Zum Home-Bildschirm/)).toBeVisible();
  });
});
