# Testing

Everything below runs on **throwaway databases**. No test touches the database the dev API uses. The same file is in
`SCCI-Backend` and `SCCI-Frontend`.

## 1. Backend tests (xUnit, SCCI-Backend)

```
dotnet build Scci.slnx
dotnet test Scci.slnx
```

* Each test class creates its own empty database `scci_test_<random>` on the PostgreSQL server of
  `SCCI_TEST_DB` (a connection string), or, if that is not set, of the API's user-secrets connection. It is dropped
  afterwards. Only the server and credentials are borrowed; the configured database is never used.
* If a running dev API locks `bin/`, build and test into another folder:
  `dotnet test Scci.slnx --artifacts-path obj/test-run`.
* Phase 6 tests: `DashboardMetricsTests` (metrics on known fixtures, totals agree), `AwaitingDecisionTests`
  (transitions), `DashboardReadOnlyTests` (GET changes nothing, purged records read-only, admin-only 403),
  `TemplateTests` (both .xlsx templates), `DemoSeedTests` (refuses in Production, idempotent, `--remove`),
  `FeeServiceTests` (fee years 2020-2100).

## 2. Demo data for manual and browser testing

```
cd SCCI-Backend
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:ConnectionStrings__DefaultConnection = '<connection to a THROWAWAY database>'
dotnet run -- migrate
dotnet run -- seed-demo            # about 40 DEMO-tagged participants; a second run adds nothing
dotnet run -- seed-demo --remove   # takes them out again
```

* Development only: in any other environment the command refuses (exit code 2) and changes nothing. It never runs
  by itself.
* What it adds: participants in Ratnapura and Kegalle across all categories and sectors; members that are Active,
  Grace, Arrears, Pending deactivation and Deactivated; applications at every stage (Draft, Under review, Pending
  further information, Committee approved, Not approved, Approved over the last 12 months); wing enrolments
  (Youth, Women's Wing, Life Members, Differently-Abled) and club affiliates; one Youth member near the age limit;
  three deleted-account records.
* Demo rows have `Participants.isDemo = true`. The three deleted-account records stay after `--remove`, because
  that audit table cannot be changed by design.

## 3. Browser tests (Playwright, SCCI-Frontend)

The suite is `e2e-phase4/` (Phases 4 to 6, including the member-number rule and every Dashboard tab).

**Everything started for you** (API on :5100 and Vite on :5174):

```
cd SCCI-Frontend
npm ci                                   # once; not while your own Vite dev server is running
npx playwright install chromium          # once, or use an installed browser with PW_CHANNEL=msedge
$env:E2E_DB_CONNECTION = 'Host=localhost;Port=5432;Database=scci_e2e;Username=...;Password=...'
npm run test:e2e
```

`e2e-phase4/test-api.mjs` refuses unless the database name contains `e2e` or `test`. It builds the API into
`SCCI-Backend/obj/e2e` (so a running dev API is not disturbed), applies the migrations, runs `seed-demo`, then
serves. The connection string is never printed. The first run changes the test database's first-login admin
password to `E2E_ADMIN_PASSWORD` (default in `e2e-phase4/helpers.js`).

**Servers you started yourself**:

```
$env:E2E_BASE_URL = 'http://localhost:5175'   # your Vite, started with DEMO_API_TARGET=http://localhost:5100
$env:PW_CHANNEL = 'msedge'
npm run test:e2e                              # or: npx playwright test phase6-dashboard
```

Every browser test checks the page content and fails on any console error. Screenshots and traces are kept only for
failing tests (`test-results/`).

Phase 6 specs: `phase6-dashboard.spec.js` (each Dashboard tab: numbers equal the API, totals agree, transitions,
downloads, error state with Retry; prints the Overview load time) and `phase6-regression.spec.js` (Dashboard tabs,
Intake -> Submit -> Committee -> Board -> Approved, participant detail from the Active and Deactivated lists, Admin
Settings save and reload on each tab, zero console errors). `phase6-member-number.spec.js` covers the member-number
rule.

## 4. Lint and build (SCCI-Frontend)

```
npm run lint      # oxlint; errors fail, warnings are listed (see PHASE6_CHANGES.md, Known limits)
npm run build     # lint errors fail the build, then vite build
```

## 5. Backup and restore test (SCCI-Backend)

```
powershell -ExecutionPolicy Bypass -File scripts\backup-db.ps1      # dump of the dev database to ..\db-backups
powershell -ExecutionPolicy Bypass -File scripts\restore-test.ps1   # restores the newest dump into scci_restore_test, counts rows, drops it
```
