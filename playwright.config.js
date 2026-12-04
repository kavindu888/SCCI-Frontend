import { defineConfig } from '@playwright/test';

// Runs the real SPA against the real API and a dedicated TEST database (membership_test).
//   npm run e2e
// Browser: CI installs Playwright's Chromium. Locally, if you'd rather use an installed browser:
//   PW_CHANNEL=msedge npm run e2e     (or chrome)
// Ports 3000 (API) and 5173 (Vite) must be free unless REUSE_EXISTING_SERVER=true.
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 1,
  fullyParallel: false,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:5173',
    channel: process.env.PW_CHANNEL || undefined,
    viewport: { width: 1280, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      // Starts ASP.NET Core API against the database.
      command: 'dotnet run --project "../membership-api-dotnet/Scci.MembershipApi.csproj" --urls "http://localhost:5000"',
      url: 'http://localhost:5000/health',
      reuseExistingServer: Boolean(process.env.REUSE_EXISTING_SERVER),
      timeout: 120_000,
    },
    {
      command: 'npm run dev -- --port 5173 --strictPort',
      url: 'http://localhost:5173',
      env: { VITE_API_BASE_URL: 'http://localhost:5000/api', VITE_ENABLE_TOKEN_LOGIN: 'true' },
      reuseExistingServer: Boolean(process.env.REUSE_EXISTING_SERVER),
      timeout: 60_000,
    },
  ],
});
