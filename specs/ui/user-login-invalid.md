# User login: invalid credentials

## Scenario

**User cannot log in with invalid credentials**

A visitor submits a username and password that do not exist, sees a failure
message on the login page, stays on the login page, and is not logged in.

## Preconditions

- QuickPizza is running and reachable at the base URL
  (default `http://localhost:3333`, overridable through the environment).
- Fresh browser context: no cookies, no local storage, user not logged in.

## Test data

A username/password pair that does not exist (generated per run, for example
with a random suffix). The real credentials from `QP_USERNAME` /
`QP_PASSWORD` are not used in this scenario. Nothing is created, so no
cleanup is needed.

## Steps

1. Navigate to `/login`.
2. Fill the Username input and the Password input with the generated pair.
3. Click `Sign in`.
4. Wait for the failure message and read it.
5. Click the link `Back to main page` and check the header.
6. Separate check: on `/login`, click `Sign in` with both inputs empty.

## Acceptance criteria

| ID   | Criterion |
|------|-----------|
| AC1  | Before submit, the login page shows the heading `QuickPizza User Login`, no failure message, and the `Sign in` button. |
| AC2  | After submit, `POST /api/users/token/login?set_cookie=true` answers HTTP 401 with JSON `{"error":"authentication failed"}`. |
| AC3  | The text `Login failed: Unauthorized` becomes visible on the page. |
| AC4  | The URL stays `/login` (no redirect). |
| AC5  | The login form stays visible, still showing the `Sign in` button and the entered username; `Your Pizza Ratings:` and the `Logout` button are not shown. |
| AC6  | No `qp_user_token` cookie is set. |
| AC7  | On the home page afterwards, the header link `Login` is present and `Profile` is not. |
| AC8  | Submitting with both inputs empty sends no `POST /api/users/token/login` request, and the first input shows the browser's required-field validation message (`Please fill in this field.` in Chromium). |

### Failure conditions

- The user ends up logged in (ratings view, `Logout` button, or the
  `qp_user_token` cookie present).
- No failure message appears.
- The URL changes to a page other than `/login`.
- The login request returns a status other than 401.

## Observations from exploration (2026-12-02)

Explored with Playwright MCP (playwright-test-planner agent), using a made-up
pair that does not exist.

- After `Sign in`, the network shows only
  `POST /api/users/token/login?set_cookie=true` returning
  `401 {"error":"authentication failed"}`. (A CSRF cookie `csrf_token` is
  present, but there is no `qp_user_token`.)
- The failure text is plain text with no alert role:

  ```yaml
  - button "Sign in"
  - paragraph: ...Tip...
  - text: "Login failed: Unauthorized"
  ```

  It appears below the tip paragraph and above the footer link.
- The URL stays `http://localhost:3333/login`. The inputs keep the values typed.
- On `/`, the header still shows `Login` (not logged in).
- Empty submit: both inputs are `required`, the browser blocks the submit,
  `validationMessage` is `Please fill in this field.`, and no API request is sent.
- Console shows Faro errors; ignore.

## Out of scope

- Valid login (see `user-login.md`).
- Rate limiting, lockout, password policy, or other server-side checks.
- Text of browser-native validation messages in non-Chromium browsers.

## Locator notes for the executable test

- Inputs: `getByRole('textbox', { name: /^Username/ })`,
  `getByRole('textbox', { name: /^Password/ })` (names include the hint text).
- `getByRole('button', { name: 'Sign in' })`.
- Error: `getByText('Login failed: Unauthorized')` (no `alert` role is available).
- Not logged in: `getByRole('heading', { name: 'Your Pizza Ratings:' })` and
  `getByRole('button', { name: 'Logout' })` have count 0; `expect(page).toHaveURL(/\/login$/)`.
- Network: `page.waitForResponse(r => r.url().includes('/api/users/token/login'))`
  started before the click; assert `status() === 401`.
- Cookies: `context.cookies()` has no entry named `qp_user_token`.
- Empty-field validation: `getByRole('textbox', { name: /^Username/ })`
  `.evaluate(el => (el as HTMLInputElement).validationMessage)` is non-empty.
