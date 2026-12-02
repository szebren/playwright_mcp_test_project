# QuickPizza Test Automation

## Project goal

Build a test automation system for Grafana QuickPizza using spec-driven
development. Learn Playwright CLI and Playwright MCP through hands-on browser
exploration, then use those findings to write repeatable tests.

- Use Playwright Test and TypeScript for UI and REST API tests.
- Use Grafana k6 for performance tests against a local QuickPizza instance.
- Keep the project focused on test automation for QuickPizza.

The local QuickPizza instance is expected at http://localhost:3333.
Configure the base URL so it can be overridden through the environment.

## How we work

- Use English for explanations, code, comments, and documentation.
- Work on the lesson I request. Before editing files, briefly explain the
  expected behavior and the files you plan to change.
- When a lesson asks me to use a tool, show me the commands and let me run
  them before continuing with your part.
- At the end of each lesson, summarize the changes, list the commands you
  actually ran, and give me the exact command to verify the result.
- Report failures with the relevant error and what you observed.

## Spec-driven workflow

1. For each new behavior, write or update a Markdown specification before
   generating the executable test. Keep it in the matching folder under
   `specs/`.
2. Describe the scenario, preconditions, test data, action, and expected
   outcome. Include cleanup for scenarios that create data.
3. Verify assumptions against the running UI or the QuickPizza OpenAPI
   contract. If the implementation and contract disagree, surface the
   discrepancy and explain how it affects the test.
4. Generate the executable test from the specification. Use matching
   scenario names so the relationship is easy to follow. Each acceptance
   criterion should have a corresponding assertion, check, or threshold.
5. Run the focused test and report the outcome. If an assertion fails,
   investigate the cause before changing the specification or test.

## Project layout

- `specs/ui/` contains UI specifications (Markdown).
- `specs/api/` contains REST API specifications (Markdown).
- `tests/ui/` and `tests/api/` contain the matching Playwright `.spec.ts` files
  (same base name as the Markdown spec); `tests/seed.spec.ts` is the agents' seed.
- `specs/performance/` contains performance specifications (Markdown).
- `tests/performance/` contains the matching k6 scripts (`<name>.spec.ts`, run
  with `k6 run`, not Playwright) and `lib/` with shared config; JSON summaries go
  to `tests/performance/results/` (git-ignored).
- `pages/` contains UI page objects.
- `fixtures/` contains typed Playwright fixtures for page objects, API
  clients, and test data when needed.
- `api/` contains typed API clients and request and response types.

Configure Playwright to discover executable specs under `tests/ui/` and
`tests/api/`. Run the performance scripts with k6.

## UI testing

- Use Playwright CLI to practice opening pages, reading snapshots, and
  interacting with elements by reference.
- Use Playwright MCP in Claude Code to inspect the same flow when the lesson
  calls for it. Compare the role, accessible name, and observed behavior.
- Turn exploration findings into stable Playwright locators, preferably
  based on roles and accessible names. Build page objects around those
  locators and actions. Inject page objects through test-scoped fixtures.
- Keep behavior assertions in the executable spec. Wait for observable
  UI changes and avoid fixed delays.
- QuickPizza generates random recommendations. Assert that a recommendation
  appears and that it satisfies any specified constraints.

## REST API testing

- Use the upstream QuickPizza OpenAPI specification as the API contract.
- Build typed clients on top of Playwright's `APIRequestContext` and expose
  them through test-scoped fixtures.
- Check the documented HTTP status, response fields, and business rules.
  Validate the actual response at runtime. TypeScript types alone do not
  validate JSON returned by the server.
- Use independent test data and clean up records created by a test.
- Keep credentials and tokens in local environment variables or CI secrets.

## Performance testing

- Start with a one-iteration k6 smoke test for `POST /api/pizza`.
- Then define a short baseline scenario with a steady request rate against
  the local instance. Record its workload, duration, and environment so
  another run can reproduce it.
- Measure p95 response time, HTTP failure rate, and dropped iterations for
  arrival-rate scenarios. Use the baseline to set and explain thresholds.
- Keep the workload and success criteria in the Markdown specification
  that matches the k6 script in `tests/performance/`.

## References

- QuickPizza: https://github.com/grafana/quickpizza
- OpenAPI: https://github.com/grafana/quickpizza/blob/main/quickpizza-openapi.yaml
- k6 examples: https://github.com/grafana/quickpizza/tree/main/k6