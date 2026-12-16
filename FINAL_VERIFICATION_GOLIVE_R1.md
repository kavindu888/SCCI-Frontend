# Release 1: final verification before go-live

> **Superseded on 2026-12-10 for migrations:** a production deploy now applies them automatically at start-up; no manual step. See `AUTO_MIGRATE_R1.md` (backend repository).

Checked on 2026-12-10, from fresh clones of `DEV_SD`. Code tested: backend `990791f`, frontend `71681c9`.
The only commits after that are documentation.

## Verdict

* **Code on `DEV_SD`: ready.** Every local check below passed.
* **Merging `DEV_SD` into `main` today: NO-GO.** The backend merge deploys to production, and these are still open:
  1. **No green CI run on GitHub for this code.** The CI fix is pushed, but PR #13 is closed and CI runs only for pull
     requests to `main` and pushes to `main`. The next PR must be green before it is merged. It is the first run of
     the shellcheck step, the compose check and the Docker image build for this code (all skipped or not reached before).
  2. **Migrations (B1).** The server team must apply the 15 new migrations: `migrate`, or
     `Database__MigrateOnStartup=true` in the server `.env`.
  3. **Test-data route (B2) and CeybaseIT's answers (B3)**, see `RELEASE_R1_DEPLOY_CHECKLIST.md`.
  4. **Uploads volume.** Create `/opt/scci/uploads/prod` owned by 1654:1654 (checklist, section 13). The deploy script
     uses the server's own copy of `docker-compose.yml`, so check that the copy has the new `volumes:` entry.
  5. **Senior review.**

## Results

| Step | Result | Detail |
|---|---|---|
| 1. Housekeeping | PASS | Ignore rules were already committed (`storage/`, `qa-screenshots/`, `test-results`, `playwright-report`). No file under them is tracked. |
| 2. CI fix | PASS locally, not run on GitHub | See below. |
| 3. Migrations | PASS | Empty database: 17. Database at `main`'s 2 migrations: 17. Second run: no change. |
| 4. Asset proof | PASS | 0 problems in light and dark theme. |
| 5. Full tests | PASS | See below. |
| 6. Main readiness | PASS | No merge conflicts in either repo. |

## CI

Failing step: "Startup smoke test (empty database, Production settings, twice)". Error line:

> Unhandled exception. System.InvalidOperationException: The database needs 17 migration(s): 20261204053246_Baseline, ...

Fix (`990791f`): the step now runs the project's `migrate` command on its empty database before starting the API.
`Database__MigrateOnStartup` is not set. The deploy job, secrets and environments are unchanged, and deploy still runs
only for pushes to `main`.

| CI step | Status |
|---|---|
| Restore, Build (Release), Test | Passed on GitHub on `baa4fb6` (407 tests) |
| Migrations on an empty database, twice | Passed on GitHub on `baa4fb6`; passed locally |
| Startup smoke test | Failed on GitHub before the fix; the fixed script passes locally |
| Deploy script checks | Mock-docker dry run passed locally. shellcheck not run (not installed); the script is unchanged from `main` |
| Compose file is valid | Not run (no Docker here); the file changed in this release |
| Build and push image | Not run (no Docker here); the Dockerfile changed in this release |

The frontend repository has no CI workflow.

## Migrations and Production start-up

* The API refuses to start without `Jwt__Key`, `CRON_SECRET` or `ConnectionStrings__DefaultConnection`.
* With migrations pending and no `Database__MigrateOnStartup`, it stops and names the 15 migrations.
* A fresh Production database holds only geography lists, default settings and one administrator (must change password).
* `seed-demo` refuses to run in Production.
* Two stale migration counts in the documents were corrected to 15 new, 17 in total.

## Assets (fresh clone, `npm ci`, `npm run build`, `vite preview`, Edge)

* Login video: plays at 1280x720; a plain request returns 200 (the browser's range requests return 206).
* Logos (login, sign-in animation, sidebar expanded and collapsed), favicon and background images all load.
* All 29 files in `public/` return 200. No 404, no failed request, no zero-size image or video.
* PDF report: logo and embedded Plus Jakarta Sans present.
* Excel report: logo present. Excel files do not embed fonts; the workbook default is Calibri and most cell styles name
  no font.
* No file over 25 MB in either history (largest: `bg-video.mp4`, 7.9 MB). Every asset path found in the code is tracked.
* The login page is dark in both theme settings, by design. The video has no poster image.
* The test build had no `VITE_API_BASE_URL` and used `/api`. The production build must set it.

## Tests

| Check | Result |
|---|---|
| `dotnet build Scci.slnx` | 0 errors, 4 warnings |
| `dotnet test` | 407 passed, 0 failed, 0 skipped |
| `npm run build` (includes lint) | Passed |
| Playwright, full suite (`E2E_SEED=full`, Edge, fresh database) | 150 passed, 0 failed, 2 skipped |
| Skipped 1: `security-csp` (needs the built app) | Run separately against `vite preview`: passed |
| Skipped 2: `P4-4: no fee configured` (full demo data already bills that fee) | Run separately on standard demo data: passed |

## Main readiness

* Backend: 74 commits ahead of `main`, 0 behind. Frontend: 122 ahead, 0 behind (before this report).
* No database dumps, uploads, `.env` files, lab files or real secrets in either diff. The matches were placeholders,
  `deploy/.env.example` and one maintenance SQL script without credentials.
* The development-only first-login password is written in `AdminBootstrap.cs` (already on `main`). Production never
  creates that account.
