# Performance: POST /api/pizza smoke test

## Scenario

**One-iteration k6 smoke test for the recommendation endpoint**

A single virtual user sends one `POST /api/pizza` request to confirm that the
k6 script, environment and endpoint work before any load is applied.

## Preconditions

- QuickPizza is running at `BASE_URL` (default `http://localhost:3333`);
  `GET /ready` returns 200.
- k6 is installed locally (`k6 version`).
- No other load is running against the instance.

## Test data

- Token: per-run random 16-character guest token (`Authorization: Token <token>`),
  overridable via env var `QP_GUEST_TOKEN`.
- Body: `{}`.
- No user-owned data is created; no cleanup.

## Steps

1. Run the k6 script with 1 VU and 1 iteration:
   `k6 run -e BASE_URL=http://localhost:3333 tests/performance/pizza-smoke.spec.ts`
   (or `npm run perf:smoke`).
2. Read the end-of-test summary.

## Acceptance criteria

| ID   | Criterion |
|------|-----------|
| AC1  | The single request returns status `200` (k6 `check`). |
| AC2  | The response body has `pizza.name` (non-empty string), `pizza.ingredients` with length > 0, and `calories` (calories per slice) as a positive number (k6 `check`; does not throw on non-JSON bodies). |
| AC3  | `checks` rate = 100 %. |
| AC4  | `http_req_failed` rate = 0. |
| AC5  | k6 exits with code 0. |

### Failure conditions

- Any failed check, a non-200 status, or a non-zero k6 exit code.

## Observations from exploration (2026-12-02)

- Single `curl` requests to `POST /api/pizza` took ~25-60 ms locally.
- Missing body returns 400 (`{"error":"EOF"}`); the script must send `{}`.
- Any 16-character token is accepted as the default user.
- First executable runs (2026-12-02, k6 v2.4.0, local Docker instance): 1 request,
  checks 100 %, `http_req_failed` 0 %, duration 78-118 ms, k6 exit code 0.

## Out of scope

- Latency thresholds (smoke test only proves the script works).
- Load behaviour (see `pizza-baseline.md`).

## Workload & thresholds

| Item | Value |
|------|-------|
| Executor | `shared-iterations` (k6 default) |
| VUs / iterations | 1 / 1 |
| Duration | single request (< 1 s expected) |
| Environment | Local Docker `ghcr.io/grafana/quickpizza-local:latest`, Windows 11 host, k6 on the same machine |
| Metrics recorded | `http_req_duration` p95, `http_req_failed` rate, `checks` |
| Thresholds | `checks: rate==1`, `http_req_failed: rate==0` (functional only); latency thresholds **TBD after baseline run** |
