# SCCI Release 1: Fix pass

Branch `release/r1-final` in both repos. Tag `r1-fix-done`. Covers backend (SCCI-Backend) and frontend (SCCI-Frontend).
Commit ids are in `git log` on the tag (one commit per repo, message "R1 fix pass").

## New migrations
**None.** Item 1 needed no migration: the new setting is a property with a default on the existing `MembershipSettings` section,
so existing databases pick up the default (Ratnapura + Kegalle) automatically. Production deploy needs no `dotnet ef database update` for this pass.

## Items

| # | Status | What changed | Tests |
|---|---|---|---|
| 1 BR-016 setting | Done | `MembershipSettings.SabaragamuwaDistricts` (default Ratnapura, Kegalle; validated against the 25 districts, at least one). `EligibilityRules.Evaluate` takes the list; all call sites read the setting. Multi-select in Admin Settings under the eligibility rules, saved through the audited settings log, still a warning only. | `QaFixPassTests` (default, change audited, bad values rejected), Playwright FIX-1 |
| 2 Documents "4 of 3" | Done | Counter reads "N of 3 used", never above the limit; limit message "3 of 3 used. Remove or replace one to add another."; note that NIC and passport count. Mandatory documents unchanged. | phase5-documents (updated) |
| 3 Billing | Done | One "Record payment" action (historical form for existing members, payment dialog for others); "+ +" removed from the Register Affiliate buttons; fee lists under the matrix show only other years and hide when empty. | phase5-fees (updated), FIX-2/3/4 |
| 4 Legacy Board box | Done | Hidden when nothing is waiting. | FIX-2/3/4 |
| 5 Date format | Done (fallback) | Display is DD/MM/YYYY everywhere through `formatDate`/`formatDateTime`; the false "(DD/MM/YYYY)" claims were removed from date input labels. **No shared DateInput component:** native date inputs follow the browser locale, so the input itself can still show MM/DD/YYYY on some machines. | FIX-5/6 |
| 6 Change history | Done | `src/lib/changeHistory.js`: human labels, readable old to new, who/when, technical fields hidden. | FIX-5/6 |
| 7 UI polish | Done | Replace link styled like other buttons; header spacing; "Women's Wing" from one label source. | FIX-10, theme sweep |
| 8 Business edit | Done | Edit dialog supports the employee split, exact turnover and registration type with the same validation; size recalculated by the one backend engine; a manual override is untouched and needs a reason. | `QaFixPassTests`, FIX-8 |
| 9 Existing member | Done | Step 1 collects the joined date and pre-fills Step 4 "Member since" (editable, required, not in the future). Valid until optional: saved as `ToVerify` "Unknown / To verify", with a hint, in lists, filters and the dashboard (own bucket). "Non-Member Participant" is never shown for someone with a member number. | `QaFixPassTests`, FIX-9, phase6b, qa2-intake |
| 10 Wing Directory | Done (real defects fixed) | Counts now use active participants only (same rule as the dashboard); list page size 1000; club affiliate registration validates mobile, email, NIC and is audited (`ClubAffiliateRegistered`). | `QaFixPassTests`, FIX-10 |
| 11 D8-D13 | Partly | D8, D9 fixed. D10 (stored data values), D11 (affiliate validity fixed at 1 year, due date fixed at 30 days: business decision), D12 ("SCCI" abbreviation in labels), D13 (harmless) not changed. | n/a |
| 12 Admin Settings sanity | Done | Made-up admin email/phone defaults removed; empty values show "Not configured"; Signatories, Chamber info and the Women Individual fee empty do not break any tab, light or dark. | FIX-12 (both themes) |

## Not built (as agreed)
- (a) Club/network history for existing members.
- (b) Converting an affiliate into a Chamber member from the wing page.

## Business decisions still needed
- A `ToVerify` member is **not** counted on the roll and **not** counted as lapsed, and the lifecycle job leaves it alone until a valid-until date is entered. Confirm this is wanted.
- Affiliate validity (1 year) and payment due date (30 days) are fixed values (D11).
- Fee lists under the fee matrix now show other years only; the matrix itself has no toggle/delete for the current year.
- Existing admin rows in a database may still hold the old made-up email/phone; they are not auto-cleared.
- Item 5: decide whether a shared DateInput component is worth building for a locale-independent input.

## Deploy note
Restart the API to pick up the backend changes. No migration required.
