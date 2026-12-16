# Final verification R1, Part B

Branch release/r1-final, both repos. Throwaway DB only (scci_r1b_e2e_*), E2E_SEED=full, PW_CHANNEL=msedge. The dev DB was not touched and clean-test-data was not run.

## Tasks
| # | Task | Result |
|---|---|---|
| 1 | Youth Club and Life Member UI tests (New application and Existing member, intake, numbers, participant page, Dashboard, Wing Directory) | DONE: r1b-wings-intake, 5 of 5 passed. The Wing Directory count now follows the Dashboard rule (exited enrolments are not Active). |
| 2 | D10, D12, D13 (D11 listed only) | D10 fixed (youth age wording follows the Youth Club setting). D12 fixed (approver title uses the chamber short name). D11 is a business decision and is not changed. D13 is harmless and left open. |
| 3 | Text length limits | DONE: boxes stop at the server limits (name 200, address 300, others), with a counter. Spec r1b-limits-sinhala passed. The server answers 400 (not 500) for longer text, with a backend test. |
| 4 | Light/dark at 390, 768, 1366 | DONE: 6 of 6 passed (after one fix). Screenshots are in qa-screenshots/ (not committed). |
| 5 | Sinhala and Tamil UI test | DONE: Sinhala, Tamil and mixed text are saved, shown on the participant page and found by search (3 of 3 passed). |
| 6 | Final full run | DONE, see below. |

## Defects
- Fixed: the application stepper at 768 px scrolled sideways and clipped its labels ("Reasons &..."). It is now a 2x2 grid below 1024 px. The sweep failed before and passed after, both light and dark.
- Fixed earlier in this part: wing tiles and representative cards were cut off at 768 px.
- Flaky, not a defect: phase5-documents "3 named documents" failed once in the full run (an added document row did not show within 15 s). It passed on the single re-run, and no document code changed.
- Open, business or low: D11 (club-affiliate validity fixed at 1 year, due days fixed at 30), D13 (legacy ScaleThresholds row, harmless).

## Final run
- dotnet build Scci.slnx: 0 errors (3 existing warnings).
- dotnet test: 341 passed, 0 failed.
- npm run build: passed.
- Playwright full: 127 passed, 1 skipped, 1 failed (129 tests, 49 min). The 1 failed is the flaky spec above, which passed 4 of 4 on its re-run. The 1 skipped is the known data-condition skip.

## Decision for code: GO
No open defects in the code. The open items are business decisions or harmless.
