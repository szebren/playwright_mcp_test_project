import type { Locator, Page } from '@playwright/test';

/** Data captured from one `POST /api/pizza` round trip. */
export interface PizzaResult {
  status: number;
  /** Restrictions the UI sent. */
  requestBody: Record<string, unknown>;
  /** Parsed JSON body, or `null` when the server sent no JSON (e.g. HTTP 500). */
  body: PizzaResponseBody | null;
}

export interface PizzaResponseBody {
  pizza: {
    id: number;
    name: string;
    tool: string;
    ingredients: { name: string; vegetarian: boolean }[];
  };
  calories: number;
  vegetarian: boolean;
}

/** QuickPizza home page (`/`): header, hero and the "Pizza, Please!" action. */
export class HomePage {
  readonly heading: Locator;
  readonly pizzaButton: Locator;
  readonly loginLink: Locator;
  readonly profileLink: Locator;
  /** Visible label of the Advanced toggle (see enableAdvanced). */
  readonly advancedToggle: Locator;
  readonly recommendationError: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', {
      level: 1,
      name: 'Looking to break out of your pizza routine?',
    });
    this.pizzaButton = page.getByRole('button', { name: 'Pizza, Please!' });
    this.loginLink = page.getByRole('link', { name: 'Login' });
    this.profileLink = page.getByRole('link', { name: 'Profile' });
    // The real checkbox is visually hidden (sr-only) and a styled <div> intercepts
    // clicks on it, so the visible label text is the element a user actually clicks.
    this.advancedToggle = page.getByText('Advanced', { exact: true });
    this.recommendationError = page.getByText(
      '500: Failed to get pizza recommendation. Please try again.',
    );
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
  }

  /** Clicks "Pizza, Please!" and returns the request/response of `POST /api/pizza`. */
  async requestPizza(): Promise<PizzaResult> {
    const responsePromise = this.page.waitForResponse(
      (r) => r.url().endsWith('/api/pizza') && r.request().method() === 'POST',
    );
    await this.pizzaButton.click();
    const response = await responsePromise;
    const text = await response.text();
    return {
      status: response.status(),
      requestBody: response.request().postDataJSON() ?? {},
      body: text ? (JSON.parse(text) as PizzaResponseBody) : null,
    };
  }

  /** Toggles Advanced mode on or off (same control for both). */
  async toggleAdvanced(): Promise<void> {
    await this.advancedToggle.click();
  }

  async openLogin(): Promise<void> {
    await this.loginLink.click();
  }

  async openProfile(): Promise<void> {
    await this.profileLink.click();
  }
}
