# Pizza recommendation: guest requests a pizza

## Scenario

**Guest requests a pizza and sees a recommendation**

A visitor who is not logged in opens the QuickPizza home page, asks for a
pizza with one click, and the page shows a recommended pizza with its details.

## Preconditions

- QuickPizza is running and reachable at the base URL
  (default `http://localhost:3333`, overridable through the environment).
- Fresh browser context: no cookies, no local storage, user not logged in.
- The "Advanced" checkbox in the header is left unchecked (default state).

## Test data

None. The recommendation is generated randomly by the server, so the test
must not depend on a specific pizza name, dough, ingredients, tool, or calorie
value. Nothing is created that needs cleanup.

## Steps

1. Navigate to the base URL `/`.
2. Confirm the home page is ready: the heading
   "Looking to break out of your pizza routine?" (level 1) is visible.
3. Confirm no recommendation is shown yet: the heading "Our recommendation:"
   is not present.
4. Click the button with role `button` and accessible name `Pizza, Please!`.
5. Wait for the recommendation to appear (wait for the observable UI change,
   not a fixed delay).

## Acceptance criteria

| ID   | Criterion |
|------|-----------|
| AC1  | Before the click, the button `Pizza, Please!` is visible and enabled, and no "Our recommendation:" heading is present. |
| AC2  | After the click, a heading (level 2) with the text `Our recommendation:` becomes visible. |
| AC3  | The recommendation shows a pizza name as text matching `Name: <non-empty text>`. |
| AC4  | The recommendation shows a dough as text matching `Dough: <non-empty text>`. |
| AC5  | The recommendation shows the label `Ingredients:` followed by a list containing **at least one** non-empty list item. |
| AC6  | The recommendation shows a tool as text matching `Tool: <non-empty text>`. |
| AC7  | The recommendation shows `Calories per slice: <number>`, where the number is a positive integer. |
| AC8  | Two feedback buttons are visible below the recommendation: `No thanks` and `Love it!` (role `button`). |
| AC9  | The user stays on the home page (URL path is still `/`); no login is required to get a recommendation. |

### Failure conditions

- No "Our recommendation:" heading appears after the click (within the
  default assertion timeout).
- Any of Name, Dough, Tool, or Calories is missing or has an empty value.
- The ingredients list is missing or empty.
- The user is redirected to `/login` or any other page.

## Observations from exploration (2026-11-18)

Explored with `playwright-cli` in a fresh headless session against the local
instance.

- Trigger element: `button "Pizza, Please!"`, inside the main content area
  under the level-2 heading "QuickPizza has your back!".
- After the click, a new section appeared below the button:

  ```yaml
  - heading "Our recommendation:" [level=2]
  - paragraph: "Name: The Cute Bolognese"
  - paragraph: "Dough: Thin"
  - paragraph: "Ingredients:"
  - list:
    - listitem: Onions
    - listitem: Feta cheese
    - listitem: Olive oil
    - listitem: Roma tomatoes
    - listitem: Mozzarella di bufala
  - paragraph: "Tool: Knife"
  - paragraph: "Calories per slice: 450"
  - button "No thanks"
  - button "Love it!"
  ```

- A second click replaced the content in place with a different pizza
  ("A Black Americana", Stuffed dough, 8 ingredients, 800 calories). This
  confirms the values are random and the ingredient count varies.
- The header also shows a `Login` link and an `Advanced` checkbox; neither is
  needed for this scenario.
- Console shows a Grafana Faro configuration error on every page load
  ("either url or transports must be defined"). It is unrelated to this flow
  and should not fail the test.

## Out of scope

- Feedback buttons behavior ("No thanks" / "Love it!").
- Advanced mode restrictions (max calories, vegetarian, excluded tools, etc.).
- Logged-in user flows.

## Locator notes for the executable test

- Button: `getByRole('button', { name: 'Pizza, Please!' })`
- Recommendation heading: `getByRole('heading', { name: 'Our recommendation:' })`
- Detail lines: `getByText(/^Name: .+/)`, `getByText(/^Dough: .+/)`,
  `getByText(/^Tool: .+/)`, `getByText(/^Calories per slice: \d+$/)`
- Ingredients: the `list` that follows the `Ingredients:` text, asserting
  `listitem` count > 0.
