// spec: specs/api/pizza-auth-negative.md

import { PizzaClient } from '../../api/PizzaClient';
import { parseJson } from '../../api/http';
import { ErrorSchema, PizzaRecommendationSchema } from '../../api/schemas';
import { test, expect } from '../../fixtures';

test.describe('Client without a valid token cannot get a pizza recommendation', () => {
  test('Client without a valid token cannot get a pizza recommendation', async ({
    request,
    pizzaClient,
  }) => {
    // N1: no Authorization header.
    const noHeader = await new PizzaClient(request).recommend({});
    // AC1: 401 with {"error": "authentication failed"}.
    expect(noHeader.status()).toBe(401);
    const noHeaderBody = await parseJson(noHeader, ErrorSchema);
    expect(noHeaderBody.error).toBe('authentication failed');
    // AC4: No pizza in the error response.
    expect(noHeaderBody).not.toHaveProperty('pizza');

    // N2: too-short token.
    const shortToken = await new PizzaClient(request, 'abc').recommend({});
    // AC2: 401 with the same error body.
    expect(shortToken.status()).toBe(401);
    const shortTokenBody = await parseJson(shortToken, ErrorSchema);
    expect(shortTokenBody.error).toBe('authentication failed');
    // AC4: No pizza in the error response.
    expect(shortTokenBody).not.toHaveProperty('pizza');

    // N3: empty token ("Token ").
    const emptyToken = await new PizzaClient(request, '').recommend({});
    // AC3: 401.
    expect(emptyToken.status()).toBe(401);
    // AC4: No pizza in the error response.
    expect(await parseJson(emptyToken, ErrorSchema)).not.toHaveProperty('pizza');

    // P1 (control): a well-formed 16-character token.
    const control = await pizzaClient.recommend({});
    // AC5: 200, proving the 401s are caused by the header.
    expect(control.status()).toBe(200);
    await parseJson(control, PizzaRecommendationSchema);
  });
});
