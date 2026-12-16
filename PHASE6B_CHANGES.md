# Phase 6b: existing (paper-file) member entry (release/r1-phase6b)

Branch `release/r1-phase6b` in SCCI-Backend and SCCI-Frontend, created from `release/r1-phase6` (tag `p6-done`).
Commits are named `P6b-<n>`. The same file is kept in both repos. The approval flow for new applicants
(Intake -> Submit -> Committee -> Board -> Approved) is unchanged.

## Progress / Remaining

All items are done. **Restart the dev API**: migration `20261206004106_ExistingMemberEntry` is new (additive only).

| Item | Commits | State |
|------|---------|-------|
| P6b-1 Mode switch, existing-member steps 4 and 5 | backend P6b-1, frontend P6b-1 | Done (backend + browser tests) |
| P6b-1b Save and add another | frontend P6b-1 | Done (browser test) |
| P6b-2 Member number SCCI-M-<member-since year>-NNNN | backend P6b-1 | Done (backend tests) |
| P6b-3 Historical payments | backend P6b-1, frontend P6b-3 | Done (backend + browser tests) |
| P6b-4 Duplicates, audit rows, chip, isDemo = false | backend P6b-1, frontend P6b-1 / P6b-3 / P6b-4 | Done (backend + browser tests) |
| P6b-5 Edit with reason, change history, delete quick reason | backend P6b-1, frontend P6b-3 / P6b-5 | Done (backend + browser tests) |
| P6b-5b Member numbers only from Board approval or existing-member mode | backend P6b-5b, frontend P6b-5b | Done (backend tests) |
| P6b-6 Tests and notes | backend P6b-6, frontend P6b-6 | Done (218 backend, 50 browser) |

The backend code of items 1 to 5 shares one service (`Services/ExistingMemberEntry.cs`) and one controller, so it is
one commit (backend `P6b-1`). The frontend commits are split by item as far as the build allows; the table shows
where each item landed.

## Done

### P6b-1 Mode switch (Admin only)
- New Intake has a switch at the top: **New application** (default) | **Existing member**. Only an Admin sees it.
  The mode is fixed once the participant is registered.
- Existing mode uses the same 3 forms and the same 5 steps. Step 4 asks only: Member since (not in the future),
  Membership category (the categories of the participant type), Valid until, Old paper member number (optional),
  Paper file reference (optional). Step 5 shows a summary and saves.
- On save (`POST /api/participants/{id}/existing-member`, Admin only) the participant becomes a member directly:
  no application, no Committee, no Board, no fee invoice. Eligibility rules are returned as information only.
- Registration with `existingMember: true` (Admin only, else 403) marks the participant `entryMode = "Historical"`.
  For such a participant: the BR certificate is optional; the Youth Business Club age limit and the Life Member
  years rule are information only (past wing "joined on" dates work). The Women's wing rule still applies.
- Only a participant entered in existing mode can be saved this way, once; a participant with an application gets 409.

### P6b-1b Save and add another
- "Save and add another" saves, shows "Saved <name> SCCI-M-…", clears the form and keeps Existing mode.
- After "Save as existing member", a reload starts a fresh intake.

### P6b-2 Member number
- Always generated at save: `SCCI-M-<member-since year>-NNNN` from the one code counter (per year, only goes up).
  A deleted member's number is never given again (it stays in `PurgedParticipantRecords` and the counter has passed
  it). The paper number is stored only as `oldMembershipNo` and shown as "Old number" on the Membership tab.
- Normal applicants still get the member number only at Board approval.

### P6b-3 Historical payments
- Billing & Ledger tab, Admin only: **+ Historical payment** (date not in the future, amount, for year, purpose,
  receipt / reference). `POST /api/members/{id}/payments/historical`.
- Stored as paid, type `Historical`, `isHistorical = true`, marked "Historical" in the ledger. No invoice, no fee
  schedule lookup, no change to Valid until or the status (the lifecycle engine only reads AnnualFee / EntranceFee).
- An existing member gets no opening-balance invoice; the ledger's "Auto-Initialize Billing" prompt is not shown for them.
- Status at entry comes from Valid until with the lifecycle engine's rules (Active, Grace, Arrears,
  PendingDeactivation, or Deactivated in automatic mode).

### P6b-4 Safety checks and audit
- Duplicate NIC (individuals) or registration number (corporates, associations) is refused in both modes (409) with
  `existingId`, `existingName`, `existingCode` and `link`. The intake shows the message with an "Open existing record" link.
  The same applies when an edit changes the NIC / registration number to one that exists.
