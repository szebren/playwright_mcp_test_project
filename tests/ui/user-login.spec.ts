// spec: specs/ui/user-login.md
// seed: tests/seed.spec.ts

import { test, expect } from '../../fixtures';

test.describe('User logs in with valid credentials', () => {
  test('User logs in with valid credentials', async ({
    page,
    homePage,
    loginPage,
    profilePage,
    loginCredentials,
  }) => {
    // 1. Home page shows the Login link.
    await homePage.goto();
    // AC1: "Login" link on the home page and the login heading on /login.
    await expect(homePage.loginLink).toBeVisible();

    // 2-3. Open the login page.
    await homePage.openLogin();
    await expect(loginPage.heading).toBeVisible();

    // AC2: Username, Password (type=password) and Sign in are present.
    await expect(loginPage.usernameInput).toBeVisible();
    await expect(loginPage.passwordInput).toHaveAttribute('type', 'password');
    await expect(loginPage.signInButton).toBeVisible();

    // 4-5. Sign in.
    const result = await loginPage.login(loginCredentials.username, loginCredentials.password);

    // AC3: The login request answers HTTP 200.
    expect(result.status).toBe(200);

    // AC4: Ratings heading, list, Clear Ratings and Logout are visible.
    await expect(profilePage.heading).toBeVisible();
    await expect(profilePage.ratingsList).toBeVisible();
    await expect(profilePage.clearRatingsButton).toBeVisible();
    await expect(profilePage.logoutButton).toBeVisible();

    // AC5: The login form is gone.
    await expect(loginPage.heading).toHaveCount(0);
    await expect(loginPage.usernameInput).toHaveCount(0);
    await expect(loginPage.passwordInput).toHaveCount(0);
    await expect(loginPage.signInButton).toHaveCount(0);

    // AC6: The URL stays /login.
    await expect(page).toHaveURL(/\/login$/);

    // AC7: The qp_user_token cookie is set.
    const cookies = await page.context().cookies();
    expect(cookies.map((c) => c.name)).toContain('qp_user_token');

    // AC8: No error text.
    await expect(loginPage.failureMessage).toHaveCount(0);

    // 6. Back to the home page.
    await profilePage.backToMain();

    // AC9: Header link is now "Profile" (to /login) and "Login" is gone.
    await expect(homePage.profileLink).toBeVisible();
    await expect(homePage.profileLink).toHaveAttribute('href', '/login');
    await expect(homePage.loginLink).toHaveCount(0);
  });
});
