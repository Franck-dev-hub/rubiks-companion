import { expect, Page, test } from '@playwright/test';
import { signIn } from './sign-in';

async function solve(page: Page): Promise<void> {
  await page.keyboard.down('Space');
  await page.waitForTimeout(800);
  await page.keyboard.up('Space');
  await page.waitForTimeout(300);
  await page.keyboard.press('Space');
}

test.beforeEach(async ({ page }) => {
  await signIn(page);
  await page.goto('/timer');
  await expect(page.locator('.scramble-bar__scramble')).toHaveText(/[RLUDFB].*[RLUDFB]/, {
    timeout: 20_000,
  });
});

test('times a solve with the space bar and keeps it after a reload', { tag: '@main' }, async ({ page }) => {
  await solve(page);
  await expect(page.locator('.latest-solves__row')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.latest-solves__row')).toHaveCount(1);
});

test('folds the panel of solves, and keeps it folded', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have a sheet to drag instead');
  await solve(page);
  await page.locator('.stats-panel__toggle').click();
  const folded = page.locator('.stats-panel--collapsed');
  await expect(folded).toBeVisible();
  await page.reload();
  await expect(folded).toBeVisible();
  await page.locator('.stats-panel__toggle').click();
  await expect(folded).toHaveCount(0);
});

test('gives the whole screen to the time on a phone on its side', async ({ page }) => {
  await signIn(page);
  await page.setViewportSize({ width: 932, height: 430 });
  await page.goto('/fr/timer');
  const menu = page.locator('.app-nav');
  const panel = page.locator('.stats-panel');
  await expect(page.locator('.timer-pad__time')).toBeInViewport({ ratio: 1 });
  await expect(menu).toBeHidden();
  await expect(panel).toBeHidden();

  await page.setViewportSize({ width: 430, height: 932 });
  await expect(menu).toBeVisible();
  await expect(panel).toBeVisible();

  await page.goto('/fr/cubes');
  await page.setViewportSize({ width: 932, height: 430 });
  await expect(page).toHaveURL(/\/fr\/timer$/);
  await expect(page.locator('.timer-pad__time')).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 430, height: 932 });
  await expect(page).toHaveURL(/\/fr\/cubes$/);
});

test('shows the scramble in 3D, and fits it on a phone on its side', async ({ page }) => {
  await signIn(page);
  await page.goto('/fr/timer');
  await page.setViewportSize({ width: 760, height: 360 });
  await page.locator('.scramble-bar__preview').click();
  const sheet = page.locator('.preview-sheet');
  await expect(sheet).toBeInViewport({ ratio: 1 });
  await expect(sheet.locator('.scramble-preview__image')).toBeInViewport({ ratio: 1 });
  expect(await sheet.evaluate((it) => it.scrollHeight <= it.clientHeight)).toBe(true);

  await sheet.getByRole('button', { name: '3D' }).click();
  await expect(sheet.locator('.cube-model__sticker')).toHaveCount(54);
  const cube = sheet.locator('.cube-turntable__stage');
  const view = () => cube.evaluate((it) => it.innerHTML.match(/matrix3d\([^)]*\)/)?.[0]);
  const first = await view();
  expect(first).toBeDefined();
  await sheet.locator('.cube-arrows__arrow--right').click();
  await expect.poll(view).not.toBe(first);
  await sheet.getByRole('button', { name: 'Remettre la vue de départ' }).click();
  await expect.poll(view).toBe(first);
  await sheet.getByRole('button', { name: 'Fermer' }).click();
  await expect(sheet).toBeHidden();
});

test('goes back to the scramble left behind', async ({ page }) => {
  await signIn(page);
  await page.goto('/fr/timer');
  const scramble = page.locator('.scramble-bar__scramble');
  await expect(scramble).toHaveText(/^\s*[RLUDFB]/, { timeout: 30_000 });
  const first = await scramble.innerText();
  const button = page.getByRole('button', { name: 'Nouveau mélange' });
  await button.click();
  await expect(scramble).toHaveText(/^\s*[RLUDFB]/, { timeout: 30_000 });
  await expect(scramble).not.toHaveText(first);

  await button.click({ delay: 600 });
  await page.getByRole('button', { name: 'Précédent' }).click();
  await expect(scramble).toHaveText(first);
  await expect(page.getByRole('button', { name: 'Précédent' })).toBeDisabled();
});
