# Phase 9a: Enterprise Scale (business size), audit and fix

> **Superseded (12/12/2026):** the business scale now has one set of limits for every business, and sectors are a plain
> list. Anything below about per-group limits describes the earlier design. See `SCALE_SETTINGS.md` (backend).

Branch `release/r1-scale` (from `release/r1-phase8`, the latest R1 branch with Phase 8 and the new login). Tag `p9a-done`.
**A migration was added (`ScaleOverrideAudit`): restart the dev API so it is applied.**

## P9a-0 Audit findings

### Where a size is calculated, stored, shown or filtered
| Place | What it does | Verdict |
|---|---|---|
| `Services/BusinessScaleEngine.cs` | The one engine: group of a sector, tier per axis, criteria rule, explanation; plan / recalculate; startup check | The single source of truth |
| `Controllers/ParticipantsController.cs` add / edit business | Calls the engine (`ApplyAsync`) | OK, but see findings 1, 2, 3 |
| `ParticipantsController` upgrade-affiliate | Calls the engine | Invented data, finding 4 |
| `ExistingMemberEntry` (Phase 6b) | Creates no business; the business is added through the same add-business endpoint | OK (tested) |
| `DemoSeeder` (basic) | Left the size empty | Fixed: `seed-demo` now recalculates |
| `DemoSeederFull` | Called the engine | OK |
| `SettingsController` Scale save + `ScalePreviewer` | Preview impact, save | Recalculation was a delayed background job, finding 5 |
| `ScaleController` (`/api/scale/classify`, `/status`) | Engine over HTTP; counts of stored sizes | OK |
| `DashboardMetrics.RollBusinessesAsync` | Classifies live with the engine (manual override: stored value) | OK, same engine and same saved rules |
| `ParticipantsController` list filter `businessScale` | Filters on the stored size | Fixed: also "Not enough data" |
| Frontend `BusinessProfileForm` / `UpgradeAffiliate` / `BusinessProfileList` | Show the API value; preview calls `/scale/classify` | The frontend never computes a size; labels fixed |
| Frontend Settings > Enterprise Scale (simulator) | Calls `/scale/classify` | Kept |
| Frontend Dashboard "Sectors & Enterprise Scale" | Shows API counts | OK |
| Import | There is no backend import; the bulk import dialog uses the add-business endpoint | Covered |
| Lifecycle job, reports | Do not use size | n/a |

### Hard-coded values (search for 15, 250, 750, 3000, Micro, Small, Medium, Large)
* Thresholds, sector-to-group map and the default group: only in `SettingsDefaults.Scale()`, which seeds the first saved settings. Nothing else reads them. OK.
* The five tier names and the three group names are constants (`ScaleSettings.Tiers/Groups`); they are the structure of the settings, not rules.
* **Found and fixed:**
  1. `BusinessProfile.SizeCategory` had the C# default `"Small"`: any row created without the engine silently became Small.
  2. Add business with a manual override and no size fell back to `"Small"`.
  3. A manual override had no "who / when / why".
  4. Upgrade-affiliate (new business) invented `1` employee, `1.0` Mn turnover and group `"Commercial Enterprise"`; the intake "adopt the parent's business" invented `0` turnover, `1` employee and group `"Services"`. These made up a size.
  5. A Scale save only queued a background job; nothing corrected stored sizes that were already out of date, and "No recalculation has run since the server started" stayed until the next save.
  6. One number alone (only turnover or only employees) produced a size that the missing number could overrule.
  7. The Businesses filter had no Micro and no "no size" choice; the data sheet printed "General" for a business with no size; the printable blank form listed three sizes.
* **Left as is (not a business size):** `ConsultationAssignment.BusinessScale` (default "Small") is a typed field of a consultation record; the "Entrepreneur categories" checkboxes (Micro ... Extra Large Enterprise) are the client's own profile checklist (P4c-2), stored in the profile details and not used by any chart or filter; `ChamberServiceForm` has counts of micro/small/... businesses served, entered by hand as service statistics. Say if the client wants these removed or fed from the engine.

### Criteria rule options and default group
The settings offer `HigherOf`, `LowerOf`, `TurnoverPrevails`; the engine honours all three (tested for every group and tier boundary). A sector that is not in the table uses the saved default group (tested; changing the default group changes the result).

## Root cause of the 8.5 Mn / 6 employees "Small" case
The saved rule gives **Micro** under every criteria rule (Manufacturing Micro: turnover up to 15, employees up to 10). The engine returns Micro for it (unit test). So the "Small" shown was **a stale stored value**: the size column was written once and nothing ever re-checked it (no rules-version stamp on the row, no check at start, the model default was "Small"), unless the Scale settings were saved afterwards. A row created or imported by an older version, or through a path that did not run the engine, kept "Small". A manual override could produce the same picture; the new "Manual" mark makes that visible. I could not read the dev database (its credentials are not usable from here), so I did not see that row; the stale value is the cause the code and the new test reproduce (`A_stale_stored_size_is_corrected_by_the_check_at_server_start...`). The fix: every start of the server checks every non-manual business against the saved rules and corrects it (audited), so the dev row becomes Micro after the dev API restarts. If it still shows Small after that, the business has a manual override: open it, switch the override off.

