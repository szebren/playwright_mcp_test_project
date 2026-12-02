# API: pizza recommendation with an invalid body

## Scenario

**Client sends an invalid restrictions body**

`POST /api/pizza` rejects request bodies that are not valid JSON or contain
wrongly typed restriction fields with `400` and an error message.

## Preconditions

- QuickPizza is running at `BASE_URL` (default `http://localhost:3333`).
- A per-run 16-character guest token.

## Test data

| Case | Body |
|------|------|
| I1 | `not json` (raw text, `Content-Type: application/json`) |
| I2 | `{"maxCaloriesPerSlice": "abc"}` |
| I3 | `{"mustBeVegetarian": "yes"}` |
| I4 | (no body at all) |

No data created; no cleanup.

## Steps

1. For each case, send `POST /api/pizza` with the token and the body.
2. Record status and body.

## Acceptance criteria

| ID   | Criterion |
|------|-----------|
| AC1  | I1 returns `400` with a JSON body containing a non-empty `error` string. |
| AC2  | I2 returns `400`; `error` mentions `maxCaloriesPerSlice`. |
| AC3  | I3 returns `400`; `error` mentions `mustBeVegetarian`. |
| AC4  | No 400 response contains a `pizza` field. |
| AC5  | I4 (no body) — **known deviation**: currently `400 {"error":"EOF"}`, while the contract marks the body optional. The test documents the current status and is annotated as a contract discrepancy (D1). |

### Failure conditions

- Any invalid body returns 200 or 5xx.
- The error body is missing or not JSON.

## Observations from exploration (2026-12-02)

- `not json` → `400 {"error":"invalid character 'o' in literal null (expecting 'u')"}`.
- `{"maxCaloriesPerSlice":"abc"}` → `400 {"error":"json: cannot unmarshal string into Go struct field Restrictions.maxCaloriesPerSlice of type int"}`.
- `{"mustBeVegetarian":"yes"}` → `400` with the same pattern for `mustBeVegetarian`.
- No body → `400 {"error":"EOF"}`.
- Semantically odd but well-typed values (`minNumberOfToppings: -1`,
  `min > max`, `0/0`) return 200; they are not treated as invalid.

## Discrepancies

| ID | Contract | Actual | Effect on the test |
|----|----------|--------|--------------------|
| D1 | `requestBody.required: false`; no `400` documented for `POST /api/pizza`. | No body → 400; invalid JSON / types → 400. | 400 is undocumented: assert it as observed behavior and mark AC5 as a known contract deviation (e.g. `test.info().annotations`). |

## Out of scope

- Range validation of numeric fields (server does not validate; see
  `pizza-recommendation-restrictions.md` D4/D5).
- Auth errors.

## Request & response notes

- Error body shape: `{"error": "<Go JSON decoder message>"}`. Assert only that
  `error` is a non-empty string and, for I2/I3, contains the field name; do not
  assert the full message.
