# API: system health and configuration

## Scenario

**Operator checks that QuickPizza is live, ready and exposes its config**

The liveness, readiness and config endpoints respond without authentication.
These checks also serve as a pre-flight for the other API and performance tests.

## Preconditions

- QuickPizza is running at `BASE_URL` (default `http://localhost:3333`).

## Test data

None. No authentication. No cleanup.

## Steps

1. `GET /healthz`.
2. `GET /ready`.
3. `GET /api/config`.

## Acceptance criteria

| ID   | Criterion |
|------|-----------|
| AC1  | `/healthz` returns `200`. |
| AC2  | `/ready` returns `200`. |
| AC3  | `/api/config` returns `200` with a JSON object whose values are all strings (may be empty). |
| AC4  | None of the three requests needs an `Authorization` header. |

### Failure conditions

- Any non-200 status, or `/api/config` not returning a JSON object.

## Observations from exploration (2026-12-02)

- `/healthz` → 200, empty body.
- `/ready` → 200, empty body.
- `/api/config` → `200 {}` on the local Docker image.

## Discrepancies

| ID | Contract | Actual | Effect on the test |
|----|----------|--------|--------------------|
| D15 | Example shows `{"version": "...", "environment": "..."}`. | `{}` locally. | Only assert "object with string values"; do not require specific keys. |

## Out of scope

- `/metrics` (Prometheus format; useful for performance analysis, not functional tests).
- Admin and CSRF endpoints.

## Request & response notes

- `GET /healthz` → `200` / `500`; `GET /ready` → `200` / `500`.
- `GET /api/config` → `200 {[key]: string}` / `500`.
