import { test as base, expect, type APIRequestContext } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { CatalogClient } from '../api/CatalogClient';
import { parseJson } from '../api/http';
import { PizzaClient } from '../api/PizzaClient';
import { RatingsClient } from '../api/RatingsClient';
import { LoginTokenSchema } from '../api/schemas';
import { SystemClient } from '../api/SystemClient';
import type { Credentials } from '../api/types';
import { UsersClient } from '../api/UsersClient';
import { AdvancedOptions } from '../pages/AdvancedOptions';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { ProfilePage } from '../pages/ProfilePage';
import { RecommendationSection } from '../pages/RecommendationSection';

export type { Credentials };

export interface AuthenticatedUser extends Credentials {
  token: string;
}

interface Fixtures {
  // UI page objects
  homePage: HomePage;
  advancedOptions: AdvancedOptions;
  recommendation: RecommendationSection;
  loginPage: LoginPage;
  profilePage: ProfilePage;
  /** UI: a brand-new user (registered via API); its ratings are deleted in teardown. */
  newUser: Credentials;
  /** UI: QP_USERNAME / QP_PASSWORD when both are set, otherwise a brand-new user. */
  loginCredentials: Credentials;

  // API clients
  /** QP_GUEST_TOKEN, or a random 16-character token (accepted as the shared default user). */
  guestToken: string;
  /** A unique registered and logged-in user; its ratings are deleted in teardown. */
  authenticatedUser: AuthenticatedUser;
  pizzaClient: PizzaClient;
  catalogClient: CatalogClient;
  usersClient: UsersClient;
  /** Ratings of `authenticatedUser`. */
  ratingsClient: RatingsClient;
  systemClient: SystemClient;
}

/** Registers a unique user (username <= 32 chars) and returns its credentials. */
async function registerUser(request: APIRequestContext, prefix: string): Promise<Credentials> {
  const credentials = {
    username: `${prefix}-${Date.now()}-${randomBytes(3).toString('hex')}`,
    password: randomBytes(12).toString('hex'),
  };
  const response = await new UsersClient(request).register(credentials);
  if (response.status() !== 201) {
    throw new Error(`User registration failed: HTTP ${response.status()} ${await response.text()}`);
  }
  return credentials;
}

async function loginToken(request: APIRequestContext, user: Credentials): Promise<string> {
  const response = await new UsersClient(request).login(user);
  if (response.status() !== 200) {
    throw new Error(`Login failed: HTTP ${response.status()}`);
  }
  return (await parseJson(response, LoginTokenSchema)).token;
}

/**
 * Teardown: deletes every rating of the user. The API has no user deletion
 * (D10), so the uniquely named user itself stays until the instance restarts.
 */
async function deleteAllRatings(request: APIRequestContext, token: string): Promise<void> {
  const response = await new RatingsClient(request, token).removeAll();
  if (response.status() !== 204) {
    throw new Error(`Cleanup DELETE /api/ratings failed: HTTP ${response.status()}`);
  }
}

export const test = base.extend<Fixtures>({
  // ---- UI page objects ----
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  advancedOptions: async ({ page }, use) => {
    await use(new AdvancedOptions(page));
  },
  recommendation: async ({ page }, use) => {
    await use(new RecommendationSection(page));
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  profilePage: async ({ page }, use) => {
    await use(new ProfilePage(page));
  },
  newUser: async ({ request }, use) => {
    const user = await registerUser(request, 'qa');
    await use(user);
    // Runs even when the test fails.
    await deleteAllRatings(request, await loginToken(request, user));
  },
  loginCredentials: async ({ request }, use) => {
    const { QP_USERNAME: username, QP_PASSWORD: password } = process.env;
    await use(username && password ? { username, password } : await registerUser(request, 'qa'));
  },

  // ---- API clients ----
  guestToken: async ({}, use) => {
    await use(process.env.QP_GUEST_TOKEN || randomBytes(8).toString('hex'));
  },
  authenticatedUser: async ({ request }, use, testInfo) => {
    const user = await registerUser(request, `user-${testInfo.workerIndex}`);
    const token = await loginToken(request, user);
    await use({ ...user, token });
    // Runs even when the test fails.
    await deleteAllRatings(request, token);
  },
  pizzaClient: async ({ request, guestToken }, use) => {
    await use(new PizzaClient(request, guestToken));
  },
  catalogClient: async ({ request, guestToken }, use) => {
    await use(new CatalogClient(request, guestToken));
  },
  usersClient: async ({ request }, use) => {
    await use(new UsersClient(request));
  },
  ratingsClient: async ({ request, authenticatedUser }, use) => {
    await use(new RatingsClient(request, authenticatedUser.token));
  },
  systemClient: async ({ request }, use) => {
    await use(new SystemClient(request));
  },
});

export { expect };
