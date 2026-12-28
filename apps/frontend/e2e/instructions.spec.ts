import { expect, test } from '@playwright/test';
import { signIn } from './sign-in';

test('speaks of the screen to a finger and of the keyboard to the rest', async ({ page }, info) => {
  await signIn(page);
  await page.goto('/en-GB/timer');
  const hint = page.locator('.timer-pad__hint');
  // Space starts nothing before the scramble is there.
  await expect(page.locator('.scramble-bar__scramble')).toHaveText(/[RLUDFB].*[RLUDFB]/, {
    timeout: 20_000,
  });
  await expect(hint).toHaveText(
    info.project.name === 'mobile'
      ? 'Hold anywhere, release to start'
      : 'Hold Space, release to start',
  );

  await page.keyboard.down('Space');
  await expect(hint).toHaveText('Release to start');
  await page.keyboard.up('Space');
  await expect(hint).toHaveText('');
});

test('never hides the focused case under the session bar', async ({ page }) => {
  await signIn(page);
  await page.goto('/en-GB/trainer/oll');
  await page.locator('.set-page__tile').first().focus();
  for (let step = 0; step < 24; step++) {
    await page.keyboard.press('Tab');
    const clear = await page.evaluate(() => {
      const box = document.activeElement!.getBoundingClientRect();
      const bar = document.querySelector('.set-page__session')!.getBoundingClientRect();

      return box.bottom <= bar.top;
    });
    expect(clear).toBe(true);
  }
});

test('explains the level dots to a finger without following the link', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'A mouse has the tooltip');
  await signIn(page);
  await page.goto('/en-GB/trainer');
  await page.locator('.set-level').first().tap();
  await expect(page.locator('.set-level__word')).toHaveText('Beginner');
  await expect(page).toHaveURL(/\/trainer$/);
});
