import { defineConfig, devices } from '@playwright/test'

const port = 4173

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'off',
    // The offline copy (service worker) would answer requests that tests route or count, so it is
    // off by default; tests/e2e/offline.spec.ts turns it on.
    serviceWorkers: 'block',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Use the preinstalled browser when PW_CHROMIUM_PATH is set (cloud sessions); CI installs its own.
        launchOptions: process.env.PW_CHROMIUM_PATH
          ? { executablePath: process.env.PW_CHROMIUM_PATH }
          : {},
      },
    },
    // WebKit (owner's iPhone review 2026-12-01): Safari's engine, where Chromium-only runs missed
    // a blank header button and a doubled quote line. CI installs WebKit; set PW_SKIP_WEBKIT=1 to
    // skip it where the WebKit download is blocked.
    ...(process.env.PW_SKIP_WEBKIT
      ? []
      : [
          { name: 'webkit-iphone-13', use: { ...devices['iPhone 13'] } },
          { name: 'webkit-desktop', use: { ...devices['Desktop Safari'] } },
          {
            name: 'webkit-iphone-14',
            testMatch: /visual\.spec\.ts/,
            use: { ...devices['iPhone 14'] },
          },
        ]),
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${port} --strictPort`,
    port,
    reuseExistingServer: !process.env.CI,
  },
})
