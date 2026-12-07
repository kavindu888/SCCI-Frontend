# Final Verification R1, Part A

Branch `release/r1-final` in both repos, starting from tag `r1-fix-done`; end state tagged `r1-verify-a`. Date 2026-12-07.
Identical copy in SCCI-Backend and SCCI-Frontend. No secrets. `main`, `DEV_SD` and the local dev database were not touched;
`clean-test-data` was not run. Every database used was a throwaway (`scci_test_<random>` per backend test class, and one
`scci_e2e_final_a_<date>` database for the browser run).

## 1. Clean full pass

| Step | Command | Result |
|---|---|---|
| Backend build | `dotnet build Scci.slnx` | 0 errors, 3 warnings (existing) |
| Backend tests, before the fix | `dotnet test Scci.slnx` | **325 passed, 0 failed**, 0 skipped (10 m 37 s) |
| Backend tests, after the fix and the new tests | `dotnet test Scci.slnx` | **341 passed, 0 failed**, 0 skipped (11 m 36 s) |
| Frontend build | `npm run build` (lint + vite build) | OK. Only the existing chunk-size warning. `npm ci` was not run (package-lock.json unchanged). |
| Playwright, full run | `E2E_SEED=full`, msedge, fresh DB, 114 specs | 105 passed, 1 skipped, **8 failed** (27.5 min) |
| Playwright, failed specs only | `workflow.spec.js` + `qa2-ui-sweep.spec.js` | **11 passed, 1 skipped, 0 failed** (11 min) |

Playwright, combined: all 114 specs passed except 1 skipped. The 8 failures were a cascade from one hung sweep test
(`QA2-E` light 390x844 hit its 600 s timeout), after which the Vite server stopped and every later test got
`ERR_CONNECTION_REFUSED`. It was not an application failure: the same specs passed on the re-run with no code change.
Cause of the hang is not known (suspect the browser or Vite process, not the app); it did not repeat. The one skip is the
known data condition of `workflow.spec` "P4-4 no fee" (fee year already billed in the seeded data), not a failure.
Runs were not overlapped.

## 2. Realistic data test (API level)

New `tests/Scci.MembershipApi.Tests/RealisticDataTests.cs`, 16 tests, all pass. Through the real API on a throwaway DB it
saves, reads back, searches, edits and re-reads:
- Sinhala, Tamil and mixed-script names and addresses; a name of 200 and an address of 300 characters (the column limits).
- Old NICs (9 digits + V and X, also lower case `v`), new 12-digit NICs; the same NIC in the other letter case is refused (409), not a second person.
- Dates of birth 1900-01-01, 1940-02-29, 1990, 18 years ago and today; a future date and a date before 1900 are refused.
- Malformed NICs (no letter, 8 digits, 13 digits, bad tail) are refused and leave no row.
- Existing members: member since 1990 with an expired Valid until, a current one, and one with no Valid until (number `SCCI-M-<year>-NNNN`, status, empty date, later fill-in with a reason and change history); a future "member since" is refused and creates nothing.
- Family links between Sinhala and Tamil named people appear on both profiles with the inverse label; a self link and a duplicate link are refused and leave one row.
- Dashboard reconciled with the independent SQL (`Recon.AssertAllAsync`) after the existing-member and bulk data.
Light UI: the browser suite above (intake for every entity type, edit that persists, data sheet, every screen in light and dark at three sizes) passed; no separate Sinhala/Tamil UI typing test was written in this part.

## 3. Defects

| # | Defect | Status |
|---|---|---|
| 1 | A name over 200 characters, or an address over 300 (or any text over its column), reached PostgreSQL and came back as **HTTP 500** `DatabaseError: value too long for type character varying(200)`. Nothing was half-saved (the database refused it), but the user saw a server error. | **Fixed.** `ScciDbContext.CheckTextLengths` checks every string against the model's MaxLength before saving (counted in characters, so Sinhala/Tamil and emoji are exact); `Program.cs` answers `400 ValidationError` `"address" is too long (301 characters); the longest allowed is 300.` Nothing is saved. Regression test: `A_name_or_address_longer_than_its_field_is_a_400_naming_the_field_and_saves_nothing` (also checks an edit leaves the old value). |

## 4. Open (not changed)

- The web form does not limit name/address length in the input boxes; the user now sees the 400 message instead. Adding `maxLength` to the boxes is a small UI task (decision for the chamber/UI owner).
- The cause of the one hung browser test is not known (single occurrence, passed on re-run).
- Business items unchanged from `RELEASE_R1_DEPLOY_CHECKLIST.md` (section 10): migration route and test-data cleanup on production, chamber data entry, "Unknown / To verify" members.
