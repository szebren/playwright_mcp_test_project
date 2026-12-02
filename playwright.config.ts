import { defineConfig, devices } from '@playwright/test';

/* Load a local, git-ignored .env file when present (see .env.example). Built into Node, no dotenv needed. */
try {
  process.loadEnvFile();
} catch {
  // No .env file: rely on variables from the shell.
}

/**
 * QuickPizza base URL. Override with the BASE_URL environment variable, e.g.
 *   PowerShell: $env:BASE_URL="http://localhost:4444"; npx playwright test
 */
const baseURL = process.env.BASE_URL ?? 'http://localhost:3333';

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  /* Executable tests live in tests/ (ui, api); their Markdown specs stay in specs/. */
  testDir: './tests',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: 'html',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL,

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
  },

  /* Chromium only while learning. Add firefox/webkit projects back later if needed. */
  projects: [
    {
      name: 'chromium',
      /* API tests run in the 'api' project; k6 scripts are not Playwright tests. */
      testIgnore: ['**/api/**', '**/performance/**'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      /* REST API tests only: they use the `request` fixture and never launch a browser. */
      name: 'api',
      testDir: './tests/api',
    },
  ],
});
