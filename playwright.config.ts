import { defineConfig, devices } from '@playwright/test'

// The evaluator starts the UI and API itself, so there is deliberately no
// `webServer` block here. Start both servers before running `npm test`.
const baseURL = process.env.UI_BASE_URL || process.env.BASE_URL || 'http://127.0.0.1:5173'
const jsonOutput = process.env.PLAYWRIGHT_JSON_OUTPUT_FILE || 'test-results/playwright-results.json'

export default defineConfig({
  testDir: './e2e',
  // Tests share one warehouse database, so they run serially for determinism.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['json', { outputFile: jsonOutput }]],
  globalSetup: './e2e/global-setup.ts',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
