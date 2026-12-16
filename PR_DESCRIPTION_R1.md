# Release 1: DEV_SD -> main (frontend)

One pull request `DEV_SD` -> `main` in each repository. **Merge and deploy the backend first, then the frontend.**
Merging the backend into `main` deploys to production.

## Scope
* **Three small fixes (14/12/2026):** (1) no one is enrolled in a club automatically (a parent link used to add the
  Youth Business Club); staff add clubs by hand. (2) The email address is optional in registration and profile editing;
  empty is stored as no value and shown as "Not provided". (3) The Fee Matrix has separate Active / Inactive switches
  for the entrance fee and the yearly subscription. Migration `FeeSwitchesAndOptionalEmail`.
* **Fee Matrix switch and fee fixes (14/12/2026):** each category and club can be switched Active / Inactive (migration
  `FeeLineActive`); Life Members pay other clubs' fees; a bill's amount cannot be edited; the ledger shows Due /
  Overdue (days) / Paid; the Dashboard's **Wings & Gender Split** tab has club fee dues and a "Club fees unpaid /
  overdue" list.
* **Manual billing (14/12/2026):** no bill is created automatically (approval, clubs, Life Membership, yearly run,
  affiliates). Administrators add each fee on Billing & Ledger ("Add fee", amount from the Fee Matrix) and can remove a
  pending one with a reason. The Dashboard lists **Renewals overdue**; the payment status panel has "No renewal
  recorded"; the renewal notice window is a setting (default 60 days; a saved value is kept). No new migration.
  Existing bills and payments are unchanged.
* **Membership workflow:** intake, submit, Eligibility, Committee, Board, approved; SCCI-A and SCCI-M numbers; lifecycle (grace, arrears,
  deactivation); existing paper-file members; family and handover links; district / DS / GN lists; business scale engine.
* **Enterprise scale (12/12/2026):** one set of limits for every business; an editable sector list; a "Businesses by
  scale" page for the Administrator. See `SCALE_SETTINGS.md` in the backend.
* **Admin Settings that take effect:** chamber info, signatories, policies, scale, fees, with change history.
* **Reports:** one Print / Export dialog, PDF with live preview, Excel. New packages: exceljs 4.4.0 (MIT),
  pdfjs-dist 6.5.438 (Apache-2.0), fonts OFL; loaded only when needed.
* **Date fields:** one date picker everywhere (DD/MM/YYYY; the API still receives YYYY-MM-DD).
* **Vendor line:** "Powered by Ceybase IT (Pvt) Ltd" on the login page and app footer only.
* **Bulk member sheet:** upload, replace, preview and download of the registration details sheet (10 MB, content checked).
* **Security review:** 0 Critical, 0 High; Medium and Low findings fixed (`SECURITY_REVIEW_R1.md`).
* **Security package pin (backend):** `Microsoft.Bcl.Cryptography` is pinned to 10.0.16 for the advisory
  GHSA-jhxf-6qff-p2jg.
* **Dashboard lists:** the long lists and tables (unpaid and overdue, subscriptions ending soon, applications awaiting a
  decision, purged accounts) are paginated, 5 per page (5, 10 or 20). Totals and page order are unchanged.

* **Life Member number (13/12/2026):** granting Life Membership issues `SCCI-LM-YYYY-NNNN` (year of the grant, Asia/Colombo,
  counter per year). The `SCCI-M` member number does not change; both are shown. Numbers are never reused: a reversed
  grant keeps its number as voided. Existing Life Members get numbers from the migration, in grant-date order. Accounts can
  be searched, filtered and sorted by it; it is in the lists, the Life Membership fee rows and the Excel/PDF exports.

## Behaviour to know
* **Approval flow (13/12/2026, `APPROVAL_FLOW.md`):** Eligibility is now its own decision (Eligible, Pending further
  information, Not eligible) before the Committee. An approval once given is remembered; "Resubmit" returns to the stage
  that asked (before, a resubmission after a Board request went back to the Committee); the current stage can decide
  at any time until final approval, also while pending; repeated or already-approved actions are refused with 409.
  Failing eligibility rules no longer block Submit; an override reason is needed to mark Eligible.
  **Staff need to know** that a submitted application now waits for the Eligibility decision before the Committee.
* Saved scale rules are converted once at start-up (the former Services values) and sizes are recalculated; the number of
  changed businesses is logged. Manual sizes are never changed. The limit values are still to be confirmed by the chamber.
* Fees are one list: 3 main categories (Individual, Corporate, Association) and 4 clubs, each with a one-time entrance fee
  and a yearly subscription. The admin can change them at any time; issued bills keep their amount. Life Membership is
  requested by the member, has one fee (added by hand) and no yearly fee. See `FEE_MODEL_SIMPLIFIED_R1.md` (backend).
* The one-year residence rule (BR-016) is a warning only; it never blocks.
* **Everybody is signed out once at release** (tokens carry a password stamp).

## Deploy notes
1. **Migrations:** `main` has 2, this release has 21 (19 new, all additive columns and tables). `LifeMemberNumbers`
   also numbers the Life Members already in the database; the last one, `ApprovalPendingStage`, records the
   Eligibility approval of applications already in progress (log rows are added, none changed). They **apply automatically at start-up**, after the
   deploy script's backup. No manual step. Emergency off switch: `Database__MigrateOnStartup=false` in the server `.env`.
2. **Server files:** copy the new `deploy/docker-compose.yml` to `/opt/scci/prod` (it adds the uploads volume).
3. **Uploads:** create `/opt/scci/uploads/prod`, owner UID 1654, mode 700, **before** the deploy (`docs/SERVER-SETUP.md`).
   It is mounted at `/data/uploads`. Back it up with the database (3-2-1).
4. **Server `.env`:** every name in `deploy/.env.example`; recommended `Jwt__ExpireMinutes=480`. The first administrator comes
   only from `SCCI_ADMIN_USER` / `SCCI_ADMIN_PASSWORD`; remove them after the first sign-in.
5. **Frontend (office VPS):** build with `VITE_API_BASE_URL` (ends in `/api`), copy `dist/` to the web root, SPA fallback to
   `index.html`, HTTPS, and the security headers in the web server config (checklist, section 5).
6. Nothing seeds demo data in Production.

Full list and smoke test: `RELEASE_R1_DEPLOY_CHECKLIST.md` (backend). Readiness evidence: `PR_READY_R1_B.md`.

## Verification (2026-12-14, tag `r1-pr-ready-7`)
| Check | Result |
|---|---|
| Backend build, from a fresh clone | 0 errors, 3 warnings |
| Backend tests, full run | 475 passed, 0 failed, 0 skipped (an earlier run had 3 failures: the new column was missing from the adopt-existing list, fixed) |
| Frontend `npm ci`, lint and build from a fresh clone; unit tests | Passed (9 unit tests) |
| Browser tests (full Playwright suite) | 199 passed, 0 failed, 1 skipped (an earlier run was discarded: unit tests run alongside it disturbed the dev server) |
| Security headers test (skipped above), against the built app from a fresh clone | 1 passed |
| From a fresh clone: empty database (22 migrations), forced password change | Passed |
| From a fresh clone: upgrade tests (incl. `main`'s database keeping its rows), manual-billing and fee tests | 46 passed |
| Merge into `main` (dry run) | No conflicts |

Not verified: a Docker image build, and the GitHub workflow itself (this pull request is its first run, on Linux).
