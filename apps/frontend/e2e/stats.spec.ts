import { expect, test } from '@playwright/test';
import { pickFilter } from './filters';
import { signIn } from './sign-in';

test('shows the stats of another event without moving the timer', { tag: '@main' }, async ({ page }) => {
  await signIn(page);
  await page.goto('/fr/timer');
  await page.getByRole('link', { name: 'Stats' }).click();
  await expect(page.locator('.time-curve__empty')).toHaveText('Aucune résolution sur cette période.');

  const path = page.locator('.session-path__part');
  await expect(path.nth(2)).toContainText('Toutes');
  await pickFilter(page, 1, 'À une main');
  await expect(path.nth(1)).toContainText('À une main');

  await page.getByRole('link', { name: 'Chrono', exact: true }).click();
  await expect(path.nth(1)).toContainText('Standard');
});

test('narrows the page to a period, and opens the training', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signIn(page);
  await page.goto('/fr/stats');
  const chip = page.locator('.period-filter__chip');
  await chip.click();
  await page.getByRole('button', { name: '30 j' }).click();
  await expect(chip).toContainText('30 j');

  await chip.click();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('Du', { exact: true }).fill('2024-01-01');
  await sheet.getByLabel('Au', { exact: true }).fill('2024-02-28');
  await page.keyboard.press('Escape');
  await expect(page.locator('.time-curve__empty')).toBeVisible();
  await chip.click();
  await page.getByRole('button', { name: 'Tout', exact: true }).click();
  await expect(chip).toContainText('Tout');

  await page.getByRole('button', { name: 'Entraînement' }).click();
  await expect(page.locator('.stats-headline__title')).toHaveText("Aucun cas chronométré pour l'instant");
});

test('changes every filter from one button on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  await page.goto('/fr/stats');
  const bar = page.locator('.filter-bar');
  await expect(bar).toContainText('Standard, toutes, depuis le début');
  await bar.click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('button', { name: /Épreuve/ }).click();
  await sheet.getByRole('button', { name: 'À une main' }).click();
  await sheet.getByRole('button', { name: '7 j' }).click();
  await sheet.getByRole('button', { name: 'Voir 0 résolution' }).click();
  await expect(sheet).toBeHidden();
  await expect(bar).toContainText('À une main, toutes, 7 jours');
});
