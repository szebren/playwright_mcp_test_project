// spec: specs/api/ratings-negative.md

import { RatingsClient } from '../../api/RatingsClient';
import { parseJson } from '../../api/http';
import { ErrorSchema, PizzaRecommendationSchema, RatingListSchema } from '../../api/schemas';
import { test, expect } from '../../fixtures';

test.describe('Invalid rating requests are rejected', () => {
  // `authenticatedUser` (behind `ratingsClient`) deletes all of its ratings in teardown,
  // which also removes anything created if a validation unexpectedly passes.
  test('Invalid rating requests are rejected', async ({ request, pizzaClient, ratingsClient }) => {
    const pizza = await pizzaClient.recommend({});
    expect(pizza.status()).toBe(200);
    const pizzaId = (await parseJson(pizza, PizzaRecommendationSchema)).pizza.id;

    // V1 / V2: stars out of range.
    const tooMany = await ratingsClient.create({ stars: 6, pizza_id: pizzaId });
    const tooFew = await ratingsClient.create({ stars: 0, pizza_id: pizzaId });
    // AC1: 400 and the error explains the 1-5 range.
    expect(tooMany.status()).toBe(400);
    expect((await parseJson(tooMany, ErrorSchema)).error).toMatch(/between 1 and 5/);
    expect(tooFew.status()).toBe(400);
    expect((await parseJson(tooFew, ErrorSchema)).error).toMatch(/between 1 and 5/);

    // V3: no pizza_id.
    const noPizza = await ratingsClient.create({ stars: 3 });
    // AC2: 400 with an error message.
    expect(noPizza.status()).toBe(400);
    await parseJson(noPizza, ErrorSchema);

    // V4: unknown pizza_id.
    const unknownPizza = await ratingsClient.create({ stars: 3, pizza_id: 999999999 });
    // AC3: 400 with an error message.
    expect(unknownPizza.status()).toBe(400);
    await parseJson(unknownPizza, ErrorSchema);

    // V5 / V6: no token.
    const anonymous = new RatingsClient(request);
    // AC4: 401 for create and list.
    expect((await anonymous.create({ stars: 3, pizza_id: pizzaId })).status()).toBe(401);
    expect((await anonymous.list()).status()).toBe(401);

    // V7: unknown rating id.
    const unknownRating = await ratingsClient.get(999999999);
    // AC5: 404.
    expect(unknownRating.status()).toBe(404);

    // V8: delete an unknown rating id. Contract says 404; the server answers 400 (D13).
    test.info().annotations.push({
      type: 'contract-deviation',
      description: 'D13: DELETE /api/ratings/{unknown id} returns 400; the contract documents 404.',
    });
    const deleteUnknown = await ratingsClient.remove(999999999);
    // AC6: An error status — currently 400 (documented deviation).
    expect(deleteUnknown.status()).toBe(400);
    await parseJson(deleteUnknown, ErrorSchema);

    // AC7: No invalid request created a rating.
    expect(await parseJson(await ratingsClient.list(), RatingListSchema)).toEqual({ ratings: [] });
  });
});
