import { defineConfig, devices } from '@playwright/test'
import { defineBddConfig } from 'playwright-bdd'

// playwright-bdd turns features/*.feature + steps/*.ts into Playwright tests in .features-gen/.
// Run `npx bddgen` (npm test does it) after changing a feature or step.
const testDir = defineBddConfig({
  features: 'features/*.feature',
  steps: 'steps/*.ts',
  outputDir: '.features-gen',
})

// Paths are relative to this file (playwright/).
export default defineConfig({
  testDir,
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [['html', { outputFolder: './playwright-report', open: 'never' }], ['list']],
  // The public demo site can be slow; give web-first assertions a little more time.
  expect: { timeout: 10_000 },
  use: {
    baseURL: process.env.BASE_URL ?? 'https://practicesoftwaretesting.com',
    // The Toolshop marks its elements with data-test="...", so getByTestId() reads that attribute.
    testIdAttribute: 'data-test',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
