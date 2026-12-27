import { expect, Page } from '@playwright/test';

// The dev account of the fixtures. From the page: only its browser maps the dev host to the proxy.
export async function signIn(page: Page): Promise<void> {
  await page.goto('/robots.txt');
  // The tests log in at the same time, past the login limit: the first to succeed resets it.
  await expect(async () => {
    const status = await page.evaluate(async () => {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login: 'user', password: 'tabula-dev-password' }),
      });

      return response.status;
    });
    expect(status).toBe(200);
  }).toPass({ timeout: 10_000 });
}
