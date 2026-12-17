import { expect, test, type Page } from '@playwright/test';

async function onboard(page: Page) {
  await page.goto('./');
  await page.getByRole('button', { name: 'Einrichtung starten' }).click();
  await page.getByLabel('Name').fill('Training Test');
  await page.getByRole('button', { name: /Weiter/ }).click();
  await page.getByRole('button', { name: 'Klimmzugstange' }).click();
  await page.getByRole('button', { name: /Weiter/ }).click();
  await page.getByLabel('Saubere Liegestütze').fill('12');
  await page.getByRole('button', { name: /Weiter/ }).click();
  await page.getByRole('button', { name: 'Schulterkraft' }).click();
  await page.getByRole('button', { name: /Weiter/ }).click();
  await page.getByRole('button', { name: /PERFORMANCE X starten/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Training Test');
}

test('starter plan: preview, apply, shows up in templates and calendar', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/training');
  await page.getByRole('button', { name: 'Startplan erstellen' }).click();
  await expect(page.getByText(/Ruhetag|Mo|Di/).first()).toBeVisible();
  await page.getByRole('button', { name: 'Plan übernehmen' }).click();
  await page.goto('./#/training/vorlagen');
  await expect(page.getByRole('heading', { level: 1, name: 'Vorlagen & Pläne' })).toBeVisible();
  await expect(page.getByText('Aktiver Plan')).toBeVisible();
  await page.goto('./#/training/kalender');
  await expect(page.getByRole('heading', { level: 1, name: 'Kalender' })).toBeVisible();
  await expect(page.getByText(/Aktiver Plan:/)).toBeVisible();
});

test('quick training → live sets → finish → history and dashboard', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/training');
  await page.getByRole('button', { name: '10 min Ganzkörper' }).click();
  await expect(page).toHaveURL(/#\/training\/live/);
  // Complete three sets; a rest timer between sets is skipped.
  const rest = page.getByRole('region', { name: 'Satzpause' });
  for (let i = 0; i < 3; i++) {
    if (await rest.isVisible()) await rest.getByRole('button', { name: /Überspringen|Weiter/ }).click();
    await page.getByRole('button', { name: 'Satz erledigt' }).click();
  }
  // The overview reflects the three completed warm-up sets.
  await expect(page.getByRole('button', { name: /1\/1 Sätze/ })).toHaveCount(3);
  // Reload keeps the running session (persisted with absolute timestamps).
  await page.reload();
  await expect(page.getByRole('button', { name: 'Training beenden' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Training beenden' }).first().click();
  await page.getByRole('button', { name: 'Speichern & beenden' }).click();
  await expect(page.getByText('Training abgeschlossen')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Quick');
  await page.goto('./#/training/verlauf');
  await expect(page.getByRole('link', { name: /Quick · 10 min Ganzkörper/ })).toBeVisible();
  await page.goto('./#/');
  await expect(page.locator('[data-widget="recent"]')).toContainText('Quick · 10 min Ganzkörper');
});

test('exercise library: search, details, progression links', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/uebungen');
  await expect(page.getByText(/\d{3} Übungen mit Ausführung/)).toBeVisible();
  await page.getByPlaceholder(/Übung suchen/).fill('klimmzug');
  await page.getByRole('link', { name: /^Klimmzug/ }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Klimmzug');
  await expect(page.getByRole('heading', { name: 'Progression' })).toBeVisible();
  await expect(page.getByText('Noch nicht trainiert.')).toBeVisible();
  await expect(page.getByText(/Keine Fotos oder Videos hinterlegt/)).toBeVisible();
});

test('custom exercise: validation, save, appears in library', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/uebungen/neu');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('alert')).toContainText('Bitte ausfüllen');
  await page.getByLabel('Name').fill('Meine Stuhl-Übung');
  await page.getByLabel('Beschreibung').fill('Eigene Testübung für den E2E-Test.');
  await page.getByRole('group', { name: 'Hauptmuskeln' }).getByRole('button', { name: 'Trizeps' }).click();
  await page.getByLabel(/Ausführung/).fill('Hände auf den Stuhl\nLangsam absenken');
  await page.getByLabel(/Typische Fehler/).fill('Schultern hochziehen');
  await page.getByLabel(/Sicherheitshinweise/).fill('Stabilen Stuhl verwenden');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Meine Stuhl-Übung' })).toBeVisible();
  await page.goto('./#/uebungen');
  await page.getByPlaceholder(/Übung suchen/).fill('Stuhl-Übung');
  await expect(page.getByRole('link', { name: /Meine Stuhl-Übung/ })).toBeVisible();
});

test('generator creates a workout that can be saved as template', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/training/generator');
  await page.getByRole('button', { name: 'Workout erstellen' }).click();
  await page.getByRole('button', { name: 'Als Vorlage speichern' }).click();
  await expect(page.getByText('Vorlage', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Gespeichert' })).toBeDisabled();
});

test('calendar: a sick pause can be entered and removed', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/training/kalender');
  await page.locator('button[aria-current="date"]').click();
  await page.getByRole('button', { name: 'Pause eintragen' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('Pause eingetragen.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause entfernen' })).toBeVisible();
  await page.getByRole('button', { name: 'Pause entfernen' }).click();
  await expect(page.getByText('Pause entfernt.')).toBeVisible();
});

/** Content wider than the device makes mobile browsers zoom out – compare against the configured viewport. */
async function overflowPx(page: Page): Promise<number> {
  const width = page.viewportSize()?.width ?? 0;
  return page.evaluate((w) => document.documentElement.scrollWidth - w, width);
}

test('no V2/V3 page overflows horizontally', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/training');
  await page.getByRole('button', { name: 'Startplan erstellen' }).click();
  await page.getByRole('button', { name: 'Plan übernehmen' }).click();
  await page.goto('./#/training/generator');
  await page.getByRole('button', { name: 'Workout erstellen' }).click();
  const routes = ['training', 'training/kalender', 'training/verlauf', 'training/nachtrag', 'training/vorlagen', 'training/programme', 'training/tests', 'uebungen', 'uebungen/neu', 'uebungen/pull-up', '', 'training/generator'];
  for (const r of routes) {
    if (r !== 'training/generator') await page.goto(`./#/${r}`);
    else {
      await page.goto('./#/training/generator');
      await page.getByRole('button', { name: 'Workout erstellen' }).click();
    }
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await overflowPx(page), `horizontal overflow on #/${r}`).toBeLessThanOrEqual(1);
  }
  // A template editor page as well.
  await page.goto('./#/training/vorlagen');
  await page.getByRole('link', { name: /Übungen · ca\./ }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await overflowPx(page), 'horizontal overflow on template editor').toBeLessThanOrEqual(1);
});
