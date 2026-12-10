# Dev setup: local development without restarts

> **Superseded on 2026-12-10 for migrations:** a production deploy now applies them automatically at start-up; no manual step. See `AUTO_MIGRATE_R1.md` (backend repository).

Branch `release/r1-geo` (no `release/r1-final` exists; no new branch). No app behaviour or database data was changed by this task.

## What changed

- `start-dev.ps1` (main folder, outside both repos, so not committed): the API now runs with `dotnet watch run --non-interactive --launch-profile http` (same URL/port 5000, same environment, user-secrets still read by the app, window titled "SCCI API :5000 (dotnet watch)"). Vite on 5173 is unchanged. The two windows are still recorded in `.dev-processes.json`.
- `stop-dev.ps1` (main folder): stops each recorded window with its whole process tree (`taskkill /T`: PowerShell, the watcher, the API it spawned, npm, node), then reports whether ports 5000 / 5173 are free. If `.dev-processes.json` is missing and our own API / node holds a port, it prints the PIDs and the exact `Stop-Process -Id ... -Force` command and kills nothing.
- Migrations at start: the API already applied pending migrations at start and logged `[Database] Applying ... / Applied: ...`, but in every environment. Added: the default is now **on in Development, off in any other environment** (`DatabaseMigrator.PrepareOnStartupAsync` takes the environment; `Database__MigrateOnStartup=true` still switches it on in Production on purpose). In Production without that setting the API stops with the `dotnet run -- migrate` instruction. Docs (README, DEPLOYMENT.md) updated; one new test (`MigrationTests`). **Deployment note:** a Production host that relied on the old automatic default must now run `dotnet run -- migrate` or set `Database__MigrateOnStartup=true`.
- README.md: new section "Daily development" (the same text was added to `REPO_CHECKUP.md` in the main folder).
- Tests vs the dev environment (checked, nothing to fix): Playwright uses its own API on :5100 and Vite on :5174, builds the API into `obj/e2e`, and `e2e-phase4/test-api.mjs` refuses a database whose name lacks `e2e` / `test`; `dotnet test` uses throwaway databases and in-memory hosts. None of them uses 5000 / 5173 or stops the `start-dev.ps1` processes. No script runs `npm ci` (`start-dev.ps1` runs `npm install` only when `node_modules` is missing).

## Verified (2026-12-06)

1. `start-dev.ps1`: web 5173 and API 5000 answered (`/health` 200, web 200). Process tree seen: powershell -> dotnet (watch) -> dotnet -> dotnet -> Scci.MembershipApi.exe.
2. Backend: changed the `/health` status string in `HealthController.cs` to `ok-hot`; the running API returned `{"status":"ok-hot","db":true}` about 6 s later, with no restart by me. Reverted: `ok` again after about 6 s; `git status` clean.
3. Frontend: appended an export to `src/lib/utils.js`; Vite served it at once (1 match), then 0 after the revert; `git status` clean.
4. `stop-dev.ps1` with the file hidden: printed PIDs 15588 (API) and 10400 (node) and the `Stop-Process` command, stopped nothing. With the file: both windows stopped with their children, "Ports 5000 and 5173 are free", `.dev-processes.json` removed, no dotnet / API process left.
5. `dotnet test` (Migration + Startup tests): 13 passed including the new one.
Side effect to know: starting the dev API applied the pending `GeoMasterLists` migration of Phase 9b to the dev database (expected, it is what Phase 9b asked for).

## Still needs a manual restart

Changes to `appsettings*.json` or user-secrets, new NuGet / npm packages, `launchSettings.json`, `vite.config.js`, and any "rude edit" that `dotnet watch` cannot restart from. Run `.\stop-dev.ps1` then `.\start-dev.ps1`.

## Limits

The two scripts live outside the git repos, so they are not in the commit (copies are not pushed anywhere). `dotnet watch` rebuilds into `SCCI-Backend/bin`, so run `dotnet build` / `dotnet test` with `--artifacts-path` while it runs (the Playwright runner already builds into `obj/e2e`).
