// spec: specs/ui/recommendation-feedback.md
// seed: tests/seed.spec.ts

import { test, expect } from '../../fixtures';

test.describe('Guest rates a recommendation', () => {
  test('Guest rates a recommendation', async ({ page, homePage, recommendation }) => {
    // 1-2. Open the home page and get a recommendation.
    await homePage.goto();
    const pizza = await homePage.requestPizza();
    const pizzaId = pizza.body!.pizza.id;
    await expect(recommendation.heading).toBeVisible();

    // AC1: Both feedback buttons visible and enabled; no login message yet.
    await expect(recommendation.noThanksButton).toBeEnabled();
    await expect(recommendation.loveItButton).toBeEnabled();
    await expect(recommendation.loginFirstMessage).toHaveCount(0);

    // 4. Love it!
    const love = await recommendation.loveIt();

    // AC2: Love it! sends the recommended pizza id with 5 stars.
    expect(love.requestBody).toEqual({ pizza_id: pizzaId, stars: 5 });

    // AC3: No Authorization header; HTTP 401 with the authentication error.
    expect(love.authorization).toBeUndefined();
    expect(love.status).toBe(401);
    expect(love.body).toEqual({ error: 'authentication failed' });

    // AC4: Login message is shown and the recommendation stays on screen.
    await expect(recommendation.loginFirstMessage).toBeVisible();
    await expect(recommendation.heading).toBeVisible();

    // AC9: "Rated!" is never shown for a guest.
    await expect(recommendation.ratedMessage).toHaveCount(0);

    // 6. No thanks on the same recommendation.
    const noThanks = await recommendation.noThanks();

    // AC5: Same pizza id with 1 star, HTTP 401.
    expect(noThanks.requestBody).toEqual({ pizza_id: pizzaId, stars: 1 });
    expect(noThanks.status).toBe(401);

    // AC6: The login message is shown exactly once.
    await expect(recommendation.loginFirstMessage).toHaveCount(1);

    // AC7: The user stays on the home page.
    await expect(page).toHaveURL(/\/$/);

    // AC9: Still no "Rated!".
    await expect(recommendation.ratedMessage).toHaveCount(0);

    // 7. A new recommendation.
    await homePage.requestPizza();

    // AC8: The login message is removed.
    await expect(recommendation.loginFirstMessage).toHaveCount(0);
    await expect(recommendation.ratedMessage).toHaveCount(0);
  });
});
