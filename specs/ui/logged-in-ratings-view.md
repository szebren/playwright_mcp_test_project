# Logged-in ratings: user rates a pizza, views ratings, and logs out

## Scenario

**Logged-in user views their ratings and logs out**

A logged-in user rates a recommendation with "Love it!", sees the rating on the
Profile (`/login`) page, then logs out and is returned to the home page as a
guest.

## Preconditions

- QuickPizza is running and reachable at the base URL
  (default `http://localhost:3333`, overridable through the environment).
- Fresh browser context: no cookies, no local storage.
- A user that is not the built-in default user, with an empty ratings list.
  The default user cannot delete individual ratings (HTTP 403), so the test
  creates its own user (see Test data).

## Test data

- A per-run user created through the REST endpoint `POST /api/users` with a
  generated username (unique suffix, <= 32 characters) and a generated
  password. Values exist only at runtime; they are never stored in the spec or
  the repository.
- The rated pizza is random; only the `pizza.id` read from the
  `POST /api/pizza` response is used.

## Cleanup

Ratings created by the test must be deleted, also when the test fails:

- Call `DELETE /api/ratings/{id}` for the created rating as the same user
  (HTTP 204 expected), or `DELETE /api/ratings` for the per-run user
  (only its own ratings exist). Then `GET /api/ratings` must return an empty list.
- Do NOT use `Clear Ratings` or `DELETE /api/ratings` as the default user: it
  would wipe shared pre-existing ratings (and per-rating delete returns 403).
- There is no API to delete the user itself; the per-run user stays on the
  instance. Its name is unique per run, so leftovers never collide.

## Steps

1. Create the per-run user via `POST /api/users` and expect HTTP 201.
2. Navigate to `/login`, fill the credentials, click `Sign in`, and wait for
   the heading `Your Pizza Ratings:`.
3. Confirm the list shows the single item `No ratings yet`.
4. Click `Back to main page`. Confirm the header link is now `Profile`.
5. Click `Pizza, Please!`, wait for the heading `Our recommendation:`, and
   record the pizza `id` from the `POST /api/pizza` response.
6. Click `Love it!` and wait for the `POST /api/ratings` response.
7. Click the header link `Profile` to open `/login`.
8. Read the ratings list.
9. Click `Logout` and wait for the navigation to `/`.
10. Check the header and the cookies.
11. Run the cleanup with the user's token (log in via
    `POST /api/users/token/login` from the test's API context).

## Acceptance criteria

| ID   | Criterion |
|------|-----------|
| AC1  | After login with a new user, `Your Pizza Ratings:` is shown with the single item `No ratings yet`. |
| AC2  | While logged in, the home header shows the link `Profile` and not `Login`. |
| AC3  | Clicking `Love it!` sends `POST /api/ratings` with body `{"pizza_id": <recommended id>, "stars": 5}` and gets HTTP 201 with JSON containing `id`, `stars: 5`, and the same `pizza_id`. |
| AC4  | After `Love it!`, the text `Rated!` is shown below the buttons (instead of `Please log in first.`) and the buttons stay visible. |
| AC5  | On `/login`, the ratings list contains an item matching `Rating ID: <id> (stars=5, pizza_id=<recommended id>)` using the `id` returned by the rating request. |
| AC6  | The list no longer shows `No ratings yet`, and contains exactly 1 item. |
| AC7  | Clicking `Logout` navigates to `/` (URL path `/`) and the header shows `Login` (not `Profile`). |
| AC8  | After logout, the `qp_user_token` cookie is no longer present. |
| AC9  | After cleanup, `GET /api/ratings` for the user returns an empty `ratings` list. |

### Failure conditions

- The rating request fails (status other than 201) or `Rated!` is not shown.
- The new rating is missing from the list, or `No ratings yet` is still shown.
- After `Logout`, the header still shows `Profile`, or the user stays on the
  ratings view.
- The cleanup fails (non-204) and ratings remain.

## Observations from exploration (2026-12-02)

