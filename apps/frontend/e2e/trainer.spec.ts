import { expect, test } from '@playwright/test';
import { signIn } from './sign-in';

test.beforeEach(async ({ page }) => signIn(page));

test('learns a case, then drills it with the keyboard alone', { tag: '@main' }, async ({ page }) => {
  await page.goto('/fr/trainer/pll');
  await page.locator('.set-page__tile').first().click();
  await expect(page).toHaveURL(/\/fr\/trainer\/pll\/case\?caseId=/);
  await page.locator('.algorithm-player__control--main').click();
  await expect(page.locator('app-turning-cube')).toBeVisible();

  await page.locator('.case-page__drill').press('Enter');
  await expect(page.locator('.drill__setup')).toBeVisible({ timeout: 20_000 });
  for (let press = 0; press < 3; press += 1) {
    await page.keyboard.press('Space');
  }
  await expect(page.locator('.drill__result')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.locator('.drill__setup')).toBeVisible({ timeout: 20_000 });
  await page.keyboard.press('Escape');
  await expect(page.locator('.case-page__times')).toBeVisible();
});

test('fits a drill and its result on a phone on its side', async ({ page }) => {
  await page.setViewportSize({ width: 780, height: 360 });
  await page.goto('/fr/trainer/pll/drill?caseId=pll/t');
  await expect(page.locator('.drill__setup')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.app-nav')).toBeHidden();
  await expect(page.locator('.drill__time')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.drill__show-card')).toBeInViewport({ ratio: 1 });
  for (let press = 0; press < 3; press += 1) {
    await page.keyboard.press('Space');
  }
  await expect(page.locator('.drill__actions')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.drill__picture')).toBeInViewport({ ratio: 1 });
});

test('goes from the trainer to a set through the path, and marks a case as known', async ({
  page,
}) => {
  await page.goto('/fr/trainer');
  await page.locator('.trainer-path__part').nth(1).press('Enter');
  await page.locator('.trainer-tree__option', { hasText: 'CFOP en 2 temps' }).press('Enter');
  await page.getByRole('button', { name: 'PLL Avancé' }).press('Enter');
  await expect(page).toHaveURL(/\/fr\/trainer\/pll$/);

  await page.locator('.set-page__tool--edit').press('Enter');
  await page.locator('button.set-page__tile').first().press('Enter');
  await expect(page.locator('.set-page__tile--chosen')).toHaveCount(1);
  await page.locator('.state-choice__option').first().press('Enter');
  await expect(page.locator('.set-page__mark')).toBeHidden();
  await page.locator('.progress-filter__option').nth(1).press('Enter');
  await expect(page.locator('.set-page__tile')).toHaveCount(1);
  await page.reload();
  await page.locator('.progress-filter__option').nth(1).press('Enter');
  await expect(page.locator('.set-page__tile')).toHaveCount(1);
});

test('finds a case from the keyboard, in the list under the field', async ({ page }) => {
  await page.goto('/fr/trainer');
  await page.locator('.trainer-search__input').fill('F2L 12');
  await expect(page.locator('.trainer-search__result')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/fr\/trainer\/f2l\/case\?caseId=f2l%2F12$/);
  await expect(page.locator('app-slot-picture')).toBeVisible();
});

test('turns the cube by quarter turns, and brings it back', async ({ page }) => {
  // A phone turns it by hand: the arrows have no room there.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/fr/trainer/pll/case?caseId=pll/t');
  const body = page.locator('.turning-cube__body');
  const start = await body.getAttribute('style');
  await page.locator('.cube-arrows__arrow--right').click();
  await expect(body).not.toHaveAttribute('style', start!);
  await page.locator('.algorithm-player__control').first().click();
  await expect(body).toHaveAttribute('style', start!);
});

test('turns the cube by hand even when the page is selected', async ({ page }) => {
  await page.goto('/fr/trainer/pll/case?caseId=pll/t');
  const body = page.locator('.turning-cube__body');
  const start = await body.getAttribute('style');
  await page.keyboard.press('ControlOrMeta+a');
  const box = (await page.locator('.cube-turntable__stage').boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 20, y, { steps: 4 });
  const early = await body.getAttribute('style');
  await page.mouse.move(x + 80, y, { steps: 8 });
  await expect(body).not.toHaveAttribute('style', early!);
  expect(early).not.toBe(start);
  await page.mouse.up();
});

test('drills a cross, new each time, then shows a shortest solution', async ({ page }) => {
  await page.goto('/fr/trainer/cross/drill?caseId=cross/3');
  await expect(page.locator('.drill__setup')).toHaveText(/\w/, { timeout: 20_000 });
  for (let press = 0; press < 3; press += 1) {
    await page.keyboard.press('Space');
  }
  await expect(page.locator('.drill__algorithm')).toHaveText(/^\s*\S+ \S+ \S+\s*$/);
});

test('folds the state of a case until asked, then folds it back', async ({ page }) => {
  await page.goto('/fr/trainer/pll/case?caseId=pll/t');
  const known = page.locator('.state-fold .state-choice__option').first();
  await expect(known).toBeHidden();
  await page.locator('.state-fold__head').press('Enter');
  await known.press('Enter');
  await expect(known).toBeHidden();
  await expect(page.locator('.state-fold__head')).toContainText('Connu');
});

test('keeps the session at hand while the cases scroll', async ({ page }) => {
  await signIn(page);
  await page.goto('/fr/trainer/oll');
  const start = page.locator('.session-plan__start');
  await expect(start).toBeInViewport({ ratio: 1 });
  await page.locator('.set-page__tile').nth(30).scrollIntoViewIfNeeded();
  await expect(start).toBeInViewport({ ratio: 1 });
});

test('keeps the foot bar clear of the menu above the gesture bar of a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const insets = { bottom: 34, bottomMax: 34 };
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setSafeAreaInsetsOverride', { insets });
  await page.goto('/fr/trainer/oll');
  const bar = page.locator('.set-page__session');
  await expect(bar).toBeVisible();
  await page.mouse.wheel(0, 400);
  await expect
    .poll(async () => {
      const [foot, menu] = [await bar.boundingBox(), await page.locator('.app-nav').boundingBox()];

      return menu!.y - (foot!.y + foot!.height);
    })
    .toBeGreaterThan(0);
});

test('plays every move asked for in a hurry', async ({ page }) => {
  await signIn(page);
  await page.goto('/fr/trainer/pll/case?caseId=pll/t');
  await expect(page.locator('.turning-cube__body')).toBeVisible();
  const steps = await page.evaluate(async () => {
    const forward = document.querySelectorAll<HTMLElement>('.algorithm-player__control')[3];
    const on = () =>
      [...document.querySelectorAll('.algorithm-player__move')].findIndex((move) =>
        move.classList.contains('algorithm-player__move--on'),
      );
    const seen = new Set<number>();
    for (let click = 0; click < 5; click++) {
      forward.click();
      await new Promise((resolve) => setTimeout(resolve, 60));
      seen.add(on());
    }
    const end = performance.now() + 1500;
    while (performance.now() < end) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      seen.add(on());
    }

    return [...seen];
  });
  expect(steps).toEqual([-1, 0, 1, 2, 3, 4]);
});

test('folds the chosen level without moving its name', async ({ page }) => {
  await signIn(page);
  await page.goto('/en-GB/trainer');
  await page.locator('.trainer-path__part').nth(1).click();
  const places = await page
    .locator('.trainer-tree__option')
    .nth(1)
    .evaluate(async (option) => {
      const seen = new Set<string>();
      const start = performance.now();
      (option as HTMLElement).click();
      while (performance.now() - start < 500) {
        await new Promise(requestAnimationFrame);
        const name = document
          .querySelectorAll('.trainer-tree__fold-name')[1]
          ?.getBoundingClientRect();
        if (name) {
          seen.add(`${Math.round(name.x)} ${Math.round(name.y)}`);
        }
      }

      return [...seen];
    });
  expect(places).toHaveLength(1);
});

test('groups the OLL cases by shape, and leaves out a shape with nothing to show', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/fr/trainer/oll');
  await expect(page.locator('.set-page__shape')).toHaveText([
    /Croix\s+7/,
    /Ligne\s+15/,
    /L\s+27/,
    /Point\s+8/,
  ]);
  await page.locator('.progress-filter__option').nth(1).click();
  await expect(page.locator('.set-page__shape')).toHaveCount(0);
});

test('opens the search of a phone from its magnifier, over the title', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await signIn(page);
  await page.goto('/fr/trainer');
  const box = page.locator('.trainer-search__box');
  const width = async () => (await box.boundingBox())!.width;
  await expect(page.locator('.trainer__title')).toBeVisible();
  expect(await width()).toBeLessThan(60);

  await box.click();
  await page.keyboard.type('T perm');
  expect(await width()).toBeGreaterThan(300);
  await page.locator('.trainer-search__list a[href*="case"]').first().click();
  await expect(page).toHaveURL(/caseId=pll/);
});
