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
  await expect(page.locator('.timer-page__scramble')).toHaveText(/[RLUDFB].*[RLUDFB]/, {
    timeout: 20_000,
  });
});

test('times a solve with the space bar and keeps it after a reload', async ({ page }) => {
  await solve(page);
  await expect(page.locator('.timer-page__row')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.timer-page__row')).toHaveCount(1);
});

test('folds the panel of solves, and keeps it folded', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have a sheet to drag instead');
  await solve(page);
  await page.locator('.timer-page__panel-toggle').click();
  const folded = page.locator('.timer-page__panel--collapsed');
  await expect(folded).toBeVisible();
  await page.reload();
  await expect(folded).toBeVisible();
  await page.locator('.timer-page__panel-toggle').click();
  await expect(folded).toHaveCount(0);
});
