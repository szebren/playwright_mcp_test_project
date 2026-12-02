# API: pizza recommendation with default restrictions

## Scenario

**Client requests a pizza recommendation without restrictions**

An authenticated client sends `POST /api/pizza` with an empty JSON object and
receives a randomly generated pizza that matches the documented response schema.

## Preconditions

- QuickPizza is running at the base URL (`BASE_URL`, default
  `http://localhost:3333`).
- The client sends an `Authorization: Token <16 chars>` header. Any
  16-character token is accepted and is treated as the shared default (guest)
  user; generate one per run (env var `QP_GUEST_TOKEN` may override it).

## Test data

- Request body: `{}` (all restrictions use their defaults).
- No data is created that a test can or must clean up (generated pizzas are
  stored server-side and are not user-owned).

## Steps

1. Send `POST /api/pizza` with headers `Authorization: Token <token>` and
   `Content-Type: application/json`, body `{}`.
2. Parse the JSON response body.
3. Fetch `GET /api/ingredients/topping` with the same token to classify which
   returned ingredients are toppings (needed for AC7).

## Acceptance criteria

| ID   | Criterion |
|------|-----------|
| AC1  | Response status is `200` and `Content-Type` is `application/json`. |
| AC2  | Body has `pizza` (object), `calories` (integer > 0) and `vegetarian` (boolean). |
| AC3  | `pizza.id` is a positive integer; `pizza.name` is a non-empty string of at most 64 characters. |
| AC4  | `pizza.dough` has an integer identifier, a non-empty `name` and an integer `caloriesPerSlice` > 0 (see Discrepancies D2 for the identifier key). |
| AC5  | `pizza.ingredients` is a non-empty array; every item has an identifier, a non-empty `name`, an integer `caloriesPerSlice` >= 0 and a boolean `vegetarian`. |
| AC6  | `pizza.tool` is a non-empty string and is one of the values returned by `GET /api/tools`. |
| AC7  | The number of toppings (ingredients that appear in `GET /api/ingredients/topping`) is at most the default maximum 5 and at least 1; exactly 3 ingredients are base items. The default minimum 3 is best-effort (D17). |
| AC8  | `calories` is <= the default `maxCaloriesPerSlice` of 1000. |
| AC9  | `vegetarian` is `true` if and only if every ingredient has `vegetarian: true`. |
| AC10 | Two consecutive requests return different `pizza.id` values (a new recommendation per request). |

### Failure conditions

- Any status other than 200, or a non-JSON body.
- A missing or wrongly typed field from AC2-AC6.
- Topping count outside 3-5, or `vegetarian` inconsistent with the ingredients.

## Observations from exploration (2026-12-02)

Checked with `curl` against the local Docker instance
(`ghcr.io/grafana/quickpizza-local:latest`).

- `POST /api/pizza` with body `{}` returned 200 in ~60 ms, e.g.
  ```json
  {"pizza":{"id":4,"name":"A Hungry Marinara",
    "dough":{"ID":1,"name":"Thin","caloriesPerSlice":100},
    "ingredients":[{"ID":2,"name":"Olive oil","caloriesPerSlice":100,"vegetarian":true}, "..."],
    "tool":"Pizza cutter"},
   "calories":675,"vegetarian":false}
  ```
- Ingredients always contain one olive oil, one tomato and one mozzarella base
  plus a number of toppings; only toppings count toward the topping limits.
- `GET /api/tools` returned `["Knife","Pizza cutter","Scissors"]`.
- `calories` is not the plain sum of the listed `caloriesPerSlice` values (675
  vs. 775 in one sample), so the test must not recompute it.

## Discrepancies

| ID | Contract | Actual | Effect on the test |
|----|----------|--------|--------------------|
| D1 | `requestBody` is `required: false`. | `POST /api/pizza` with **no body** returns `400 {"error":"EOF"}`. | Always send `{}`; the no-body case is covered as a known deviation in `pizza-invalid-body.md`. |
| D17 | Default `minNumberOfToppings` is 3. | Re-measured 2026-12-02, body `{}` × 200: 2 toppings 8×, 3 toppings 85×, 4 toppings 60×, 5 toppings 47×. The maximum 5 was never exceeded. | AC7 asserts the maximum strictly and only "at least 1 topping" as the lower bound. |
| D2 | `Dough.id` and `Ingredient.id` (lowercase). | Server returns `ID` (uppercase) for doughs and ingredients; `pizza.id` is lowercase. | Runtime validation must accept `ID` for dough/ingredient items (or flag it); do not validate against the contract schema verbatim. |

## Out of scope

- Restrictions (see `pizza-recommendation-restrictions.md`).
- Auth failures (see `pizza-auth-negative.md`).
- Exact pizza names, ingredients or calorie values (random).

## Request & response notes

- Request: `POST {BASE_URL}/api/pizza`, headers `Authorization: Token <16 chars>`,
  `Content-Type: application/json`, body `{}`.
- Documented responses: `200` (PizzaRecommendation), `401`, `500`.
- Response type (as observed): `{ pizza: { id, name, dough: { ID, name, caloriesPerSlice }, ingredients: [{ ID, name, caloriesPerSlice, vegetarian }], tool }, calories, vegetarian }`.
- Validate the JSON at runtime (e.g. a schema/guard function); TypeScript types alone do not validate it.
