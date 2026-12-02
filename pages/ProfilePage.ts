import type { Locator, Page } from '@playwright/test';

/** `/login` while logged in: the user's ratings ("Profile"). */
export class ProfilePage {
  readonly heading: Locator;
  readonly ratingsList: Locator;
  readonly ratings: Locator;
  readonly noRatingsItem: Locator;
  readonly clearRatingsButton: Locator;
  readonly logoutButton: Locator;
  readonly backToMainLink: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 2, name: 'Your Pizza Ratings:' });
    this.ratingsList = page.getByRole('list');
    this.ratings = this.ratingsList.getByRole('listitem');
    this.noRatingsItem = this.ratings.filter({ hasText: 'No ratings yet' });
    this.clearRatingsButton = page.getByRole('button', { name: 'Clear Ratings' });
    this.logoutButton = page.getByRole('button', { name: 'Logout' });
    this.backToMainLink = page.getByRole('link', { name: 'Back to main page' });
  }

  /** The list item for one rating, as rendered: "Rating ID: n (stars=s, pizza_id=p)". */
  rating(id: number, stars: number, pizzaId: number): Locator {
    return this.ratings.filter({
      hasText: `Rating ID: ${id} (stars=${stars}, pizza_id=${pizzaId})`,
    });
  }

  async backToMain(): Promise<void> {
    await this.backToMainLink.click();
  }

  /** Clicks "Logout"; the app navigates to the home page. */
  async logout(): Promise<void> {
    await this.logoutButton.click();
    await this.page.waitForURL((url) => url.pathname === '/');
  }
}
