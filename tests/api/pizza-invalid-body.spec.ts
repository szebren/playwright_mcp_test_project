// spec: specs/api/pizza-invalid-body.md

import { parseJson } from '../../api/http';
import { ErrorSchema } from '../../api/schemas';
import { test, expect } from '../../fixtures';

test.describe('Client sends an invalid restrictions body', () => {
  test('Client sends an invalid restrictions body', async ({ pizzaClient }) => {
    // I1: not JSON at all.
    const notJson = await pizzaClient.recommendRaw('not json');
    // AC1: 400 with a non-empty error string.
    expect(notJson.status()).toBe(400);
    const notJsonBody = await parseJson(notJson, ErrorSchema);
    // AC4: No pizza in the error response.
    expect(notJsonBody).not.toHaveProperty('pizza');

    // I2: wrong type for maxCaloriesPerSlice.
    const badCalories = await pizzaClient.recommendRaw(JSON.stringify({ maxCaloriesPerSlice: 'abc' }));
    // AC2: 400 and the error names the field.
    expect(badCalories.status()).toBe(400);
    const badCaloriesBody = await parseJson(badCalories, ErrorSchema);
    expect(badCaloriesBody.error).toContain('maxCaloriesPerSlice');
    // AC4: No pizza in the error response.
    expect(badCaloriesBody).not.toHaveProperty('pizza');

    // I3: wrong type for mustBeVegetarian.
    const badVegetarian = await pizzaClient.recommendRaw(JSON.stringify({ mustBeVegetarian: 'yes' }));
    // AC3: 400 and the error names the field.
    expect(badVegetarian.status()).toBe(400);
    const badVegetarianBody = await parseJson(badVegetarian, ErrorSchema);
    expect(badVegetarianBody.error).toContain('mustBeVegetarian');
    // AC4: No pizza in the error response.
    expect(badVegetarianBody).not.toHaveProperty('pizza');

    // I4: no body at all. Known contract deviation: the body is documented as optional.
    test.info().annotations.push({
      type: 'contract-deviation',
      description: 'D1: POST /api/pizza without a body returns 400 {"error":"EOF"}; the contract marks the body optional.',
    });
    const noBody = await pizzaClient.recommendRaw(undefined);
    // AC5: Current behavior is 400 with an error body (documented as a deviation).
    expect(noBody.status()).toBe(400);
    const noBodyBody = await parseJson(noBody, ErrorSchema);
    // AC4: No pizza in the error response.
    expect(noBodyBody).not.toHaveProperty('pizza');
  });
});
