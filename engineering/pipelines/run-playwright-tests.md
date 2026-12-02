# Pipeline: Run Playwright Tests

## Purpose

Run the Playwright test suite (UI and API) automatically in GitHub Actions so
every change is verified against a fresh local QuickPizza instance, and give
testers access to the HTML report and raw test results.

Out of scope: k6 performance tests (separate pipeline), deployments,
cross-browser runs (Chromium only for now).

## Implementation

- Platform: GitHub Actions
- Workflow file: `.github/workflows/playwright.yml`
- Workflow name: `Run Playwright Tests`
- Runner: `ubuntu-latest`

## Triggers

| ID | Trigger | GitHub event |
|----|---------|--------------|
| T1 | A pull request is opened (and new commits pushed to it, or it is reopened) | `pull_request` |
| T2 | Changes are merged into `main` | `push` to `main` |
| T3 | Someone starts the pipeline manually from the repository's Actions page | `workflow_dispatch` |

Note: a plain `pull_request` trigger also runs on `synchronize` and
`reopened`. This is intentional, so fixes pushed to an open PR are tested.

## Preconditions (repository changes required before the pipeline works)

| ID | Precondition | Current state |
|----|--------------|---------------|
| P1 | `package.json` has `"test": "playwright test"` | Missing: `scripts` is empty |
| P2 | `playwright.config.ts` uses `reporter: [['list'], ['html', { open: 'never' }]]` | Only `'html'` |
| P3 | The test suite location matches the config | Tests live in `specs/` (`testDir: './specs'`); the requirement text says "tests directory", interpreted as "the whole test suite" |
| P4 | QuickPizza is reachable at `BASE_URL` during the run | Provided by the pipeline as a service container |

## Environment

- QuickPizza: Docker image `ghcr.io/grafana/quickpizza-local:latest`, run as a
  job service container, port `3333:3333`.
- `BASE_URL=http://localhost:3333`
- `CI=true` (enables `forbidOnly`, 2 retries and 1 worker from the config)
- Node.js: current LTS
- Browser: Chromium

## Steps

1. Check out the repository.
2. Set up Node.js LTS with the npm cache enabled.
3. Install dependencies with `npm ci`.
4. Read the installed `@playwright/test` version.
5. Restore the Playwright browser cache (`~/.cache/ms-playwright`), keyed by
   OS and Playwright version.
6. On a cache miss, run `npx playwright install --with-deps chromium`.
   On a cache hit, run `npx playwright install-deps chromium` (system
   packages are not cached).
7. Wait until QuickPizza responds at `BASE_URL` (poll up to about 60 s; fail
   with a clear message otherwise).
8. Run `npm test`.
9. Upload `playwright-report/` as artifact `playwright-report` (30 days).
10. Upload `test-results/` (traces, screenshots, videos) as artifact
    `test-results` (30 days, no error if empty).

Steps 9 and 10 run whenever the job was not cancelled, including after test
failures.

## Acceptance criteria

| ID | Criterion |
|----|-----------|
| AC1 | The workflow is named `Run Playwright Tests` and appears under that name on the Actions page. |
| AC2 | Opening a pull request starts a run (T1). |
| AC3 | Merging into `main` starts a run (T2). |
| AC4 | A "Run workflow" button is available on the Actions page and starts a run (T3). |
| AC5 | Tests are executed with `npm test`, which runs the full Playwright suite defined by `playwright.config.ts`. |
| AC6 | npm packages are cached: a second run with an unchanged `package-lock.json` restores the npm cache (visible in the setup-node log). |
| AC7 | Playwright browsers are cached: a second run with the same Playwright version reports a cache hit and skips the browser download. |
| AC8 | The job log shows the `list` reporter output (one line per test). |
| AC9 | An HTML report is generated in `playwright-report/`. |
| AC10 | Artifact `playwright-report` is downloadable from the run page and opens with `npx playwright show-report <folder>`. |
| AC11 | Artifact `test-results` contains traces/screenshots for failed or retried tests when they exist. |
| AC12 | Artifacts are uploaded even when tests fail. |
| AC13 | A failing test makes the job (and the PR check) fail. |

### Failure conditions

- QuickPizza is not reachable within the wait period: the job fails before
  running tests, with the message "QuickPizza did not start".
- `npm test` is missing or exits non-zero: the job fails.
- The report folder is missing after a test run: the upload step warns.

## Security and cost

- `permissions: contents: read` (least privilege).
- No secrets are required for now. If later tests need credentials, use
  repository secrets mapped to environment variables.
- `concurrency` cancels older in-progress runs for the same branch/PR.
- Job timeout: 30 minutes.

## Verification

1. Implement the preconditions P1 and P2.
2. Locally: `npm test` passes against a running QuickPizza and prints list
   output plus an HTML report.
3. Push a branch, open a PR, and check AC1, AC2, AC5, AC8 to AC10 and AC12.
4. Re-run the workflow manually from the Actions page (AC4) and check the cache
   hits (AC6, AC7).
5. Break one assertion on purpose and confirm AC11 and AC13, then revert it.
6. After merging, confirm a run on `main` (AC3).
