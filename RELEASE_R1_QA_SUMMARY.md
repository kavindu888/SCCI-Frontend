# Release R1: QA summary (Parts 1 and 2)

**View: GO**, with the open items below accepted. No Blocker and no High defect is open.

- Backend tests: 321 passed, 0 failed. Browser tests: 104 passed, 1 skipped, 0 failed. Builds and lint clean.
- Dashboard numbers reconcile with independent SQL and move at once after every action.
- New Intake: 5 categories x 2 modes verified field by field (every tab, Data Sheet, edit and reload).
- Lifecycle, daily job (secret, idempotent), roles and anonymous access verified. Two High defects found and fixed (reactivation order, case/spacing duplicates).
- UI: 33 screens x light/dark x 3 sizes clean.

## Open defects (none Blocker or High)
- Medium: Business edit dialog cannot edit employee split, exact turnover or registration type.
- Low: NIC/passport copies count toward the 3-document limit (by design).
- Low: "Women Wing" vs "Women's Wing" wording on the Wings tab.
- Low: Youth Club and Life Member not run through the full UI intake matrix.
- Part 1 items D8 to D13 carry over (see QA_R1_PART1.md).

Details: SCCI-Backend/QA_R1_PART2.md. Restart the dev API after pulling (no new migrations).
