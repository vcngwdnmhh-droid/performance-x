import { expect, test, type Page } from '@playwright/test';

async function onboard(page: Page) {
  await page.goto('./');
  await page.getByRole('button', { name: 'Einrichtung starten' }).click();
  await page.getByLabel('Name').fill('RPG Test');
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: /Weiter/ }).click();
  await page.getByRole('button', { name: /PERFORMANCE X starten/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('RPG Test');
}

/** Logs a past session with three sets of regular push-ups. */
async function logPushUps(page: Page, reps: string, date: string) {
  await page.goto('./#/training/nachtrag');
  await page.getByLabel('Datum').fill(date);
  await page.getByRole('button', { name: 'Übung', exact: true }).click();
  await page.getByPlaceholder(/Übung suchen/).fill('push-up');
  const buttons = page.getByRole('dialog').getByRole('button');
  const names = await buttons.allInnerTexts();
  await buttons.nth(names.findIndex((t) => t.split('\n')[0]!.trim() === 'Liegestütz')).click();
  for (const n of [1, 2, 3]) await page.getByLabel(`Satz ${n} Wdh.`).fill(reps);
  await page.getByRole('button', { name: 'Einheit speichern' }).click();
  await expect(page).toHaveURL(/#\/training\/einheit\//);
}

const closeLevelUp = async (page: Page) => {
  const dlg = page.getByRole('dialog').filter({ hasText: /Level aufgestiegen|Neuer Rang/ });
  if (await dlg.isVisible().catch(() => false)) await dlg.getByRole('button', { name: 'Schließen' }).last().click();
};

test('XP are booked from real training, explained, and the level-up shows once', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/rpg');
  await expect(page.getByText(/Noch keine XP/)).toBeVisible();
  await logPushUps(page, '9', '2026-12-01');
  await logPushUps(page, '10', '2026-12-03');
  await logPushUps(page, '11', '2026-12-05');
  await page.goto('./#/');
  await expect(page.getByText('Level aufgestiegen!')).toBeVisible();
  await closeLevelUp(page);
  await expect(page.getByText('Level aufgestiegen!')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForTimeout(1500); // give the background XP sync time to run
  await expect(page.getByText('Level aufgestiegen!')).toHaveCount(0);
  await page.goto('./#/rpg');
  await expect(page.getByText(/Einheit: 30 Grund \+ 3 Sätze/).first()).toBeVisible();
  await expect(page.getByText('Erfolg: Erster Schritt')).toBeVisible();
  await expect(page.getByText(/Skill erreicht: Liegestütz/)).toBeVisible();
  // Deleting a session voids its XP visibly instead of silently keeping them.
  await page.goto('./#/training/verlauf');
  await page.getByRole('main').getByRole('link', { name: /Training/ }).first().click();
  await page.getByRole('button', { name: 'Einheit löschen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Endgültig löschen' }).click();
  await expect(page).toHaveURL(/#\/training\/verlauf$/); // the app redirects after deleting
  await page.goto('./#/rpg');
  // The XP sync runs in the background; expand the list once it is long enough.
  await expect(async () => {
    const more = page.getByRole('button', { name: /Alle \d+ Buchungen/ });
    if (await more.isVisible()) await more.click();
    await expect(page.getByText(/Quelle entfernt/).first()).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
});

test('skill tree: self-confirmation is marked and can be withdrawn', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/rpg/skills');
  await page.getByRole('radio', { name: 'Ziehen' }).click();
  await page.getByRole('button', { name: /^Hängen \(Dead Hang\): 30 s/ }).click();
  await page.getByRole('button', { name: /selbst bestätigen/ }).click();
  await expect(page.getByText('Als selbst bestätigt gespeichert.')).toBeVisible();
  await expect(page.getByText(/selbst bestätigt/).first()).toBeVisible();
  await page.getByRole('button', { name: /^Hängen \(Dead Hang\): 30 s/ }).click();
  await page.getByRole('button', { name: 'Bestätigung zurücknehmen' }).click();
  await expect(page.getByText('Bestätigung zurückgenommen.')).toBeVisible();
});

test('character: look is saved, locked items cannot be chosen, 2D fallback works', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/rpg/charakter');
  await page.getByRole('radio', { name: 'Stachelig' }).click();
  await page.getByRole('radio', { name: 'Haarfarbe 6' }).click();
  await page.getByRole('radio', { name: 'Kopf' }).click();
  await expect(page.getByRole('button', { name: /Stirnband Gold/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('Charakter gespeichert.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Stachelig' })).toHaveAttribute('aria-checked', 'true');
  // Graphics "Performance" → SVG character instead of WebGL.
  await page.goto('./#/einstellungen');
  await page.getByRole('radiogroup', { name: 'Grafikstufe' }).getByRole('radio', { name: 'Performance' }).click();
  await page.goto('./#/rpg/charakter');
  await expect(page.locator('svg[role="img"][aria-label="Vorschau deines Charakters"]')).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
});

test('missions and achievements show real progress without penalties', async ({ page }) => {
  await onboard(page);
  await logPushUps(page, '8', '2026-12-10');
  await closeLevelUp(page);
  await page.goto('./#/rpg/missionen');
  await expect(page.getByText(/Wochenroutine: \d+ Einheiten?/).first()).toBeVisible();
  await page.goto('./#/rpg/erfolge');
  const first = page.locator('li', { hasText: 'Erster Schritt' });
  await expect(first).toContainText('Erreicht am 10.12.2026');
  await expect(page.locator('li', { hasText: 'Hundert' })).toContainText('1 / 100');
});

test('no V5 page overflows horizontally', async ({ page }) => {
  await onboard(page);
  await logPushUps(page, '10', '2026-12-10');
  await closeLevelUp(page);
  const width = page.viewportSize()?.width ?? 0;
  for (const r of ['rpg', 'rpg/missionen', 'rpg/erfolge', 'rpg/skills', 'rpg/charakter']) {
    await page.goto(`./#/${r}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const over = await page.evaluate((w) => document.documentElement.scrollWidth - w, width);
    expect(over, `horizontal overflow on #/${r}`).toBeLessThanOrEqual(1);
  }
});
