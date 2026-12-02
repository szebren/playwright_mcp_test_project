// spec: specs/api/ratings-crud.md

import { RatingsClient } from '../../api/RatingsClient';
import { parseJson } from '../../api/http';
import { PizzaRecommendationSchema, RatingListSchema, RatingSchema } from '../../api/schemas';
import { test, expect } from '../../fixtures';

test.describe('Registered user creates, reads, updates and deletes a rating', () => {
  // `authenticatedUser` (behind `ratingsClient`) deletes all of its ratings in teardown.
  test('Registered user creates, reads, updates and deletes a rating', async ({
    request,
    guestToken,
    pizzaClient,
    ratingsClient,
  }) => {
    const pizza = await pizzaClient.recommend({});
    expect(pizza.status()).toBe(200);
    const pizzaId = (await parseJson(pizza, PizzaRecommendationSchema)).pizza.id;

    // 1. A new user has no ratings.
    const initial = await ratingsClient.list();
    // AC1: 200 and an empty list.
    expect(initial.status()).toBe(200);
    expect(await parseJson(initial, RatingListSchema)).toEqual({ ratings: [] });

    // 2. Create.
    const created = await ratingsClient.create({ stars: 5, pizza_id: pizzaId });
    // AC2: 201 with a positive id, 5 stars and the pizza id.
    expect(created.status()).toBe(201);
    const rating = await parseJson(created, RatingSchema);
    expect(rating).toMatchObject({ stars: 5, pizza_id: pizzaId });

    // 3. List.
    const listed = await ratingsClient.list();
    // AC3: Exactly the created rating.
    expect(listed.status()).toBe(200);
    expect(await parseJson(listed, RatingListSchema)).toEqual({ ratings: [rating] });

    // 4. Get by id.
    const fetched = await ratingsClient.get(rating.id);
    // AC4: 200 with the same rating.
    expect(fetched.status()).toBe(200);
    expect(await parseJson(fetched, RatingSchema)).toEqual(rating);

    // 5. PUT.
    const updated = await ratingsClient.update(rating.id, { stars: 4, pizza_id: pizzaId });
    // AC5: 200 with 4 stars, same id and pizza id.
    expect(updated.status()).toBe(200);
    expect(await parseJson(updated, RatingSchema)).toEqual({ ...rating, stars: 4 });

    // 6. PATCH with only stars (works although the schema requires pizza_id, D12).
    const patched = await ratingsClient.patch(rating.id, { stars: 3 });
    // AC6: 200 with 3 stars, pizza id unchanged.
    expect(patched.status()).toBe(200);
    expect(await parseJson(patched, RatingSchema)).toEqual({ ...rating, stars: 3 });

    // 6a. Ownership: another user (the shared guest user) cannot see the rating.
    const otherUser = new RatingsClient(request, guestToken);
    // AC10: 404 for the rating id and absent from the other user's list.
    expect((await otherUser.get(rating.id)).status()).toBe(404);
    const otherList = await otherUser.list();
    expect(otherList.status()).toBe(200);
    expect((await parseJson(otherList, RatingListSchema)).ratings.map((r) => r.id)).not.toContain(
      rating.id,
    );

    // 7. Delete.
    const deleted = await ratingsClient.remove(rating.id);
    // AC7: 204 with an empty body.
    expect(deleted.status()).toBe(204);
    expect(await deleted.text()).toBe('');

    // 8. Gone.
    // AC8: 404.
    expect((await ratingsClient.get(rating.id)).status()).toBe(404);

    // 9. Explicit cleanup (the fixture teardown repeats it if the test fails earlier).
    // AC9: 204 and an empty list afterwards.
    expect((await ratingsClient.removeAll()).status()).toBe(204);
    expect(await parseJson(await ratingsClient.list(), RatingListSchema)).toEqual({ ratings: [] });
  });
});
