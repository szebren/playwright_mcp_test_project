// spec: specs/ui/user-login-invalid.md
// seed: tests/seed.spec.ts

import { randomBytes } from 'node:crypto';
import { test, expect } from '../../fixtures';

test.describe('User cannot log in with invalid credentials', () => {
  test('User cannot log in with invalid credentials', async ({
    page,
    homePage,
    loginPage,
    profilePage,
  }) => {
    // A pair that cannot exist: generated per run.
    const suffix = `${Date.now()}_${randomBytes(4).toString('hex')}`;
    const username = `nouser_${suffix}`;
    const password = `wrong_${suffix}`;

    // 1. Open the login page.
    await loginPage.goto();

    // AC1: Heading and Sign in visible; no failure message yet.
    await expect(loginPage.heading).toBeVisible();
    await expect(loginPage.signInButton).toBeVisible();
    await expect(loginPage.failureMessage).toHaveCount(0);

    // 2-3. Submit the invalid pair.
    const result = await loginPage.login(username, password);

    // AC2: HTTP 401 with the authentication error body.
    expect(result.status).toBe(401);
    expect(result.body).toEqual({ error: 'authentication failed' });

    // AC3: The failure message is visible.
    await expect(loginPage.failureMessage).toBeVisible();

    // AC4: The URL stays /login.
    await expect(page).toHaveURL(/\/login$/);

    // AC5: The form stays with the entered username; not logged in.
    await expect(loginPage.signInButton).toBeVisible();
    await expect(loginPage.usernameInput).toHaveValue(username);
    await expect(profilePage.heading).toHaveCount(0);
    await expect(profilePage.logoutButton).toHaveCount(0);

    // AC6: No qp_user_token cookie.
    const cookies = await page.context().cookies();
    expect(cookies.map((c) => c.name)).not.toContain('qp_user_token');

    // 5. Back to the home page.
    await loginPage.backToMain();

    // AC7: Header shows Login, not Profile.
    await expect(homePage.loginLink).toBeVisible();
    await expect(homePage.profileLink).toHaveCount(0);
  });

  test('Empty login form is blocked by browser validation', async ({ page, loginPage }) => {
    // 6. Separate check: submit the empty form.
    await loginPage.goto();
    await expect(loginPage.signInButton).toBeVisible();
    const loginRequests: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/api/users/token/login')) loginRequests.push(request.url());
    });

    await loginPage.submitEmpty();

    // AC8: No login request is sent and the Username field reports a validation message.
    await expect(loginPage.heading).toBeVisible();
    expect(await loginPage.usernameValidationMessage()).not.toBe('');
    expect(loginRequests).toHaveLength(0);
  });
});
