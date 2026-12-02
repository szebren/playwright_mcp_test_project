# Performance: POST /api/pizza baseline

## Scenario

**Short constant-arrival-rate baseline for the recommendation endpoint**

k6 sends `POST /api/pizza` at a steady rate for a short, fixed time to record
reference values for p95 latency, failure rate and dropped iterations. These
values are used later to set thresholds.

## Preconditions

- `pizza-smoke.md` passes.
- QuickPizza is running at `BASE_URL` (default `http://localhost:3333`), freshly
  started (to avoid effects of earlier data), `GET /ready` returns 200.
- No other load and no heavy processes on the host during the run.
- Record the environment (see Workload & thresholds) with each run.

## Test data

- Token: per-run random 16-character guest token (`QP_GUEST_TOKEN` may override).
- Body: `{}` (default restrictions).
- No user-owned data is created; no cleanup.

## Steps

1. Run `k6 run -e BASE_URL=http://localhost:3333 tests/performance/pizza-baseline.spec.ts`
   (or `npm run perf:baseline`).
2. Save the summary (`--summary-export` or `handleSummary`) with date, k6
   version, image tag and host info.
3. Repeat the run 3 times and record the median of each metric.

## Acceptance criteria

| ID   | Criterion |
|------|-----------|
| AC1  | Every request returns `200` with a pizza in the body (k6 `check`); threshold `checks: rate>0.99`. |
| AC2  | p95 of `http_req_duration{name:POST /api/pizza}` < 200 ms. |
| AC3  | `http_req_failed{name:POST /api/pizza}` rate < 1 % (aborts the run after 10 s if exceeded). |
| AC4  | `dropped_iterations` count == 0. |
| AC5  | The run lasts the configured 1 minute (plus graceful stop) and k6 exits normally. |

### Failure conditions

- k6 aborts, or results cannot be recorded.
- `dropped_iterations` > 0, which means `preAllocatedVUs`/`maxVUs` were too low
  and the workload was not delivered — fix the script before using the numbers.

## Observations from exploration (2026-12-02)

- Single requests took ~25-60 ms, so 5 req/s should need only 1-2 concurrent VUs.
- Every request creates a server-side pizza record (ids keep increasing); a
  restart between runs keeps runs comparable.

## Baseline results (2026-12-02)

### Environment

| Item | Value |
|------|-------|
| Machine / OS | Windows 11 Pro 10.0.26300, Intel Core i7-10750H @ 2.60 GHz (6 cores / 12 threads), 16 GB RAM |
| k6 | v2.4.0 (commit dd9395906d, go1.26.11, windows/amd64), on the same host |
| QuickPizza | Docker 28.5.2, image `ghcr.io/grafana/quickpizza-local:latest` (`sha256:29dbf276f9d7…`, built 2026-09-28), started with `docker run --rm -d --name quickpizza -p 3333:3333 ghcr.io/grafana/quickpizza-local:latest` at 2026-12-02T17:22Z |
| Deviation | The container was **not** restarted before or between runs (a restart would wipe its in-memory data). It had served the UI/API test suites earlier that day. |
| Workload | `constant-arrival-rate`, 5 req/s, 1 m, preAllocatedVUs 5 / maxVUs 20, `POST /api/pizza` body `{}`, random guest token, requests tagged `name: POST /api/pizza` |

### Results (3 consecutive runs)

| Run | Requests | p95 `http_req_duration` | avg / med / max | `http_req_failed` | `dropped_iterations` | checks | max VUs |
|-----|----------|-------------------------|-----------------|-------------------|----------------------|--------|---------|
| 1 | 300 | 111.74 ms | 65.71 / 67.77 / 117.80 ms | 0.00 % | 0 | 100 % | 5 |
| 2 | 301 | 114.14 ms | 67.94 / 67.41 / 118.67 ms | 0.00 % | 0 | 100 % | 5 |
| 3 | 301 | 115.00 ms | 68.32 / 67.28 / 119.34 ms | 0.00 % | 0 | 100 % | 5 |
| **Median** | 301 | **114.14 ms** | 67.94 / 67.41 / 118.67 ms | **0.00 %** | **0** | 100 % | 5 |

Notes: run-to-run spread of p95 is small (111.7-115.0 ms, ±1.5 %). The maximum
stays below ~120 ms, so the latency distribution is tight; 5 pre-allocated VUs
were enough (no extra VUs, no dropped iterations). JSON summaries are written
to `tests/performance/results/` (git-ignored).

## Out of scope

- Stress, spike and soak tests.
- Restrictions in the request body (can be added as a second scenario later).
- Thresholds for other environments (CI, other hardware): re-run the baseline there first.

## Workload & thresholds

| Item | Value |
|------|-------|
| Executor | `constant-arrival-rate` |
| Rate | 5 iterations per second (`rate: 5`, `timeUnit: '1s'`) |
| Duration | `1m` (≈ 300 requests) |
| preAllocatedVUs / maxVUs | 5 / 20 |
| Request | `POST /api/pizza`, body `{}`, `Authorization: Token <16 chars>` |
| Environment | Local Docker `ghcr.io/grafana/quickpizza-local:latest`, Windows 11 host, k6 on the same machine (record k6 version, CPU, RAM) |
| Metrics | `http_req_duration` p95, `http_req_failed` rate, `dropped_iterations` count, `checks` rate |
| Thresholds | See "Thresholds and reasoning" below (set 2026-12-02 from the 3-run baseline). |

### Thresholds and reasoning

| AC | Threshold | Reasoning | abortOnFail |
|----|-----------|-----------|-------------|
| AC2 | `http_req_duration{name:POST /api/pizza}`: `p(95)<200` | Baseline median p95 = 114 ms (111.7-115.0 ms, max < 120 ms). 200 ms is ~1.75× — headroom for normal noise, still catches a real regression. | No — p95 needs the full window; early samples include warm-up. |
| AC3 | `http_req_failed{name:POST /api/pizza}`: `rate<0.01` | Baseline had 0 errors; 1 % tolerates a single stray error in ~300 requests. | Yes, `delayAbortEval: '10s'` — a failing server makes the latency numbers meaningless; the delay avoids aborting on one early error. |
| AC4 | `dropped_iterations`: `count==0` | Baseline dropped none with 5 VUs. Any drop means the planned load was not delivered and the run is not comparable. | No — the final count helps diagnose the cause (too few VUs vs. slow server). |
| AC1 | `checks`: `rate>0.99` | Every request should return 200 with a pizza; aligned with the error-rate limit. | No |

These thresholds are valid only for the recorded environment (same machine,
Docker on Windows, k6 on the same host). Re-baseline before using them
elsewhere.
