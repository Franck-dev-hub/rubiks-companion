import { expect, test } from '@playwright/test';
import { signIn } from './sign-in';

test.beforeEach(async ({ page }) => signIn(page));

test('takes a beginner to their steps, then to their times', { tag: '@main' }, async ({ page }) => {
  await page.goto('/fr/path');
  await page.locator('.path-start__choice').first().click();
  await expect(page).toHaveURL(/\/fr\/path\/beginner$/);

  await page.locator('a.beginner-step__jump').click();
  await page.locator('.where-page__quiet').click();
  await expect(page).toHaveURL(/\/fr\/path$/);
  await page.locator('.path-pace__methods button', { hasText: 'CFOP' }).click();
  await expect(page.locator('.path-pace__step--on')).toContainText('3:00');

  await page.locator('app-select button').nth(1).click();
  await page.locator('app-select li', { hasText: 'Roux' }).click();
  await expect(page.locator('app-select button').nth(1)).toHaveText('Roux');
  await page.reload();
  await expect(page.locator('app-select button').nth(1)).toHaveText('CFOP');
});

test('saves a time typed by hand', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('rubiks-companion.time-entry', 'typed'));
  await page.goto('/fr/timer');
  await expect(page.locator('.scramble-bar__scramble')).toHaveText(/[RLUDFB].*[RLUDFB]/, {
    timeout: 20_000,
  });
  await page.locator('.typed-time__field').fill('1234');
  await page.keyboard.press('Enter');
  await expect(page.locator('.latest-solves__row')).toContainText('12.34');
});
