import { test, expect } from '@playwright/test';

// Seed for the Playwright agents (planner, generator, healer).
// It opens QuickPizza at the configured baseURL and waits until the home page is ready.
test.describe('QuickPizza', () => {
  test('seed', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Looking to break out of your pizza routine?' }),
    ).toBeVisible();
  });
});
