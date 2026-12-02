// spec: specs/ui/logged-in-ratings-view.md
// seed: tests/seed.spec.ts

import { test, expect } from '../../fixtures';

test.describe('Logged-in user views their ratings and logs out', () => {
  test('Logged-in user views their ratings and logs out', async ({
    page,
    request,
    homePage,
    recommendation,
    loginPage,
    profilePage,
    newUser, // 1. Registered via API; its ratings are deleted in fixture teardown.
  }) => {
    // 2. Log in through the UI.
    await loginPage.goto();
    const login = await loginPage.login(newUser.username, newUser.password);
    expect(login.status).toBe(200);
    await expect(profilePage.heading).toBeVisible();

    // AC1: A new user has the single item "No ratings yet".
    await expect(profilePage.ratings).toHaveCount(1);
    await expect(profilePage.noRatingsItem).toBeVisible();

    // 4. Back to the home page.
    await profilePage.backToMain();

    // AC2: Header shows Profile, not Login.
    await expect(homePage.profileLink).toBeVisible();
    await expect(homePage.loginLink).toHaveCount(0);

    // 5-6. Get a recommendation and rate it.
    const pizza = await homePage.requestPizza();
    const pizzaId = pizza.body!.pizza.id;
    await expect(recommendation.heading).toBeVisible();
    const rating = await recommendation.loveIt();

    // AC3: { pizza_id, stars: 5 } is sent; HTTP 201 with id, stars 5 and the same pizza_id.
    expect(rating.requestBody).toEqual({ pizza_id: pizzaId, stars: 5 });
    expect(rating.status).toBe(201);
    expect(rating.body).toMatchObject({ stars: 5, pizza_id: pizzaId });
    expect(rating.body.id).toEqual(expect.any(Number));
    const ratingId = rating.body.id!;

    // AC4: "Rated!" shown instead of the login message; buttons stay.
    await expect(recommendation.ratedMessage).toBeVisible();
    await expect(recommendation.loginFirstMessage).toHaveCount(0);
    await expect(recommendation.loveItButton).toBeVisible();
    await expect(recommendation.noThanksButton).toBeVisible();

    // 7-8. Open the profile and read the ratings.
    await homePage.openProfile();
    await expect(profilePage.heading).toBeVisible();

    // AC5: The list shows the new rating.
    await expect(profilePage.rating(ratingId, 5, pizzaId)).toBeVisible();

    // AC6: "No ratings yet" is gone and there is exactly one item.
    await expect(profilePage.noRatingsItem).toHaveCount(0);
    await expect(profilePage.ratings).toHaveCount(1);

    // 9. Log out.
    await profilePage.logout();

    // AC7: Home page with the Login link, no Profile link.
    await expect(page).toHaveURL(/\/$/);
    await expect(homePage.loginLink).toBeVisible();
    await expect(homePage.profileLink).toHaveCount(0);

    // AC8: The qp_user_token cookie is gone.
    const cookies = await page.context().cookies();
    expect(cookies.map((c) => c.name)).not.toContain('qp_user_token');

    // 11. Cleanup now (the newUser teardown repeats it safely if the test fails earlier).
    const apiLogin = await request.post('/api/users/token/login', { data: newUser });
    const { token } = await apiLogin.json();
    const auth = { Authorization: `Token ${token}` };
    expect((await request.delete('/api/ratings', { headers: auth })).status()).toBe(204);

    // AC9: The user has no ratings left.
    const remaining = await request.get('/api/ratings', { headers: auth });
    expect(await remaining.json()).toEqual({ ratings: [] });
  });
});
