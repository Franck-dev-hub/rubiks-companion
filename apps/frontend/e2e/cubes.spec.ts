import { expect, test } from '@playwright/test';
import { signIn } from './sign-in';

test('adds a cube from the cubes page, then picks its event and session in the timer', { tag: '@main' }, async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/fr/timer');
  await page.getByRole('link', { name: 'Mes cubes' }).click();
  await expect(page).toHaveURL(/\/fr\/cubes$/);

  await page.getByRole('button', { name: 'Ajouter un cube' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('button', { name: '4x4x4' }).click();
  await sheet.locator('.options-sheet__primary').click();
  await expect(sheet).toBeHidden();
  await expect(page.locator('.cubes-page__option[aria-pressed="true"]')).toContainText('4x4x4');

  await page.getByRole('link', { name: 'Chrono', exact: true }).click();
  const path = page.locator('.session-path__part');
  await expect(path.first()).toContainText('4x4x4');

  await path.first().click();
  await sheet.getByRole('button', { name: '3x3x3' }).click();
  await sheet.getByRole('button', { name: 'À une main' }).click();
  await sheet.getByRole('button', { name: 'Session 1' }).click();
  await expect(sheet).toBeHidden();
  await expect(path.nth(0)).toContainText('3x3x3');
  await expect(path.nth(1)).toContainText('À une main');
});

test('hides the longest name of the path first when room runs out', async ({ page }) => {
  await page.setViewportSize({ width: 956, height: 760 });
  await signIn(page);
  await page.goto('/fr/cubes');
  await page.getByRole('button', { name: 'Ajouter un cube' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('textbox').fill('GAN 12 Maglev UV tout neuf');
  await sheet.locator('.options-sheet__primary').click();
  await expect(sheet).toBeHidden();

  await page.goto('/fr/timer');
  const names = page.locator('.session-path__name');
  await expect(names.nth(0)).toHaveClass(/--hidden/);
  await expect(names.nth(1)).toHaveText('Session 1');
  await expect(names.nth(1)).not.toHaveClass(/--hidden/);

  await page.setViewportSize({ width: 1600, height: 760 });
  await expect(names.nth(0)).not.toHaveClass(/--hidden/);
});

test('goes to the timer with the picked cube, from the foot of the cubes page', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/fr/cubes');
  await expect(page.locator('.cubes-foot__bar')).toContainText('3x3x3');
  await page.getByRole('link', { name: 'Chronométrer' }).press('Enter');
  await expect(page).toHaveURL(/\/fr\/timer$/);
});

test('takes the data out as a file, then brings it back to an empty browser', { tag: '@main' }, async ({
  page,
  browser,
}) => {
  await signIn(page);
  await page.goto('/fr/cubes');
  await page.getByRole('button', { name: 'Ajouter un cube' }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('Mon GAN');
  await page.locator('.options-sheet__primary').click();
  await expect(page.locator('.cubes-foot__bar')).toContainText('Mon GAN');

  await page.goto('/fr/settings');
  const saved = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger' }).click();
  const file = await (await saved).path();

  const other = await (await browser.newContext({ locale: 'fr-FR' })).newPage();
  await signIn(other);
  await other.goto('/fr/settings');
  await other.locator('app-backup-rows input').setInputFiles(file);
  await expect(other.getByText('Sauvegarde rechargée')).toBeVisible();
  await other.goto('/fr/cubes');
  await expect(other.locator('.cubes-page__option').filter({ hasText: 'Mon GAN' })).toBeVisible();
  await other.context().close();
});
