import { defineConfig } from '@playwright/test';

// Browser tests (e2e-phase4/). They always run on a THROWAWAY database, never the real one. See TESTING.md.
//
//   E2E_DB_CONNECTION="Host=...;Database=scci_e2e;Username=...;Password=..." npm run test:e2e
//     builds and starts the API on :5100 against that database (migrations + seed-demo first; the name must contain
//     "e2e" or "test") and Vite on :5174, then runs every spec.
//
//   E2E_BASE_URL=http://localhost:5175 npm run test:e2e
//     uses servers you started yourself (API on :5100 or E2E_API_URL; nothing is started).
//
// Browser: Playwright's Chromium, or an installed one with PW_CHANNEL=msedge (or chrome).
// The first run changes the throwaway database's first-login admin password to E2E_ADMIN_PASSWORD.
const ownServers = Boolean(process.env.E2E_BASE_URL);

export default defineConfig({
  testDir: './e2e-phase4',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  workers: 1,
  fullyParallel: false,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  globalSetup: './e2e-phase4/global-setup.js',
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:5174',
    channel: process.env.PW_CHANNEL || undefined,
    viewport: { width: 1366, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: ownServers
    ? undefined
    : [
        {
          command: 'node e2e-phase4/test-api.mjs',
          url: 'http://localhost:5100/health',
          reuseExistingServer: !process.env.CI,
          timeout: 300_000,
          stdout: 'pipe',
        },
        {
          command: 'npx vite --port 5174 --strictPort',
          url: 'http://localhost:5174',
          env: { DEMO_API_TARGET: 'http://localhost:5100' },
          reuseExistingServer: !process.env.CI,
          timeout: 120_000,
        },
      ],
});
