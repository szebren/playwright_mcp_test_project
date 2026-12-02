# API: get a pizza by id

## Scenario

**Client fetches a previously recommended pizza by its id**

After `POST /api/pizza` returns a pizza, `GET /api/pizza/{id}` returns the same
pizza; unknown ids return `404`.

## Preconditions

- QuickPizza is running at `BASE_URL` (default `http://localhost:3333`).
- A per-run 16-character guest token.

## Test data

- A pizza created in step 1 of this test (its `id` and `name`).
- Unknown id: `999999999`.
- Non-numeric id: `abc`.

Pizzas are not user-owned and cannot be deleted through the API; no cleanup.

## Steps

1. `POST /api/pizza` with body `{}`; store `pizza.id`, `pizza.name`, `pizza.tool`.
2. `GET /api/pizza/{id}` with the token.
3. `GET /api/pizza/999999999` with the token.
4. `GET /api/pizza/abc` with the token.
5. `GET /api/pizza/{id}` without a token.

## Acceptance criteria

| ID   | Criterion |
|------|-----------|
| AC1  | Step 2 returns `200` with a `Pizza` object (not wrapped in `pizza`). |
| AC2  | The returned `id`, `name` and `tool` equal the values from step 1, and the ingredient names match. |
| AC3  | Step 3 returns `404`. |
| AC4  | Step 4 returns `404`. |
| AC5  | Step 5 returns `401` (see D8). |

### Failure conditions

- Step 2 returns a different pizza or a non-200 status.
- Unknown ids return 200 or 5xx.

## Observations from exploration (2026-12-02)

- `GET /api/pizza/1` → 200, body is a bare `Pizza` object (`id`, `name`,
  `dough`, `ingredients`, `tool`).
- The ingredient **order** of `GET /api/pizza/{id}` can differ from the
  `POST /api/pizza` response (same names, different order; seen in the first
  executable run 2026-12-02). AC2 compares ingredient names as a set.
- `GET /api/pizza/999999` → 404 with an **empty** body.
- `GET /api/pizza/abc` → 404 `404 page not found` (plain text, router-level).
- No token → `401 {"error":"authentication failed"}`.

## Discrepancies

| ID | Contract | Actual | Effect on the test |
|----|----------|--------|--------------------|
| D8 | Endpoint requires `authToken`, but only `200/404/500` are documented. | Missing token → `401`. | AC5 asserts 401 as observed; report the missing `401` in the contract. |
| D2 | `Dough.id` / `Ingredient.id`. | `ID` (uppercase). | Same handling as in `pizza-recommendation-default.md`. |

## Out of scope

- Content of pizzas created by other clients.

## Request & response notes

- Request: `GET {BASE_URL}/api/pizza/{id}`, `Authorization: Token <16 chars>`.
- Documented responses: `200` (Pizza), `404`, `500`.
- 404 bodies are empty or plain text — do not parse them as JSON.
