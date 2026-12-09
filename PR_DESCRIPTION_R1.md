# R1: reports redesign (frontend)

One design system and one Print / Export dialog for all reports (dashboard 5 tabs, participant dossier, applications list, club/wing, date-range audit). PDF (jsPDF) with live pdf.js preview, Excel (ExcelJS) with logo, styles, frozen header, filters, print setup and typed data, Word kept for the audit report. Colour and Black & white, signature and seal options, chamber details from Settings only, English-only static Plus Jakarta Sans fonts.

* New packages: exceljs 4.4.0 (MIT), pdfjs-dist 6.5.438 (Apache-2.0); fonts OFL. All lazy-loaded when the dialog opens; main chunk 2,902.71 kB -> 2,527.82 kB.
* Removed: the old Data Sheet modal, the browser Print and quick Export Excel on the Applications page, the old executive report dialog.
* Excel summary charts are embedded pictures, not native charts.
* Tests: backend 341 passed; new `reports-r1.spec.js` 9 passed; full Playwright 131 passed, 6 failed before fixes (causes in `REPORTS_REDESIGN_R1.md`), affected specs re-run green.
* Not verified: opening the Excel files in Excel (not installed here).
* Details, E8 findings and GO/NO-GO: `REPORTS_REDESIGN_R1.md`.

## Security review and data hygiene (added after `r1-reports-redesigned`)

* **Security review done** (`SECURITY_REVIEW_R1.md` backend, `SECURITY_REVIEW_R1_FRONTEND.md` frontend; tag `r1-security-reviewed`): 0 Critical, 0 High; 9 Medium and 11 Low fixed; remaining items listed as OPEN with recommendations. Production data hygiene check: `PRODUCTION_DATA_HYGIENE_R1.md`.
* **14 new migrations** (`main` has 2, the release has 16; the last is `SecurityEvents`, an additive audit table). Production does not apply them by itself: use `docker compose ... run --rm api migrate` or `Database__MigrateOnStartup=true` (see the deploy checklist, section 2).
* **Everybody is signed out once at release** (tokens now carry a password stamp; old tokens get 401 and the app returns to the sign-in page).
* **Set `Jwt__ExpireMinutes=480`** (8-hour sessions) in the server `.env`.
* `SCCI_ALLOW_DEFAULT_ADMIN` no longer works in Production; the first admin comes only from `SCCI_ADMIN_USER` / `SCCI_ADMIN_PASSWORD`.
