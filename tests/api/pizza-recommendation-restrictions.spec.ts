// spec: specs/api/pizza-recommendation-restrictions.md

import { randomBytes } from 'node:crypto';
import type { PizzaClient } from '../../api/PizzaClient';
import { parseJson } from '../../api/http';
import {
  IngredientListSchema,
  PizzaRecommendationSchema,
  ToolListSchema,
  type PizzaRecommendation,
} from '../../api/schemas';
import type { Restrictions } from '../../api/types';
import type { CatalogClient } from '../../api/CatalogClient';
import { test, expect } from '../../fixtures';

/** Recommendations are random: each restriction is checked on several responses. */
const RUNS = 5;

/** Sends the same restrictions RUNS times; every response must be 200 and schema-valid (AC1). */
async function recommendRepeatedly(
  pizzaClient: PizzaClient,
  restrictions: Restrictions,
): Promise<PizzaRecommendation[]> {
  const results: PizzaRecommendation[] = [];
  for (let i = 0; i < RUNS; i++) {
    const response = await pizzaClient.recommend(restrictions);
    // AC1: HTTP 200 and a valid PizzaRecommendation body.
    expect(response.status()).toBe(200);
    results.push(await parseJson(response, PizzaRecommendationSchema));
  }
  return results;
}

async function toppingNames(catalogClient: CatalogClient): Promise<string[]> {
  const list = await parseJson(await catalogClient.ingredients('topping'), IngredientListSchema);
  return list.ingredients.map((i) => i.name);
}

async function toolNames(catalogClient: CatalogClient): Promise<string[]> {
  return (await parseJson(await catalogClient.tools(), ToolListSchema)).tools;
}

test.describe('Client requests a pizza that satisfies restrictions', () => {
  test('R1 max calories', async ({ pizzaClient }) => {
    // 600, not 500: 500 is best-effort on the server (D16).
    for (const result of await recommendRepeatedly(pizzaClient, { maxCaloriesPerSlice: 600 })) {
      // AC2: Calories never exceed the limit.
      expect(result.calories).toBeLessThanOrEqual(600);
    }
  });

  test('R2 vegetarian', async ({ pizzaClient }) => {
    for (const result of await recommendRepeatedly(pizzaClient, { mustBeVegetarian: true })) {
      // AC3: The pizza and every ingredient are vegetarian.
      expect(result.vegetarian).toBe(true);
      expect(result.pizza.ingredients.every((i) => i.vegetarian)).toBe(true);
    }
  });

  test('R3 excluded ingredients', async ({ pizzaClient, catalogClient }) => {
    // Exact catalog spelling: matching is case-sensitive (D3).
    const excluded = [...(await toppingNames(catalogClient)).slice(0, 2), 'Olive oil'];
    for (const result of await recommendRepeatedly(pizzaClient, { excludedIngredients: excluded })) {
      // AC4: No excluded ingredient appears.
      const names = result.pizza.ingredients.map((i) => i.name);
      expect(names.filter((name) => excluded.includes(name))).toEqual([]);
    }
  });

  test('R4 excluded tools', async ({ pizzaClient, catalogClient }) => {
    const tools = await toolNames(catalogClient);
    const remaining = tools[tools.length - 1];
    const excluded = tools.slice(0, -1);
    for (const result of await recommendRepeatedly(pizzaClient, { excludedTools: excluded })) {
      // AC5: The tool is never excluded, i.e. always the remaining one.
      expect(excluded).not.toContain(result.pizza.tool);
      expect(result.pizza.tool).toBe(remaining);
    }
  });

  test('R5 topping range', async ({ pizzaClient, catalogClient }) => {
    const toppings = new Set(await toppingNames(catalogClient));
    const restrictions = { minNumberOfToppings: 2, maxNumberOfToppings: 2 };
    for (const result of await recommendRepeatedly(pizzaClient, restrictions)) {
      const count = result.pizza.ingredients.filter((i) => toppings.has(i.name)).length;
      // AC6: At most 2 toppings; at least 1 (the minimum is best-effort, D17).
      expect(count).toBeLessThanOrEqual(2);
      expect(count).toBeGreaterThanOrEqual(1);
    }
  });

  test('R6 custom name', async ({ pizzaClient }) => {
    const customName = `QA ${randomBytes(4).toString('hex')}`;
    for (const result of await recommendRepeatedly(pizzaClient, { customName })) {
      // AC7: The pizza carries the requested name.
      expect(result.pizza.name).toBe(customName);
    }
  });

  test('R7 combined', async ({ pizzaClient, catalogClient }) => {
    const [excludedTool] = await toolNames(catalogClient);
    const restrictions = {
      maxCaloriesPerSlice: 600,
      mustBeVegetarian: true,
      excludedTools: [excludedTool],
    };
    for (const result of await recommendRepeatedly(pizzaClient, restrictions)) {
      // AC8: Calorie limit, vegetarian and tool exclusion hold together.
      expect(result.calories).toBeLessThanOrEqual(600);
      expect(result.vegetarian).toBe(true);
      expect(result.pizza.ingredients.every((i) => i.vegetarian)).toBe(true);
      expect(result.pizza.tool).not.toBe(excludedTool);
    }
  });
});
