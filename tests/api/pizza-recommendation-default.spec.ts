// spec: specs/api/pizza-recommendation-default.md

import { parseJson } from '../../api/http';
import {
  IngredientListSchema,
  PizzaRecommendationSchema,
  ToolListSchema,
} from '../../api/schemas';
import { test, expect } from '../../fixtures';

const DEFAULT_MAX_TOPPINGS = 5;
const DEFAULT_MAX_CALORIES = 1000;
const BASE_INGREDIENTS = 3;

test.describe('Client requests a pizza recommendation without restrictions', () => {
  test('Client requests a pizza recommendation without restrictions', async ({
    pizzaClient,
    catalogClient,
  }) => {
    const response = await pizzaClient.recommend({});

    // AC1: HTTP 200 with a JSON body.
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/json');

    // AC2-AC5: Runtime schema validation (pizza/calories/vegetarian, id/name<=64,
    // dough and every ingredient with identifier, name, calories, vegetarian).
    const body = await parseJson(response, PizzaRecommendationSchema);

    // AC3: Positive id and a non-empty name of at most 64 characters.
    expect(body.pizza.id).toBeGreaterThan(0);
    expect(body.pizza.name.length).toBeGreaterThan(0);
    expect(body.pizza.name.length).toBeLessThanOrEqual(64);

    // AC5: At least one ingredient.
    expect(body.pizza.ingredients.length).toBeGreaterThan(0);

    // AC6: The tool is one of the catalog tools.
    const tools = await parseJson(await catalogClient.tools(), ToolListSchema);
    expect(tools.tools).toContain(body.pizza.tool);

    // AC7: At most 5 toppings and at least 1; exactly 3 base ingredients (D17).
    const toppingNames = new Set(
      (await parseJson(await catalogClient.ingredients('topping'), IngredientListSchema)).ingredients.map(
        (i) => i.name,
      ),
    );
    const toppings = body.pizza.ingredients.filter((i) => toppingNames.has(i.name)).length;
    expect(toppings).toBeLessThanOrEqual(DEFAULT_MAX_TOPPINGS);
    expect(toppings).toBeGreaterThanOrEqual(1);
    expect(body.pizza.ingredients.length - toppings).toBe(BASE_INGREDIENTS);

    // AC8: Calories within the default limit.
    expect(body.calories).toBeLessThanOrEqual(DEFAULT_MAX_CALORIES);

    // AC9: `vegetarian` is true exactly when every ingredient is vegetarian.
    expect(body.vegetarian).toBe(body.pizza.ingredients.every((i) => i.vegetarian));

    // AC10: A second request returns a new recommendation.
    const second = await pizzaClient.recommend({});
    expect(second.status()).toBe(200);
    const secondBody = await parseJson(second, PizzaRecommendationSchema);
    expect(secondBody.pizza.id).not.toBe(body.pizza.id);
  });
});
