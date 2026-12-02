# Recommendation feedback: guest rates a recommendation

## Scenario

**Guest rates a recommendation**

A visitor who is not logged in gets a pizza recommendation and clicks "Love it!"
or "No thanks". The page tells the visitor to log in, and no rating is created.

## Preconditions

- QuickPizza is running and reachable at the base URL
  (default `http://localhost:3333`, overridable through the environment).
- Fresh browser context: no cookies, no local storage, user not logged in.
- The "Advanced" checkbox is left unchecked.

## Test data

None. The recommendation is random; do not assert the pizza name or content.
The only pizza value used is the `id` of the recommended pizza, read from the
`POST /api/pizza` response to compare with the rating request.

## Cleanup

None required. As a guest, the rating request is rejected with HTTP 401, so
no rating is created. The test asserts the 401 to prove this.

## Steps

1. Navigate to `/`.
2. Click `Pizza, Please!` and wait for the heading `Our recommendation:`.
   Record the pizza `id` from the `POST /api/pizza` response.
3. Confirm no feedback message is visible.
4. Click `Love it!` and wait for the `POST /api/ratings` response.
5. Read the message shown below the feedback buttons.
6. Click `No thanks` on the same recommendation and wait for the
   `POST /api/ratings` response. Read the message.
7. Click `Pizza, Please!` again for a new recommendation.

## Acceptance criteria

| ID   | Criterion |
|------|-----------|
| AC1  | After the recommendation appears, `No thanks` and `Love it!` buttons are visible and enabled, and the text `Please log in first.` is not present. |
| AC2  | Clicking `Love it!` sends `POST /api/ratings` with body `{"pizza_id": <recommended id>, "stars": 5}`. |
| AC3  | The `Love it!` request has no `Authorization` header and the response is HTTP 401 with JSON `{"error":"authentication failed"}`. |
| AC4  | After `Love it!`, the text `Please log in first.` is shown below the buttons and the recommendation stays on screen. |
| AC5  | Clicking `No thanks` sends `POST /api/ratings` with `{"pizza_id": <same id>, "stars": 1}` and gets HTTP 401. |
| AC6  | After `No thanks`, the text `Please log in first.` is shown (as one message, not duplicated). |
| AC7  | The user stays on `/` (no redirect to `/login`) after either click. |
| AC8  | Requesting a new recommendation removes the message `Please log in first.`. |
| AC9  | The text `Rated!` is never shown for a guest. |

### Failure conditions

- The `POST /api/ratings` request returns anything other than 401, or `Rated!`
  appears for a guest.
- No message appears after clicking either button.
- The wrong `stars` value is sent (5 for `Love it!`, 1 for `No thanks`).
- The user is redirected to another page.

## Observations from exploration (2026-12-02)

Explored with Playwright MCP (playwright-test-planner agent) as a guest, with
network capture.

- After `Pizza, Please!`, the section contains:

  ```yaml
  - heading "Our recommendation:" [level=2]
  - paragraph: "Name: ..."
  - button "No thanks"
  - button "Love it!"
  ```

- `Love it!` produced, with no visible loading state:
  `POST /api/ratings` request body `{"pizza_id":373,"stars":5}`, no
  `Authorization` header, response `401 {"error":"authentication failed"}`.
  The page then shows `- paragraph: Please log in first.` under the buttons.
- `No thanks` produced `{"pizza_id":373,"stars":1}`, the same 401, and the same
  message (still one occurrence).
- The `POST /api/pizza` and `GET /api/tools` calls carry
  `Authorization: Token <random value>`, which changes per page load. The
  ratings call does not use it. No cookies are set and local/session storage
  holds no user token.
- Note: via the REST API, a guest token *can* create ratings (attributed to the
  shared default user, and not deletable — see `specs/api/ratings-negative.md`).
  The UI does not send the token, so the UI path is safe.
- Requesting a new recommendation clears `Please log in first.`.
- The user stays on `/`; there is no redirect and no link to log in in the
  message. The header shows a `Login` link.
- The buttons stay visible after clicking.
- Console shows Faro errors (unrelated); ignore.

## Out of scope

- Logged-in rating (shows `Rated!`, covered in `logged-in-ratings-view.md`).
- Pizza content or constraints.
- Advanced mode.

## Locator notes for the executable test

- `getByRole('button', { name: 'Pizza, Please!' })`
- `getByRole('heading', { name: 'Our recommendation:' })`
- `getByRole('button', { name: 'Love it!' })`, `getByRole('button', { name: 'No thanks' })`
- Message: `getByText('Please log in first.')`; guest must never see `getByText('Rated!')`.
- Network: `page.waitForResponse(r => r.url().endsWith('/api/ratings') && r.request().method() === 'POST')`
  started before the click; read `request().postDataJSON()`,
  `request().headers()['authorization']` (undefined) and `status()` (401).
- Pizza id: from the `POST /api/pizza` response JSON (`pizza.id`).
