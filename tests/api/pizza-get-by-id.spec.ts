// spec: specs/api/pizza-get-by-id.md

import { PizzaClient } from '../../api/PizzaClient';
import { parseJson } from '../../api/http';
import { PizzaRecommendationSchema, PizzaSchema } from '../../api/schemas';
import { test, expect } from '../../fixtures';

test.describe('Client fetches a previously recommended pizza by its id', () => {
  test('Client fetches a previously recommended pizza by its id', async ({ request, pizzaClient }) => {
    // 1. Create a pizza to look up.
    const created = await pizzaClient.recommend({});
    expect(created.status()).toBe(200);
    const { pizza } = await parseJson(created, PizzaRecommendationSchema);

    // 2. Fetch it by id.
    const byId = await pizzaClient.getById(pizza.id);
    // AC1: 200 with a bare Pizza object (not wrapped in `pizza`).
    expect(byId.status()).toBe(200);
    const fetched = await parseJson(byId, PizzaSchema);

    // AC2: Same id, name, tool and ingredient names (order is not preserved by the server).
    const sortedNames = (ingredients: { name: string }[]) => ingredients.map((i) => i.name).sort();
    expect(fetched.id).toBe(pizza.id);
    expect(fetched.name).toBe(pizza.name);
    expect(fetched.tool).toBe(pizza.tool);
    expect(sortedNames(fetched.ingredients)).toEqual(sortedNames(pizza.ingredients));

    // AC3: Unknown numeric id → 404.
    expect((await pizzaClient.getById(999999999)).status()).toBe(404);

    // AC4: Non-numeric id → 404 (router level, plain-text body).
    expect((await pizzaClient.getById('abc')).status()).toBe(404);

    // AC5: No token → 401 (undocumented in the contract, D8).
    expect((await new PizzaClient(request).getById(pizza.id)).status()).toBe(401);
  });
});
