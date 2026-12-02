# API: pizza catalog endpoints

## Scenario

**Client reads the ingredient, dough and tool catalogs**

Authenticated clients can list ingredients by type, doughs and tools;
unauthenticated requests and unknown ingredient types are rejected.

## Preconditions

- QuickPizza is running at `BASE_URL` (default `http://localhost:3333`).
- A per-run 16-character guest token.

## Test data

- Ingredient types: `olive_oil`, `tomato`, `mozzarella`, `topping` (contract enum).
- Invalid type: `bogus`.
- No data created; no cleanup.

## Steps

1. `GET /api/ingredients/{type}` for each valid type, with token.
2. `GET /api/ingredients/bogus` with token.
3. `GET /api/doughs` with token.
4. `GET /api/tools` with token.
5. Repeat `GET /api/ingredients/topping`, `/api/doughs`, `/api/tools` without token.

## Acceptance criteria

| ID   | Criterion |
|------|-----------|
| AC1  | Each valid type returns `200` with a non-empty `ingredients` array; every item has an identifier, non-empty `name`, integer `caloriesPerSlice` and boolean `vegetarian`. |
| AC2  | `topping` contains both vegetarian and non-vegetarian items (needed by vegetarian tests). |
| AC3  | `bogus` returns `400`. |
| AC4  | `/api/doughs` returns `200` with a non-empty `doughs` array of `{identifier, name, caloriesPerSlice}`. |
| AC5  | `/api/tools` returns `200` with a non-empty `tools` array of unique non-empty strings. |
| AC6  | All step-5 requests return `401`. |

### Failure conditions

- Empty catalogs, missing fields, or 2xx without a token.

## Observations from exploration (2026-12-02)

- `olive_oil`: 2 items, `tomato`: 3, `mozzarella`: 3, `topping`: many
  (e.g. Pepperoni `vegetarian:false`, Mushrooms `vegetarian:true`).
- `doughs`: Thin (100), Thick (200), Stuffed (300).
- `tools`: `["Knife","Pizza cutter","Scissors"]`.
- `bogus` → `400`, plain-text body `Unknown ingredient "bogus"`.
- No token → `401 {"error":"authentication failed"}` on all three endpoints.

## Discrepancies

| ID | Contract | Actual | Effect on the test |
|----|----------|--------|--------------------|
| D2 | `id` on Dough/Ingredient. | `ID`. | Runtime validation accepts `ID`. |
| D14 | 400 for invalid type (body unspecified); other errors are JSON. | 400 body is plain text, not JSON. | Assert status only; do not parse the 400 body as JSON. |

Contract examples (e.g. "Wood Fired Oven", "Thin Crust") differ from real data;
they are examples, not a discrepancy — never assert example values.

## Out of scope

- Catalog contents (names/calories may change between versions).

## Request & response notes

- `GET /api/ingredients/{type}` → `200 {ingredients: Ingredient[]}` / `400` / `401` / `500`.
- `GET /api/doughs` → `200 {doughs: Dough[]}` / `401` / `500`.
- `GET /api/tools` → `200 {tools: string[]}` / `401` / `500`.
