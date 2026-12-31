import { Locator, expect, test } from '@playwright/test';
import { pickFilter } from './filters';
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
  await expect(page.locator('app-cube-card').filter({ has: page.locator('[aria-current]') })).toContainText('4x4x4');

  await page.getByRole('link', { name: 'Chrono', exact: true }).click();
  const path = page.locator('.session-path__part');
  await expect(path.first()).toContainText('4x4x4');

  await pickFilter(page, 0, '3x3x3');
  await pickFilter(page, 1, 'À une main');
  await pickFilter(page, 2, 'Session 1');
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
  await expect(names.nth(2)).toHaveText('Session 1');
  await expect(names.nth(2)).not.toHaveClass(/--hidden/);

  await page.setViewportSize({ width: 1600, height: 760 });
  await expect(names.nth(0)).not.toHaveClass(/--hidden/);
});

test('moves a session by its handle, then its cube', async ({ page }) => {
  await signIn(page);
  await page.goto('/fr/cubes');
  await page.getByRole('button', { name: 'Nouvelle session' }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('CFOP');
  await page.locator('.options-sheet__primary').click();
  await page.getByRole('button', { name: 'Ajouter un cube' }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('Mon GAN');
  await page.locator('.options-sheet__primary').click();
  await page.getByRole('button', { name: 'Organiser' }).click();

  const drag = async (list: Locator): Promise<void> => {
    const [from, to] = [await list.nth(1).boundingBox(), await list.nth(0).boundingBox()];
    await page.mouse.move(from!.x + 10, from!.y + 20);
    await page.mouse.down();
    await page.mouse.move(to!.x + 10, to!.y + 10, { steps: 15 });
    await page.mouse.up();
  };
  const sessions = page.locator('.cube-card__session-name');
  await expect(sessions).toHaveText(['Session 1', 'CFOP', 'Session 1']);
  await drag(page.locator('.cube-card__row .cube-card__handle'));
  await expect(sessions).toHaveText(['CFOP', 'Session 1', 'Session 1']);

  const names = page.locator('.cube-card__name');
  await page.locator('.cube-card__fold').nth(0).click();
  await expect(sessions).toHaveText(['Session 1']);
  await drag(page.locator('.cube-card__head .cube-card__handle'));
  await expect(names).toHaveText(['Mon GAN', '3x3x3']);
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
  await expect(page.locator('app-cube-card').filter({ has: page.locator('[aria-current]') })).toContainText('Mon GAN');

  await page.goto('/fr/settings');
  const saved = page.waitForEvent('download');
  await page.locator('app-solves-section').getByRole('button', { name: 'Exporter' }).click();
  const file = await (await saved).path();

  const other = await (await browser.newContext({ locale: 'fr-FR' })).newPage();
  await signIn(other);
  await other.goto('/fr/settings');
  await other.getByRole('button', { name: 'Importer' }).click();
  await other.locator('app-times-import input').setInputFiles(file);
  await expect(other.getByText('Sauvegarde rechargée')).toBeVisible();
  await other.goto('/fr/cubes');
  await expect(other.locator('.cube-card__fold').filter({ hasText: 'Mon GAN' })).toBeVisible();
  await other.context().close();
});
