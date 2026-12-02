import type { Locator, Page } from '@playwright/test';

/** Result of submitting the login form (`POST /api/users/token/login?set_cookie=true`). */
export interface LoginResult {
  status: number;
  body: { token?: string; error?: string };
}

/** `/login` while logged out: the sign-in form. */
export class LoginPage {
  readonly heading: Locator;
  /** Accessible names include a credentials hint, so match on the label prefix only. */
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly signInButton: Locator;
  readonly failureMessage: Locator;
  readonly backToMainLink: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 1, name: 'QuickPizza User Login' });
    this.usernameInput = page.getByRole('textbox', { name: /^Username/ });
    this.passwordInput = page.getByRole('textbox', { name: /^Password/ });
    this.signInButton = page.getByRole('button', { name: 'Sign in' });
    this.failureMessage = page.getByText('Login failed: Unauthorized');
    this.backToMainLink = page.getByRole('link', { name: 'Back to main page' });
  }

  async goto(): Promise<void> {
    await this.page.goto('/login');
  }

  /** Fills the form, clicks "Sign in" and returns the login API response. */
  async login(username: string, password: string): Promise<LoginResult> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    const responsePromise = this.page.waitForResponse((r) =>
      r.url().includes('/api/users/token/login'),
    );
    await this.signInButton.click();
    const response = await responsePromise;
    return { status: response.status(), body: await response.json() };
  }

  /** Clicks "Sign in" without filling anything (browser validation blocks the submit). */
  async submitEmpty(): Promise<void> {
    await this.signInButton.click();
  }

  /** Native constraint-validation message of the Username input ('' when valid). */
  async usernameValidationMessage(): Promise<string> {
    return this.usernameInput.evaluate((el) => (el as HTMLInputElement).validationMessage);
  }

  async backToMain(): Promise<void> {
    await this.backToMainLink.click();
  }
}
