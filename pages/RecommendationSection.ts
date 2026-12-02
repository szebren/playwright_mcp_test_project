import type { Locator, Page } from '@playwright/test';

/** Data captured from one `POST /api/ratings` round trip triggered by a feedback button. */
export interface RatingResult {
  status: number;
  requestBody: { pizza_id: number; stars: number };
  authorization: string | undefined;
  body: { id?: number; stars?: number; pizza_id?: number; error?: string };
}

/** The "Our recommendation:" block on the home page, including the feedback buttons. */
export class RecommendationSection {
  readonly heading: Locator;
  readonly name: Locator;
  readonly dough: Locator;
  readonly ingredientsLabel: Locator;
  /** The section has no landmark; the ingredients list is the only list on the home page. */
  readonly ingredients: Locator;
  readonly tool: Locator;
  readonly calories: Locator;
  readonly noThanksButton: Locator;
  readonly loveItButton: Locator;
  readonly loginFirstMessage: Locator;
  readonly ratedMessage: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 2, name: 'Our recommendation:' });
    this.name = page.getByText(/^Name: .+/);
    this.dough = page.getByText(/^Dough: .+/);
    this.ingredientsLabel = page.getByText('Ingredients:', { exact: true });
    this.ingredients = page.getByRole('list').getByRole('listitem');
    this.tool = page.getByText(/^Tool: .+/);
    this.calories = page.getByText(/^Calories per slice: \d+$/);
    this.noThanksButton = page.getByRole('button', { name: 'No thanks' });
    this.loveItButton = page.getByRole('button', { name: 'Love it!' });
    this.loginFirstMessage = page.getByText('Please log in first.');
    this.ratedMessage = page.getByText('Rated!');
  }

  /** Reads the number from "Calories per slice: N". */
  async caloriesPerSlice(): Promise<number> {
    const text = (await this.calories.textContent()) ?? '';
    return Number(text.replace(/\D+/g, ''));
  }

  async loveIt(): Promise<RatingResult> {
    return this.rate(this.loveItButton);
  }

  async noThanks(): Promise<RatingResult> {
    return this.rate(this.noThanksButton);
  }

  private async rate(button: Locator): Promise<RatingResult> {
    const responsePromise = this.page.waitForResponse(
      (r) => r.url().endsWith('/api/ratings') && r.request().method() === 'POST',
    );
    await button.click();
    const response = await responsePromise;
    return {
      status: response.status(),
      requestBody: response.request().postDataJSON(),
      authorization: response.request().headers()['authorization'],
      body: await response.json(),
    };
  }
}