## What changed (backend)
* **One engine, all paths** (`BusinessScaleEngine`): new intake / add business, edit business (turnover, employees, sector or sector group edited), upgrade, existing-member entry, `seed-demo` (+ `--full`), Settings save, server start. No path types a size, except the manual override.
* **Not enough data**: a business needs the annual turnover and the number of employees (only the turnover when the rule is "TurnoverPrevails"). Otherwise the size is empty and shown as "Not enough data" (API: `tier: null`, explanation starts with "Not enough data"); never a guessed size. The dashboard keeps its bucket key "Unclassified" and explains it as not enough data.
* **Manual override**: needs one of the five sizes and a reason; records who, when and why (new columns `scaleOverrideBy/At/Reason`); never changed by a recalculation; switching it off clears these and recalculates. A client cannot send who/when or a size without the override flag.
* **Settings changes take effect**: saving Scale settings recalculates all non-manual businesses before the answer is sent (no waiting). Preview impact still shows how many would change, and the number equals what the save changes. The status (`/api/scale/status`) is updated by the save, and by the check at server start, so "No recalculation has run since the server started" is accurate.
* **Audit in plain words**: each business that changes gets a row in its change history ("Business (X): Enterprise size", old and new size, "The Enterprise Scale settings were changed (version N). <explanation>", by "System (automatic recalculation)"); the settings change history gets a follow-up row "N businesses changed size. Manual overrides were not changed." (the settings log is append-only, so the effect is a second row); the application log gets one line per run.
* **Fabricated data removed** (model default, "Small" fallback, upgrade defaults).
* Filter: `businessScale=Not enough data`.
* **Migration `20261206160123_ScaleOverrideAudit`**: `BusinessProfiles.scaleOverrideBy/At/Reason`, `SettingsChangeLogs.effect`. Listed in `DatabaseMigrator.ColumnsAddedAfterBaseline`. Restart the dev API.

## Frontend
Businesses tab shows the size from the API, "Not enough data", a "Manual" badge with who / when / why; edit and add forms ask for a reason with a manual size, never send a computed size; the filter has Micro and Not enough data; Settings shows the effect in the history, a size-wording update, and refreshes every list and chart after a save.

## Tests
* Backend: `dotnet test Scci.slnx`: **263 passed, 0 failed** (27 new in `ScaleP9Tests.cs`).
  * Unit matrix (`ScaleMatrixTests`): every tier boundary (exactly at, one below, one above) for the turnover and the employees axis, for each of the 3 sector groups and each of the 3 criteria rules, against every tier of the other axis (810 checked cases); the 8.5 / 6 Mining case under every rule; missing data (7 combinations); unknown sector and no sector use the default group and follow its change; changed thresholds and sector map; manual size values.
  * Integration (`ScaleIntegrationTests`): new business size incl. the 8.5 / 6 case; missing data; stale value corrected at start and audited; thresholds saved: preview count = what changed, overridden business untouched, immediate effect, status, both histories; criteria rule, default group and sector map changes; edit of turnover / employees / sector; override rules (size, reason, who/when/why, edits do not change it, clearing); a hand-typed size without the override is ignored; existing-member entry; list filter after a change.
* Browser (Playwright, msedge, throwaway databases): **77 tests, all pass**: 74 passed in the normal run, plus the 3 `phase8-verify` tests that need the full demo seed (`E2E_SEED=full`) passed on their own run (16 passed with phase9 and phase6-dashboard). The 3 new `phase9-scale.spec.js` tests: threshold change in Settings (Edit, Preview impact, Confirm) changes the size on the Businesses tab and on the Dashboard chart and the status line; Manual badge with who / when / why and clearing it; Not enough data.
* Frontend: `npm ci` and `npm run build` succeeded on a fresh clone (the working copy's node_modules is locked by the running dev servers); `npm run build` also succeeded in the working copy.
* `dotnet build Scci.slnx`: succeeded.

## Limits
* The sector list in the intake form is still a fixed list in the frontend; a sector that the saved map does not contain uses the default group (shown in the explanation). Adding a sector to the map in Settings is possible; a form list that follows the map is a later step.
* The recalculation runs inside the Settings save request (synchronous). For the expected size of the chamber (thousands of businesses) this takes well under a second.
* I could not read or change the dev database; the dev row is corrected by the check at the next API start.

## Frontend files
`BusinessProfileList.jsx` (size cell: size from the API, "Not enough data", Manual badge with who / when / why; edit dialog asks for the reason), `BusinessProfileForm.jsx` (Automatic / Manual wording, reason field, no computed size sent), `StepBusiness.jsx` (no invented turnover, employees or group), `UnifiedFilterDrawer.jsx` (Micro, Not enough data), `ScaleSettingsPanel.jsx` and `SettingsSectionPanel.jsx` (wording, effect line in the history, refresh of all lists and charts after a save), `OfficialDataSheetModal.jsx`, `exportTemplates.js`, `SectorScaleAnalytics.jsx` (text), `businessProfile.schema.js`; new browser spec `e2e-phase4/phase9-scale.spec.js` (3 tests); `phase5-scale.spec.js` wording.
