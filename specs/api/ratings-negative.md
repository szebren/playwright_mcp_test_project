# API: ratings validation and authorization errors

## Scenario

**Invalid rating requests are rejected**

The ratings API rejects out-of-range stars, missing or unknown pizza ids,
missing tokens and unknown rating ids.

## Preconditions

- QuickPizza is running at `BASE_URL` (default `http://localhost:3333`).
- A unique user registered and logged in during setup (token T).
- A valid pizza id P from `POST /api/pizza`.

## Test data

| Case | Request |
|------|---------|
| V1 | `POST /api/ratings` `{"stars": 6, "pizza_id": P}` |
| V2 | `POST /api/ratings` `{"stars": 0, "pizza_id": P}` |
| V3 | `POST /api/ratings` `{"stars": 3}` (no pizza_id) |
| V4 | `POST /api/ratings` `{"stars": 3, "pizza_id": 999999999}` |
| V5 | `POST /api/ratings` without token |
| V6 | `GET /api/ratings` without token |
| V7 | `GET /api/ratings/999999999` with T |
| V8 | `DELETE /api/ratings/999999999` with T |

## Cleanup

- Always call `DELETE /api/ratings` with T after the test (removes anything
  created by mistake if a validation unexpectedly passes).

## Steps

1. Send each request V1-V8 and record status and body.
2. `GET /api/ratings` with T.

## Acceptance criteria

| ID   | Criterion |
|------|-----------|
| AC1  | V1 and V2 return `400`; `error` mentions that stars must be between 1 and 5. |
| AC2  | V3 returns `400` with a non-empty `error`. |
| AC3  | V4 returns `400` with a non-empty `error`. |
| AC4  | V5 and V6 return `401`. |
| AC5  | V7 returns `404`. |
| AC6  | V8 returns an error status (observed `400`, documented `404` — see D13). |
| AC7  | Step 2 returns `{"ratings": []}` (no invalid request created a rating). |

### Failure conditions

- Any invalid request returns 2xx or creates a rating.

## Observations from exploration (2026-12-02)

- stars 6 / 0 → `400 {"error":"number of stars must be between 1 and 5 (inclusive)"}`.
- No `pizza_id` → `400 {"error":"pizza ID 0 not found"}`.
- Unknown `pizza_id` → `400 {"error":"pizza ID 99999999 not found"}`.
- No token → `401 {"error":"authentication failed"}`.
- `GET /api/ratings/<unknown>` → `404 {"error":"not found"}`.
- `DELETE /api/ratings/<unknown>` → **`400`** `{"error":"rating ID 99999999 not found"}`.
- A guest token can **create** ratings (201) but cannot delete them (403, D11).

## Discrepancies

| ID | Contract | Actual | Effect on the test |
|----|----------|--------|--------------------|
| D13 | `DELETE /api/ratings/{id}` unknown id → `404`. | `400`. | AC6 accepts the observed 400 and is annotated as a deviation; tighten to 404 if the server is fixed. |
| D11 | No `403` documented. | Default-user delete → `403`. | Covered in `ratings-crud.md`; never create ratings with a guest token in tests. |

## Out of scope

- Happy-path CRUD (see `ratings-crud.md`).

## Request & response notes

- Error body: `{"error": "<message>"}` for 400/401/404 on ratings.
- Assert status and that `error` is a non-empty string; match message text only
  where noted (AC1).
