import { defineConfig } from '@playwright/test';

// Phase 4 browser tests. They run against servers you start yourself, on a THROWAWAY database:
//   API:  ASPNETCORE_ENVIRONMENT=Development ConnectionStrings__DefaultConnection="...Database=scci_p4_e2e..." \
//         dotnet run --no-launch-profile --urls http://localhost:5100        (in SCCI-Backend)
//   SPA:  DEMO_API_TARGET=http://localhost:5100 npx vite --port 5174 --strictPort
//   Run:  PW_CHANNEL=msedge npx playwright test -c playwright.phase4.config.js
// The first run changes the throwaway database's first-login admin password to E2E_ADMIN_PASSWORD.
export default defineConfig({
  testDir: './e2e-phase4',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  workers: 1,
  fullyParallel: false,
  reporter: 'list',
  globalSetup: './e2e-phase4/global-setup.js',
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:5174',
    channel: process.env.PW_CHANNEL || undefined,
    viewport: { width: 1366, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