- On save: a `ParticipantChangeLogs` row "HistoricalEntry" and a `MemberStatusHistory` row ("Historical entry: …").
- "Historical entry" chip on the participant header, the Membership tab and the Applications (Active / Deactivated)
  rows. `isDemo = false` on these records.

### P6b-5 Edit and delete
- Membership tab, Admin: **Edit membership details** (member since, valid until, category, old number, paper file
  reference). A reason is required when member since, valid until, category or old number changes
  (`PUT /api/participants/{id}/existing-member`). A new Valid until moves the status by the lifecycle rules. The
  member number never changes.
- Every edit is logged (who, when, field, old -> new, reason): membership details, and the participant, profile,
  business and representative edits (`ChangeReason` is optional on `PUT /api/participants/{id}`). Shown as
  "Change history" on the Membership tab (`GET /api/participants/{id}/change-history`).
- Delete is unchanged (only from Deactivated, reason required, protected record). The dialog has a quick reason
  "Entered by mistake".

### P6b-5b One source of member numbers
- Removed `POST /api/membership-applications/{id}/admin-override-activate`, its "Activate legacy member" panel on
  Step 5, and the typed legacy number / join date in the Board finalizer. The Admin eligibility override with a
  reason on Submit is kept.
- `upgrade-to-member` no longer sets `isMember` or the Member role (it only starts a Draft application).
- A role change cannot turn a club affiliate into a member (409). Billing initialisation creates only affiliate records.
- The code generator no longer numbers a `Member` row on its own (only SCCI-AFF affiliate references); it throws if
  asked. Board approval and existing-member mode call the SCCI-M series directly.
- Test `Every_code_path_that_issues_a_member_number_is_Board_approval_or_existing_member_mode` scans the backend
  source for every SCCI-M issue, `IsMember = true` and `Role = "Member"` and allows only: Board approval
  (`ApplicationWorkflow.cs`), existing-member mode (`ExistingMemberEntry.cs`) and demo data entered like existing
  members (`DemoSeeder.cs`, `seed-demo`, Development only, `isDemo`).

## Tests

Backend: `tests/Scci.MembershipApi.Tests/ExistingMemberTests.cs` (12 tests, 15 cases): numbers by member-since year and per
year, old number kept apart, deleted number never reused; past dates allowed, future member since refused; youth age
information only in existing mode but still enforced in the normal flow; Women's wing still female only; BR
certificate optional only in existing mode; Admin only and only for existing-mode participants; duplicate NIC / BR
in both modes with a link; audit rows, no application, no invoice, `isDemo = false`; status from Valid until
(Active, Grace, Arrears, PendingDeactivation); historical payment (no invoice, Valid until and status unchanged,
future date refused); edits need a reason and are logged old -> new; 5b source scan and runtime checks.
`MemberNumberTests` and `RoleTests` updated for the removed route. Full suite: **218 passed**.
Run: `dotnet test tests/Scci.MembershipApi.Tests --artifacts-path obj/p6b-tests`

Browser: `e2e-phase4/phase6b-existing-member.spec.js` (4 tests): three existing members entered through the UI
(General with a past Valid until -> Grace, a 2005 wing date and a historical payment; Corporate -> Active; Association
-> Arrears), with "Save and add another", Applications rows with chip, number and standing, duplicate link; a normal
application Intake -> Submit -> Committee -> Board -> Approved with SCCI-A then SCCI-M; Dashboard counts include
existing members; edit with reason, change history, delete quick reason. Full suite on a fresh database:
**50 passed**. Run: `E2E_DB_CONNECTION=<throwaway db> PW_CHANNEL=msedge npx playwright test`

## Known limits

- The 2005 wing in the browser test is added through the API (the wing form itself is unchanged).
- Duplicate BR numbers are checked on the participant's registration number. A business profile's BR number is not
  checked against other participants, because the intake copies a parent's business on purpose.
- The Youth age and Life Member years rules stay information only for a historical participant later too (not only
  during entry).
- With `annualBillingEnabled` on, the existing nightly lifecycle job bills each started membership year after Valid
  until, as for any member. Nothing is billed at entry.
- Re-activation of an existing member by an admin waiver with a reason (P5-3: status toggle, reopen, renew) is kept:
  it acts only on members who already have a number and issues none.
- Change history does not log document, photo or wing edits.
- Old numbers are shown on the profile but are not part of the participant search.
- Changing Member since later does not change the member number (numbers never change).
