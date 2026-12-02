// spec: specs/performance/pizza-smoke.md
// Scenario: One-iteration k6 smoke test for the recommendation endpoint
//
// Run: k6 run tests/performance/pizza-smoke.spec.ts   (or: npm run perf:smoke)

import http from 'k6/http';
import { check } from 'k6';
import type { Options } from 'k6/options';
import { BASE_URL, HEADERS, PIZZA_ENDPOINT, pizzaPayload, safeJson } from './lib/config.ts';
import { summaryOutputs } from './lib/summary.ts';

export const options: Options = {
  vus: 1,
  iterations: 1,
  thresholds: {
    // AC3: every check passes.
    checks: ['rate==1'],
    // AC4: no failed HTTP request.
    http_req_failed: ['rate==0'],
  },
};

export default function (): void {
  const res = http.post(`${BASE_URL}/api/pizza`, pizzaPayload(), {
    headers: HEADERS,
    tags: { name: PIZZA_ENDPOINT },
  });
  const body = safeJson(res.body);

  check(res, {
    // AC1: the request returns 200.
    'status is 200': (r) => r.status === 200,
    // AC2: pizza.name is a non-empty string.
    'pizza.name is non-empty': () => typeof body?.pizza?.name === 'string' && body.pizza.name.length > 0,
    // AC2: the pizza has at least one ingredient.
    'ingredients length > 0': () => Array.isArray(body?.pizza?.ingredients) && body.pizza.ingredients.length > 0,
    // AC2: calories (per slice) is a positive number.
    'calories per slice > 0': () => typeof body?.calories === 'number' && body.calories > 0,
  });
}

// AC5: k6 exits with code 0 when all thresholds pass (non-zero otherwise).
export function handleSummary(data: any): Record<string, string> {
  return summaryOutputs('pizza-smoke', data);
}
