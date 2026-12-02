// spec: specs/performance/pizza-baseline.md
// Scenario: Short constant-arrival-rate baseline for the recommendation endpoint
//
// Run: k6 run tests/performance/pizza-baseline.spec.ts   (or: npm run perf:baseline)

import http from 'k6/http';
import { check } from 'k6';
import type { Options } from 'k6/options';
import { BASE_URL, HEADERS, PIZZA_ENDPOINT, pizzaPayload, safeJson } from './lib/config.ts';
import { summaryOutputs } from './lib/summary.ts';

export const options: Options = {
  scenarios: {
    pizza_baseline: {
      // Open model: k6 starts iterations at a fixed rate, independent of response time.
      // No sleep() in the iteration: the executor controls pacing.
      executor: 'constant-arrival-rate',
      rate: 5, // 5 iterations (= requests) ...
      timeUnit: '1s', // ... per second
      duration: '1m', // AC5: the run lasts 1 minute (plus graceful stop)
      preAllocatedVUs: 5,
      maxVUs: 20,
    },
  },
  // Thresholds derived from the 2026-12-02 baseline (median p95 114 ms, 0 % errors,
  // 0 dropped iterations; see the spec). Valid for the same local setup only.
  thresholds: {
    // AC2: p95 latency < 200 ms (~1.75x the baseline p95). No abortOnFail: p95 needs
    // the full window, and early samples include warm-up.
    [`http_req_duration{name:${PIZZA_ENDPOINT}}`]: ['p(95)<200'],
    // AC3: < 1 % failed requests. Abort after 10 s if exceeded: a failing server makes
    // the remaining latency numbers meaningless; the delay ignores a single early error.
    [`http_req_failed{name:${PIZZA_ENDPOINT}}`]: [
      { threshold: 'rate<0.01', abortOnFail: true, delayAbortEval: '10s' },
    ],
    // AC4: the full workload is delivered. No abort, so the final count helps diagnosis.
    dropped_iterations: ['count==0'],
    // AC1: > 99 % of checks pass (status 200 and a pizza in the body).
    checks: ['rate>0.99'],
  },
};

export default function (): void {
  const res = http.post(`${BASE_URL}/api/pizza`, pizzaPayload(), {
    headers: HEADERS,
    tags: { name: PIZZA_ENDPOINT },
  });

  check(res, {
    // AC1: every request returns 200.
    'status is 200': (r) => r.status === 200,
    // AC1: the body is a recommendation (does not throw on non-JSON bodies).
    'body has pizza.name': (r) => {
      const body = safeJson(r.body);
      return typeof body?.pizza?.name === 'string' && body.pizza.name.length > 0;
    },
  });
}

// AC5: k6 exits normally (code 0) at the end of the run.
export function handleSummary(data: any): Record<string, string> {
  return summaryOutputs('pizza-baseline', data);
}
