import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function onboard(page: Page, name: string) {
  await page.goto('./');
  await page.getByRole('button', { name: 'Einrichtung starten' }).click();
  await page.getByLabel('Name').fill(name);
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: /Weiter/ }).click();
  await page.getByRole('button', { name: /PERFORMANCE X starten/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(name);
}

async function logSession(page: Page) {
  await page.goto('./#/training/nachtrag');
  await page.getByLabel('Name').fill('Backup-Einheit');
  await page.getByRole('button', { name: 'Übung', exact: true }).click();
  await page.getByPlaceholder(/Übung suchen/).fill('plank');
  await page.getByRole('dialog').getByRole('button').filter({ hasText: /Plank/ }).first().click();
  await page.getByLabel('Satz 1 Sek.').fill('45');
  await page.getByRole('button', { name: 'Einheit speichern' }).click();
  await expect(page).toHaveURL(/#\/training\/einheit\//);
}

async function downloadBackup(page: Page): Promise<Buffer> {
  await page.goto('./#/einstellungen/daten');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'JSON-Backup herunterladen' }).click()]);
  return readFile((await dl.path())!);
}

test('full backup → delete everything → import on the welcome screen restores all', async ({ page }) => {
  await onboard(page, 'Sicherung');
  await logSession(page);
  const backup = await downloadBackup(page);
  await page.getByLabel(/Zur Bestätigung/).fill('LÖSCHEN');
  await page.getByRole('button', { name: 'Endgültig löschen' }).click();
  await expect(page.getByRole('button', { name: 'Einrichtung starten' })).toBeVisible();
  await page.locator('input[type="file"][accept*="json"]').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: backup });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Sicherung', { timeout: 15_000 });
  await page.goto('./#/training/verlauf');
  await expect(page.getByRole('link', { name: /Backup-Einheit/ })).toBeVisible();
});

test('data page: merge shows a preview and adds only what is missing', async ({ page }) => {
  await onboard(page, 'Gerät A');
  await logSession(page);
  const backup = await downloadBackup(page);
  await page.getByLabel('Backup-Datei auswählen').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: backup });
  const dlg = page.getByRole('dialog', { name: 'Backup prüfen' });
  await expect(dlg.getByText('Trainingseinheiten')).toBeVisible();
  const reloaded = page.waitForEvent('load'); // the app reloads after restoring
  await dlg.getByRole('button', { name: 'Ergänzen' }).last().click();
  await expect(page.getByText(/0 Einträge ergänzt/)).toBeVisible();
  await reloaded;
  // Replace needs a safety copy or an explicit "not needed".
  await page.getByLabel('Backup-Datei auswählen').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: backup });
  await page.getByRole('dialog').getByRole('radio', { name: 'Ersetzen' }).click();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Daten ersetzen' })).toBeDisabled();
  await page.getByRole('dialog').getByLabel(/Nicht nötig/).check();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Daten ersetzen' })).toBeEnabled();
});

test('rejects a file that is not a backup', async ({ page }) => {
  await onboard(page, 'Prüfung');
  await page.goto('./#/einstellungen/daten');
  await page.getByLabel('Backup-Datei auswählen').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hallo":1}') });
  await expect(page.getByText('Das ist keine PERFORMANCE-X-Backup-Datei.')).toBeVisible();
});
