# User login: valid credentials

## Scenario

**User logs in with valid credentials**

A registered user opens the login page, submits a valid username and
password, and the page shows the logged-in state with the user's pizza ratings.

## Preconditions

- QuickPizza is running and reachable at the base URL
  (default `http://localhost:3333`, overridable through the environment).
- Fresh browser context: no cookies, no local storage, user not logged in.
- A valid user exists. Credentials come from the environment variables
  `QP_USERNAME` and `QP_PASSWORD` (never written in the spec or test code).

## Test data

- Username: value of `QP_USERNAME`.
- Password: value of `QP_PASSWORD`.

The test must not assert exact ratings content. The default user's ratings are
shared, pre-existing data, so only the presence of the section is asserted.
Nothing is created; no cleanup needed.

## Steps

1. Navigate to `/`. Confirm the header shows a link `Login`.
2. Click `Login` (or navigate to `/login`).
3. Confirm the login form is shown: heading `QuickPizza User Login`, two
   inputs, and the button `Sign in`.
4. Fill the Username input with `QP_USERNAME` and the Password input with
   `QP_PASSWORD`.
5. Click `Sign in` and wait for the heading `Your Pizza Ratings:`.
6. Click the link `Back to main page` and check the header.

## Acceptance criteria

| ID   | Criterion |
|------|-----------|
| AC1  | Before login, the header link named `Login` is visible on `/` and the login page shows the heading `QuickPizza User Login`. |
| AC2  | The login page has a Username input, a Password input (type `password`), and a `Sign in` button; the password value is not shown as plain text. |
| AC3  | After clicking `Sign in`, `POST /api/users/token/login?set_cookie=true` answers HTTP 200. |
| AC4  | After login, the heading (level 2) `Your Pizza Ratings:` is visible, together with a list, the button `Clear Ratings`, and the button `Logout`. |
| AC5  | After login, the heading `QuickPizza User Login`, the inputs, and the `Sign in` button are no longer shown. |
| AC6  | The URL after login remains `/login` (there is no redirect to `/`). |
| AC7  | The cookie `qp_user_token` is set in the browser context after login. |
| AC8  | No error text such as `Login failed: Unauthorized` is shown. |
| AC9  | On the home page after login, the header link that was `Login` is now named `Profile` (still pointing to `/login`) and `Login` is not present. |

### Failure conditions

- The login request returns anything other than 200 with valid credentials.
- The page still shows the login form or an error message.
- The `qp_user_token` cookie is missing.
- The header still shows `Login` on the home page.

## Observations from exploration (2026-12-02)

Explored with Playwright MCP (playwright-test-planner agent). The login page
labels show a hint for the default user, so the accessible names of the two
inputs contain the hint text. Credentials are not reproduced here.

- Login page snapshot (labels include the hint text, shown here as `<hint>`):

  ```yaml
  - heading "QuickPizza User Login" [level=1]
  - textbox "Username (hint: <hint>)"
  - textbox "Password (hint: <hint>)"      # input type=password
  - button "Sign in"
  - paragraph: "Tip: You can create a new user via the POST .../api/users endpoint ..."
  - link "Back to main page": /url: /
  ```

  There is also a hidden input (CSRF). Both visible inputs are `required`.
- On `Sign in`, the network calls were `POST /api/csrf-token` (200) and then
  `POST /api/users/token/login?set_cookie=true` (200, JSON with a `token`
  field), followed by `GET /api/ratings` (200).
- Logged-in state, still at URL `/login` (no redirect):

  ```yaml
  - heading "Your Pizza Ratings:" [level=2]
  - list:
    - listitem: "Rating ID: 1 (stars=5, pizza_id=1)"
    - ...
  - button "Clear Ratings"
  - button "Logout"
  - link "Back to main page"
  ```

  For the default user this list holds pre-existing ratings (shared state).
  For a new user it shows a single item `No ratings yet`.
- Cookies after login: `qp_user_token` (not HttpOnly) and `csrf_token`.
  Nothing in localStorage.
- On `/` while logged in, the header link text is `Profile` (still `/login`)
  instead of `Login`; the "Advanced" checkbox is unchanged.
- Console shows Faro errors; ignore.

## Out of scope

- Invalid credentials (see `user-login-invalid.md`).
- Rating and logout (see `logged-in-ratings-view.md`).
- Creating users and password policy.

## Locator notes for the executable test

- Inputs: `getByRole('textbox', { name: /^Username/ })` and
  `getByRole('textbox', { name: /^Password/ })` (the hint text is part of the
  name, so use a prefix regex, never the full string).
- `getByRole('button', { name: 'Sign in' })`.
- `getByRole('heading', { name: 'QuickPizza User Login', level: 1 })`,
  `getByRole('heading', { name: 'Your Pizza Ratings:', level: 2 })`.
- `getByRole('button', { name: 'Clear Ratings' })`, `getByRole('button', { name: 'Logout' })`.
- Header: `getByRole('link', { name: 'Login' })` / `getByRole('link', { name: 'Profile' })`.
- Network: `page.waitForResponse(r => r.url().includes('/api/users/token/login'))`
  started before the click. Cookie: `context.cookies()` contains name `qp_user_token`.
- Read credentials with `process.env.QP_USERNAME` / `process.env.QP_PASSWORD`.
