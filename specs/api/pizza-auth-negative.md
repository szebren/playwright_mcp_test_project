# API: pizza recommendation without valid authorization

## Scenario

**Client without a valid token cannot get a pizza recommendation**

`POST /api/pizza` rejects requests that have no `Authorization` header or a
malformed token with `401`.

## Preconditions

- QuickPizza is running at `BASE_URL` (default `http://localhost:3333`).

## Test data

| Case | Authorization header |
|------|----------------------|
| N1 | (header omitted) |
| N2 | `Token abc` (too short) |
| N3 | `Token ` (empty token) |
| P1 (control) | `Token <random 16 chars>` |

Body for all cases: `{}`. No data created; no cleanup.

## Steps

1. For each case, send `POST /api/pizza` with `Content-Type: application/json`,
   body `{}` and the header from the table.
2. Record status and body.

## Acceptance criteria

| ID   | Criterion |
|------|-----------|
| AC1  | N1 returns `401` with JSON body `{"error": "authentication failed"}`. |
| AC2  | N2 returns `401` with the same error body. |
| AC3  | N3 returns `401`. |
| AC4  | The 401 responses contain no `pizza` field. |
| AC5  | Control P1 returns `200` (proves the endpoint is up and the 401s are caused by the header). |

### Failure conditions

- Any of N1-N3 returns 2xx or a pizza.
- P1 does not return 200.

## Observations from exploration (2026-12-02)

- No header → `401 {"error":"authentication failed"}`.
- `Token abc` → `401 {"error":"authentication failed"}`.
- `Bearer <16 chars>` → **200** with a pizza (see D7).
- Any well-formed 16-character token is accepted and maps to the default
  (guest) user.

## Discrepancies

| ID | Contract | Actual | Effect on the test |
|----|----------|--------|--------------------|
| D7 | Header format `Token {16 chars}`. | A `Bearer <16 chars>` header is also accepted (200). | Not asserted as a negative case; listed as an open question. If the scheme check is fixed later, add `Bearer` as N4. |

## Out of scope

- Token validity after logout (see `user-register-login-logout.md`).
- Other endpoints' auth (see `catalog-endpoints.md`, `ratings-negative.md`).

## Request & response notes

- Documented responses for `POST /api/pizza`: `200`, `401`, `500`.
- 401 body observed: `{"error":"authentication failed"}` (not documented in
  the contract; assert the status, and the `error` field as a string).
