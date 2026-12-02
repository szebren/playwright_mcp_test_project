// spec: specs/api/catalog-endpoints.md

import { CatalogClient } from '../../api/CatalogClient';
import { parseJson } from '../../api/http';
import { DoughListSchema, IngredientListSchema, ToolListSchema } from '../../api/schemas';
import type { IngredientType } from '../../api/types';
import { test, expect } from '../../fixtures';

const TYPES: IngredientType[] = ['olive_oil', 'tomato', 'mozzarella', 'topping'];

test.describe('Client reads the ingredient, dough and tool catalogs', () => {
  test('Client reads the ingredient, dough and tool catalogs', async ({ request, catalogClient }) => {
    // 1. Every documented ingredient type.
    for (const type of TYPES) {
      const response = await catalogClient.ingredients(type);
      // AC1: 200 and a non-empty, schema-valid ingredient list.
      expect(response.status(), `ingredients/${type}`).toBe(200);
      await parseJson(response, IngredientListSchema);
    }

    // AC2: Toppings include vegetarian and non-vegetarian items.
    const toppings = await parseJson(await catalogClient.ingredients('topping'), IngredientListSchema);
    expect(toppings.ingredients.some((i) => i.vegetarian)).toBe(true);
    expect(toppings.ingredients.some((i) => !i.vegetarian)).toBe(true);

    // 2. Unknown type (plain-text 400 body, D14 — status only).
    // AC3: 400.
    expect((await catalogClient.ingredients('bogus')).status()).toBe(400);

    // 3. Doughs.
    const doughs = await catalogClient.doughs();
    // AC4: 200 and a non-empty, schema-valid dough list.
    expect(doughs.status()).toBe(200);
    await parseJson(doughs, DoughListSchema);

    // 4. Tools.
    const tools = await catalogClient.tools();
    // AC5: 200 and a non-empty list of unique, non-empty names.
    expect(tools.status()).toBe(200);
    const toolNames = (await parseJson(tools, ToolListSchema)).tools;
    expect(new Set(toolNames).size).toBe(toolNames.length);

    // 5. Without a token.
    const anonymous = new CatalogClient(request);
    // AC6: 401 on all three endpoints.
    expect((await anonymous.ingredients('topping')).status()).toBe(401);
    expect((await anonymous.doughs()).status()).toBe(401);
    expect((await anonymous.tools()).status()).toBe(401);
  });
});
