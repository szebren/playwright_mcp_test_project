// spec: specs/ui/pizza-recommendation.md
// seed: tests/seed.spec.ts

import { test, expect } from '../../fixtures';

test.describe('Guest requests a pizza and sees a recommendation', () => {
  test('Guest requests a pizza and sees a recommendation', async ({
    page,
    homePage,
    recommendation,
  }) => {
    // 1-2. Open the home page and wait until it is ready.
    await homePage.goto();
    await expect(homePage.heading).toBeVisible();

    // AC1: Button visible and enabled; no recommendation before the click.
    await expect(homePage.pizzaButton).toBeVisible();
    await expect(homePage.pizzaButton).toBeEnabled();
    await expect(recommendation.heading).toHaveCount(0);

    // 4-5. Request a pizza and wait for the recommendation.
    await homePage.requestPizza();

    // AC2: Level-2 heading "Our recommendation:" becomes visible.
    await expect(recommendation.heading).toBeVisible();

    // AC3: "Name: <non-empty>".
    await expect(recommendation.name).toBeVisible();

    // AC4: "Dough: <non-empty>".
    await expect(recommendation.dough).toBeVisible();

    // AC5: "Ingredients:" label and at least one non-empty list item.
    await expect(recommendation.ingredientsLabel).toBeVisible();
    await expect(recommendation.ingredients).not.toHaveCount(0);
    await expect(recommendation.ingredients.first()).toHaveText(/\S/);

    // AC6: "Tool: <non-empty>".
    await expect(recommendation.tool).toBeVisible();

    // AC7: "Calories per slice: <positive integer>".
    await expect(recommendation.calories).toHaveText(/^Calories per slice: [1-9]\d*$/);

    // AC8: Feedback buttons "No thanks" and "Love it!" are visible.
    await expect(recommendation.noThanksButton).toBeVisible();
    await expect(recommendation.loveItButton).toBeVisible();

    // AC9: Still on the home page; no login required.
    await expect(page).toHaveURL(/\/$/);
  });
});
