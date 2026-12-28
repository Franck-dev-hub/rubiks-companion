import { expect, test } from '@playwright/test';
import { signIn } from './sign-in';

test.use({ locale: 'fr-FR' });

test('switches the language from the settings without a reload', async ({ page }) => {
  await signIn(page);
  await page.goto('/settings');
  await expect(page).toHaveURL(/\/fr\/settings$/);
  await page.evaluate(() => ((window as unknown as { marker: boolean }).marker = true));
  await page.getByText('Italiano', { exact: true }).click();

  await expect(page).toHaveURL(/\/it\/settings$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'it');
  await expect(page.locator('main h1').first()).toHaveText('Impostazioni');
  expect(await page.evaluate(() => (window as unknown as { marker?: boolean }).marker)).toBe(true);
});

test('keeps the addresses without a language', async ({ page }) => {
  await signIn(page);
  for (const path of ['/path', '/trainer', '/trainer/pll', '/trainer/pll/drill?caseId=pll/t', '/stats']) {
    await page.goto(path);
    await expect(page).toHaveURL((url) => decodeURIComponent(url.pathname + url.search) === `/fr${path}`);
  }
  await page.goto('/');
  await expect(page).toHaveURL(/\/fr\/timer$/);
});

test('shows the landing to a visitor, then the app once signed in', { tag: '@main' }, async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/fr$/);
  await expect(page.locator('.landing__title')).toBeVisible();
  await page.goto('/fr/trainer');
  await expect(page).toHaveURL(/\/fr\/login\?back=/);

  await page.locator('input[autocomplete="username"]').fill('user');
  await page.locator('input[type="password"]').fill('tabula-dev-password');
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/fr\/trainer$/);
});
