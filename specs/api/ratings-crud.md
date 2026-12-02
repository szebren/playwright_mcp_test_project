# API: ratings CRUD

## Scenario

**Registered user creates, reads, updates and deletes a rating**

A freshly registered user rates a pizza, reads the rating, updates it with PUT
and PATCH, deletes it, and confirms it is gone.

## Preconditions

- QuickPizza is running at `BASE_URL` (default `http://localhost:3333`).
- A unique user registered and logged in during test setup (see
  `user-register-login-logout.md`); its token is used for all calls.
  **Do not use a guest token**: guest ratings belong to the shared default user
  and cannot be deleted (D11).
- A pizza id obtained from `POST /api/pizza` in setup.

## Test data

- User: `qa_<timestamp>_<random>`, random password (per run).
- Rating: `{"stars": 5, "pizza_id": <pizza id>}`; PUT `stars: 4`; PATCH `stars: 3`.

## Cleanup

- Always (also on failure) call `DELETE /api/ratings` with the user's token to
  remove all ratings of this user; expect `204`.
- The user itself cannot be deleted (no endpoint).

## Steps

1. `GET /api/ratings` — list is empty.
2. `POST /api/ratings` with `{"stars": 5, "pizza_id": P}`.
3. `GET /api/ratings` — list contains the new rating.
4. `GET /api/ratings/{id}`.
5. `PUT /api/ratings/{id}` with `{"stars": 4, "pizza_id": P}`.
6. `PATCH /api/ratings/{id}` with `{"stars": 3}`.
6a. With a guest token (a different user), `GET /api/ratings/{id}` and `GET /api/ratings`.
7. `DELETE /api/ratings/{id}`.
8. `GET /api/ratings/{id}`.
9. Cleanup: `DELETE /api/ratings`, then `GET /api/ratings`.

## Acceptance criteria

| ID   | Criterion |
|------|-----------|
| AC1  | Step 1 returns `200` and `{"ratings": []}`. |
| AC2  | Step 2 returns `201` with `id` (positive integer), `stars` 5 and `pizza_id` P. |
| AC3  | Step 3 returns `200` and exactly one rating equal to the created one. |
| AC4  | Step 4 returns `200` with the same `id`, `stars`, `pizza_id`. |
| AC5  | Step 5 returns `200` with `stars` 4 and unchanged `id`/`pizza_id`. |
| AC6  | Step 6 returns `200` with `stars` 3 and unchanged `pizza_id`. |
| AC7  | Step 7 returns `204` with an empty body. |
| AC8  | Step 8 returns `404`. |
| AC9  | Cleanup returns `204` and the list is empty afterwards. |
| AC10 | Ownership: before deletion, a different user (a guest token) gets `404` for `GET /api/ratings/{id}` and does not see the rating in its own `GET /api/ratings` list. |

### Failure conditions

- Any step returns a different status or a rating with unexpected values.
- The rating still exists after deletion.

## Observations from exploration (2026-12-02)

- New user: `GET /api/ratings` → `{"ratings":[]}`.
- Create → `201 {"id":4,"stars":5,"pizza_id":1}`; GET by id → 200, same body.
- PUT `stars:4` → `200 {"id":4,"stars":4,"pizza_id":1}`.
- PATCH `{"stars":3}` → `200 {"id":4,"stars":3,"pizza_id":1}`.
- DELETE → 204; GET afterwards → `404 {"error":"not found"}`.
- `DELETE /api/ratings` → 204; list empty afterwards.
- Another user's rating id requested with a different token → `404`
  (ratings are scoped to the owner).

## Discrepancies

| ID | Contract | Actual | Effect on the test |
|----|----------|--------|--------------------|
| D12 | `Rating` schema marks `stars` and `pizza_id` as required, and PATCH reuses it. | PATCH with only `stars` succeeds (200). | Follow the PATCH description (partial update); the schema reuse is a contract inaccuracy. |
| D11 | No `403` documented. | With the default (guest) user, `DELETE /api/ratings/{id}` returns `403 {"error":"operation not permitted for default user"}`. | CRUD tests must use a registered user so cleanup works. |

## Out of scope

- Validation errors (see `ratings-negative.md`).
- Ratings via the UI (see `specs/ui/recommendation-feedback.md`).

## Request & response notes

- All endpoints require `Authorization: Token <token>`.
- `POST /api/ratings` → `201 Rating` / `400` / `401`.
- `GET /api/ratings` → `200 {ratings: Rating[]}` / `401`.
- `GET|PUT|PATCH /api/ratings/{id}` → `200 Rating` / `400` / `401` / `404`.
- `DELETE /api/ratings/{id}` → `204` / `401` / `404`; `DELETE /api/ratings` → `204` / `401`.
- `Rating`: `{id (readOnly), stars (1-5), pizza_id}`.
