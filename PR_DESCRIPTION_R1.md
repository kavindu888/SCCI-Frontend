# R1: reports redesign (frontend)

One design system and one Print / Export dialog for all reports (dashboard 5 tabs, participant dossier, applications list, club/wing, date-range audit). PDF (jsPDF) with live pdf.js preview, Excel (ExcelJS) with logo, styles, frozen header, filters, print setup and typed data, Word kept for the audit report. Colour and Black & white, signature and seal options, chamber details from Settings only, English-only static Plus Jakarta Sans fonts.

* New packages: exceljs 4.4.0 (MIT), pdfjs-dist 6.5.438 (Apache-2.0); fonts OFL. All lazy-loaded when the dialog opens; main chunk 2,902.71 kB -> 2,527.82 kB.
* Removed: the old Data Sheet modal, the browser Print and quick Export Excel on the Applications page, the old executive report dialog.
* Excel summary charts are embedded pictures, not native charts.
* Tests: backend 341 passed; new `reports-r1.spec.js` 9 passed; full Playwright 131 passed, 6 failed before fixes (causes in `REPORTS_REDESIGN_R1.md`), affected specs re-run green.
* Not verified: opening the Excel files in Excel (not installed here).
* Details, E8 findings and GO/NO-GO: `REPORTS_REDESIGN_R1.md`.