Explored with Playwright MCP (playwright-test-planner agent), first with the
default user, then with a new per-run user created by `POST /api/users`
(201, JSON `{id, username}`).

- Ratings are shown on the same `/login` page after login (no separate URL):

  ```yaml
  - heading "Your Pizza Ratings:" [level=2]
  - list:
    - listitem: "Rating ID: 7 (stars=5, pizza_id=376)"
    - listitem: "Rating ID: 8 (stars=1, pizza_id=377)"
  - button "Clear Ratings"
  - button "Logout"
  - link "Back to main page": /url: /
  ```

  For a user with no ratings: `- listitem: No ratings yet`.
- The default user already has pre-existing ratings (ids 1, 2, 3, 5, 6), so it
  must not be used to assert exact list content.
- Header while logged in: the link that was `Login` is named `Profile`
  (`/url: /login`).
- Logged-in `Love it!`: `POST /api/ratings` body `{"pizza_id":375,"stars":5}`
  returned `201 {"id":6,"stars":5,"pizza_id":375}`, and the page showed
  `- paragraph: Rated!` under the buttons. `No thanks` (stars 1) also showed
  `Rated!`. The browser request had no `Authorization` header; the session is
  the cookie `qp_user_token`.
- Pizza ids keep increasing across requests, so the id used is the one from
  the `POST /api/pizza` response of the current recommendation.
- Deleting:
  - As the default user, `DELETE /api/ratings/6` returned
    `403 {"error":"operation not permitted for default user"}`. The rating stayed.
  - As a new user, `DELETE /api/ratings/7` returned `204` and
    `GET /api/ratings` no longer listed it.
  - The UI button `Clear Ratings` sent `DELETE /api/ratings` (204) and the
    list showed `No ratings yet`. There is no per-rating delete in the UI.
- Logout: clicking `Logout` navigated to `http://localhost:3333/`; the header
  showed `Login` again; the `qp_user_token` cookie was gone. Requests seen
  after the click were `GET /api/config`, `/api/quotes`, `/api/tools` (page
  load of `/`); no explicit logout API call was observed — logout is
  client-side (cookie removal). The server-side token stays valid (see
  `specs/api/user-register-login-logout.md`, D9).
- Not verified: whether a subsequent visit to `/login` shows the login form
  again, so no AC depends on it.
- Console shows Faro errors; ignore.

## Out of scope

- Login failures (`user-login-invalid.md`).
- Guest rating (`recommendation-feedback.md`).
- Rating with `No thanks`, multiple ratings, pagination, and sorting.
- Deleting the created user (no endpoint).

## Locator notes for the executable test

- Login inputs: `getByRole('textbox', { name: /^Username/ })`,
  `getByRole('textbox', { name: /^Password/ })`;
  `getByRole('button', { name: 'Sign in' })`.
- `getByRole('heading', { name: 'Your Pizza Ratings:', level: 2 })`.
- Ratings: `getByRole('listitem')`, e.g.
  `getByRole('listitem').filter({ hasText: \`Rating ID: ${id} (stars=5, pizza_id=${pizzaId})\` })`;
  empty state `getByRole('listitem').filter({ hasText: 'No ratings yet' })`.
- Header: `getByRole('link', { name: 'Profile' })` / `getByRole('link', { name: 'Login' })`.
- Feedback: `getByRole('button', { name: 'Love it!' })`, `getByText('Rated!')`.
- Logout: `getByRole('button', { name: 'Logout' })`; `expect(page).toHaveURL(/\/$/)`.
- Rating request: `page.waitForResponse(r => r.url().endsWith('/api/ratings') && r.request().method() === 'POST')`
  started before the click.
- Cleanup via API: log in with `POST /api/users/token/login` using the per-run
  credentials, then `DELETE /api/ratings` with `Authorization: Token <token>`
  (expect 204) and `GET /api/ratings` (expect an empty list). Do this in a
  fixture teardown so it runs even when the test fails.
