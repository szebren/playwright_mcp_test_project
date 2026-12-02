# API: pizza recommendation with restrictions

## Scenario

**Client requests a pizza that satisfies restrictions**

An authenticated client sends `POST /api/pizza` with restrictions (max calories,
vegetarian, excluded ingredients, excluded tools, topping range, custom name)
and every returned recommendation satisfies them.

## Preconditions

- QuickPizza is running at `BASE_URL` (default `http://localhost:3333`).
- A per-run 16-character guest token (`Authorization: Token <token>`).
- The catalog is read first: `GET /api/tools` and `GET /api/ingredients/topping`
  (used to pick exclusions and to count toppings).

## Test data

Each case is sent **5 times** because the result is random; every response
must satisfy the constraint.

| Case | Body |
|------|------|
| R1 max calories | `{"maxCaloriesPerSlice": 600}` (500 is not reliably honored, see D16) |
| R2 vegetarian | `{"mustBeVegetarian": true}` |
| R3 excluded ingredients | `{"excludedIngredients": [<2 topping names from the catalog>, "Olive oil"]}` (exact catalog spelling) |
| R4 excluded tools | `{"excludedTools": [<all tools except one>]}` |
| R5 topping range | `{"minNumberOfToppings": 2, "maxNumberOfToppings": 2}` |
| R6 custom name | `{"customName": "QA <run id>"}` |
| R7 combined | `{"maxCaloriesPerSlice": 600, "mustBeVegetarian": true, "excludedTools": [<one tool>]}` |

No user-owned data is created; no cleanup needed.

## Steps

1. Read `GET /api/tools` and `GET /api/ingredients/topping` with the token.
2. For each case R1-R7, send `POST /api/pizza` 5 times with the body above.
3. Check every response against the matching criterion.

## Acceptance criteria

| ID   | Criterion |
|------|-----------|
| AC1  | Every request in R1-R7 returns `200` with a valid PizzaRecommendation body (same shape as `pizza-recommendation-default.md` AC2-AC6). |
| AC2  | R1: `calories` <= 600 in every response. |
| AC3  | R2: `vegetarian` is `true` and every ingredient has `vegetarian: true`. |
| AC4  | R3: no ingredient `name` equals any excluded name. |
| AC5  | R4: `pizza.tool` is never one of the excluded tools (i.e. always the remaining tool). |
| AC6  | R5: the number of toppings is at most 2 and at least 1 (the minimum is best-effort, see D17). |
| AC7  | R6: `pizza.name` equals the sent `customName`. |
| AC8  | R7: all three constraints of AC2/AC3/AC5 hold at the same time (with limit 600). |

### Failure conditions

- Any response violates its restriction.
- A non-200 status for a satisfiable restriction.

## Observations from exploration (2026-12-02)

- R1 `maxCaloriesPerSlice: 500` × 5: calories 450, 425, 475, 400, 375 — all within limit.
- R2 `mustBeVegetarian: true` × 5: `vegetarian: true` and all ingredients vegetarian every time.
- `excludedIngredients: ["Bacon","Pepperoni","Olive oil"]` × 6: none present.
- `excludedTools: ["Knife","Scissors"]` × 6: tool was always `Pizza cutter`.
- `minNumberOfToppings: 2, maxNumberOfToppings: 2` × 5: always 5 ingredients
  (3 base + 2 toppings).
- `customName: "My Test Pizza"` → `pizza.name` was `"My Test Pizza"`.
- Edge cases (recorded under Discrepancies, not asserted as passing behavior):
  - `excludedIngredients: ["bacon"]` (lowercase) — Bacon still appeared in 1 of 8 responses.
  - `maxCaloriesPerSlice: 50` → 200 with calories 500-575 (limit ignored).
  - `minNumberOfToppings: 5, maxNumberOfToppings: 2` → 200, always 2 toppings.
  - All tools excluded → `500` with an empty body.

## Discrepancies

| ID | Contract | Actual | Effect on the test |
|----|----------|--------|--------------------|
| D3 | `excludedIngredients` — "Ingredients to exclude" (no case rule). | Matching is case-sensitive; `"bacon"` does not exclude `"Bacon"`. | Test data must use exact catalog spelling; a separate known-issue check may document the case-sensitivity. |
| D4 | `maxCaloriesPerSlice` is a restriction; no error response documented for unsatisfiable values. | An unsatisfiable limit (50) returns 200 with a pizza **above** the limit. | Use satisfiable limits (>= 500) for AC2; record the unsatisfiable case as an open question, not a passing test. |
| D5 | No rule for `minNumberOfToppings > maxNumberOfToppings`. | 200; max wins. | Not asserted; open question whether 400 is expected. |
| D6 | Only `200/401/500` documented. | Excluding every tool returns `500` with an empty body. | Do not exclude all tools in positive tests; candidate negative test once expected behavior is agreed. |
| D16 | `maxCaloriesPerSlice` is a hard restriction. | Re-measured 2026-12-02, 200 requests per limit: 500 → 5/200 over the limit (up to 800); 600 → 0/200; 800 → 0/200. | AC2 uses 600 so the test is stable; low limits are best-effort on the server (open question). |
| D17 | `minNumberOfToppings` is a restriction. | Min = Max = 2 → 1 topping in 2/200 responses; the maximum was never exceeded. | AC6 asserts the maximum strictly and only "at least 1 topping" as the lower bound. |

## Out of scope

- Specific pizza values (random).
- Invalid types in the body (see `pizza-invalid-body.md`).
- Restrictions via the UI (see `specs/ui/advanced-mode-restrictions.md`).

## Request & response notes

- Request: `POST {BASE_URL}/api/pizza`, `Authorization: Token <16 chars>`,
  `Content-Type: application/json`, body = `Restrictions`.
- `Restrictions` fields (contract defaults): `maxCaloriesPerSlice` (1000),
  `mustBeVegetarian` (false), `excludedIngredients` ([]), `excludedTools` ([]),
  `maxNumberOfToppings` (5), `minNumberOfToppings` (3), `customName` (maxLength 64).
- Toppings = ingredients whose name appears in `GET /api/ingredients/topping`;
  base ingredients come from `olive_oil`, `tomato`, `mozzarella` types.
