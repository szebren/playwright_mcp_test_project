# API: user registration, login and logout

## Scenario

**New user registers, logs in, and logs out**

A client registers a unique user with `POST /api/users`, obtains a token from
`POST /api/users/token/login`, uses it on an authenticated endpoint, and calls
`POST /api/users/token/logout`. Duplicate registration and wrong passwords are
rejected.

## Preconditions

- QuickPizza is running at `BASE_URL` (default `http://localhost:3333`).

## Test data

- Username: `qa_<timestamp>_<random>` (unique per run, <= 32 characters).
- Password: random string generated per run (never stored in the spec or repo).
- Over-long username: 33 characters.

## Cleanup

- The API has **no endpoint to delete a user**; registered users remain until
  the instance is restarted (in-memory store). Use unique per-run names so
  leftovers never collide. See open question in the summary.
- Any ratings created with the user's token must be removed with
  `DELETE /api/ratings` (this scenario creates none).

## Steps

1. `POST /api/users` with `{"username": U, "password": P}`.
2. `POST /api/users` again with the same username.
3. `POST /api/users` with `{"username": U2}` (password missing).
4. `POST /api/users` with a 33-character username.
5. `POST /api/users/token/login` with `{"username": U, "password": "<wrong>"}`.
6. `POST /api/users/token/login` with `{"username": U, "password": P}`.
7. `GET /api/ratings` with `Authorization: Token <token>`.
8. `POST /api/users/token/logout` with the token.
9. `POST /api/users/token/logout` without a token.

## Acceptance criteria

| ID   | Criterion |
|------|-----------|
| AC1  | Step 1 returns `201` with `id` (positive integer) and `username` equal to U; the password is not returned. |
| AC2  | Step 2 returns `400` with `error` = `username already taken`. |
| AC3  | Step 3 returns `400` with a non-empty `error`. |
| AC4  | Step 4 returns `400` with a non-empty `error` (maxLength 32). |
| AC5  | Step 5 returns `401` and no `token`. |
| AC6  | Step 6 returns `200` with `token` as a 16-character string. |
| AC7  | Step 7 returns `200` with `{"ratings": []}` (a new user has no ratings). |
| AC8  | Step 8 returns `200`. |
| AC9  | Step 9 returns `401`. |

### Failure conditions

- Registration of a unique user fails, or a duplicate is accepted.
- Login succeeds with a wrong password, or the token is not 16 characters.

## Observations from exploration (2026-12-02)

- Register → `201 {"id":104,"username":"qp_probe_..."}`.
- Duplicate → `400 {"error":"username already taken"}`.
- Missing password → `400 {"error":"password is empty"}`.
- 33-char username → `400 {"error":"username field is too long"}`.
- Wrong password → `401 {"error":"authentication failed"}`.
- Login → `200 {"token":"<16 chars>"}`.
- Logout → `200` (empty body); without token → `401`.
- **After logout the same token still works** (`GET /api/ratings` → 200).

## Discrepancies

| ID | Contract | Actual | Effect on the test |
|----|----------|--------|--------------------|
| D9 | Logout "Invalidate the user token cookie". | The header token stays valid after logout. | Do not assert that the token is rejected after logout; only the cookie is described as invalidated. Listed as an open question. |
| D10 | No delete-user operation. | — | Users cannot be cleaned up; tests rely on unique names. |

## Out of scope

- `set_cookie=true` cookie login (used by the UI; see `specs/ui/user-login.md`).
- CSRF token (`/api/csrf-token`) and admin login.

## Request & response notes

- `POST /api/users`: body `{username (<=32), password}` → `201 {id, username}` / `400`.
- `POST /api/users/token/login[?set_cookie=true]`: body `{username, password, csrf?}` → `200 {token}` / `401`.
- `POST /api/users/token/logout`: `Authorization: Token <token>` → `200` / `401`.
- Error bodies: `{"error": "<message>"}`.
