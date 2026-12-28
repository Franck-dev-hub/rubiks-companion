import { Locator, Page, expect } from '@playwright/test';

// Picks a choice of the page's filter at this place: from its own button, or on a phone from the sheet of all of them.
// A choice that leaves for another page takes the sheet away with it.
export async function pickFilter(page: Page, place: number, choice: string, leaves = false): Promise<void> {
  // Each view takes the focus once drawn: a key pressed sooner would land on what it focuses.
  const focused = (items: Locator) => expect(items.and(page.locator(':focus'))).toHaveCount(1);
  const fields = page.locator('.filter-sheet__field');
  const options = page.locator('.session-sheet__option, .trainer-choices__option');
  const bar = page.locator('.filter-bar');
  await bar.waitFor({ state: 'attached' });
  const phone = await bar.isVisible();
  if (phone) {
    await bar.press('Enter');
    await fields.nth(place).press('Enter');
  } else {
    await page.locator('.session-path__part, .trainer-path__part').nth(place).press('Enter');
  }
  await focused(options);
  await page.getByRole('button', { name: choice }).and(options).press('Enter');
  if (phone && !leaves) {
    await focused(fields);
    await page.locator('.filter-sheet__action').press('Enter');
  }
}
