# SCCI Release 1: reports redesign

> **Superseded on 2026-12-10 for migrations:** a production deploy now applies them automatically at start-up; no manual step. See `AUTO_MIGRATE_R1.md` (backend repository).

Branch `release/r1-final` (both repos). Tag `r1-reports-redesigned`. No PR was opened, nothing merged.

## What changed

Every report now uses one design system and one Print / Export dialog. Reports are built in the browser from the same API data the pages show; the backend has no report code.

| Req | Result |
|---|---|
| D | Shared PDF kit (`src/reports/core/pdfKit.js`): A4, 18 mm margins, brand palette, letterhead with the real logo, numbered sections, KPI cards, zebra tables, vector charts, footer "SCCI \| report \| Confidential" and "Page X of Y" on every page, "None recorded" for empty sections. The chamber name and contacts come from Settings only; unset items are left out. |
| H | One dialog (`ReportDialog`): options left, live preview of the real file right (pdf.js), PDF / Excel / Word, Colour or B&W, signature and seal options, remembered in localStorage. Print opens the previewed PDF; Download is the same bytes. Stale responses are ignored. `@media print` fallback hides the app chrome. |
| A | Dashboard report: 5 tabs (Overview & KPIs, Sectors & Enterprise Scale, Wings & Gender Split, Alerts & Renewals, Official Blank Templates), tab selection, one tab per page, PDF + Excel. |
| B | Participant dossier with section ticking, 35x45 mm photo, history logs. Replaces the old Data Sheet modal. |
| C | Applications list report: summary with charts + detail tables (PDF), Summary + Details (Excel). |
| G | Club / wing reports (Wing Directory and Dashboard Wings tab): PDF, Excel with a Summary and one Members sheet per club. |
| I | Black & white: greyscale only, hatching and patterns on charts, value labels, text plus outlined badges. |
| J | Signature and seal: names and titles always under the lines; digital image or blank space; seal image or blank circle with "Official seal"; no signatory gives two "Authorised signatory" lines. Dossier, dashboard and audit always carry it; club and applications only when "Include signature block" is ticked. PDF and Excel (Summary sheet). |
| L | Excel as an official document (below). |
| E1-E7 | Header overlap fixed; no placeholder contacts; seal no longer overlaps names; Request No. shown with Member No. beside it and `SCCI-APP` never shown; MSME "Small" with empty turnover (the old sheet read `annualTurnover`, the value is `annualTurnoverMillions`); audit labels "Deactivated during the period" and "Deactivated (position today)" plus the Clubs footnote; Title and Gender separate, Region only when set, no dangling " / ". |
| F | Dialogs follow the design system in light and dark. File names `SCCI_<ReportName>_<yyyy-mm-dd>.pdf/.xlsx/.doc`. |

A bug found while testing and fixed in this pass: the letterhead dropped the contact line when legal status and address were both set.

### Excel (L): chart decision

ExcelJS cannot write native chart parts, so the Summary chart is an **embedded chart picture** (not a native chart). It is drawn with the same theme as the PDF: brand colours, or in B&W greys with hatching/dots/cross patterns and a value label on every bar. It does not update when a cell is edited; the table beside it holds the live numbers. Everything else follows the approved sample: logo top-left, chamber lines from Settings, accent rule, title block, KPI cells, brand header row (dark grey in B&W), zebra rows, thin borders, frozen header, auto-filter, real dates and numbers, A4 landscape fit to one page wide, repeat header row, footer `SCCI | <report>` / `Page &P of &N` / `Confidential`, authorisation block on the Summary sheet.

The dossier is PDF only (Excel was optional in the brief and was not built).

## Design revision (after the owner's review)

1. **Charts.** Donut charts, rounded "pill" bars and coloured pastel KPI cards are gone from every report (PDF, Excel, preview). Each breakdown is now a plain Summary table (Measure | Count | % of total) with a thin total row; key figures are a strip (large dark number, small label, hairline separators, no backgrounds), also used by the dossier. A new dialog checkbox **Include charts** (default OFF, remembered) adds restrained charts: flat rectangular bars with thin axes, light grey gridlines and value labels at the bar ends (one brand blue; in B&W grey with hatching), or one simple line for the monthly trend; never donuts and at most 2 per report. Dashboard, Applications and Club reports and the Excel Summary sheets (chart picture omitted unless ticked). The dossier and audit keep their structure.
2. **Landscape lists.** Applications and Club reports are A4 landscape. Table column widths are now computed from the longest word in each column (font shrinks down to 6 pt only if needed), so no word is broken ("Anuradhapura", "Hambantota", "NeedsMoreInformation" stay whole); text wraps only at spaces; the header repeats on every page. Test `R1-10` checks every name, district, DS/GN, e-mail and number of the API list as a whole word in the PDF text layer.
3. **"Account" column.** It was the participant record's own active flag (what the Active / Deactivated tabs filter on), which is true for every draft or rejected application, so it always said "Active". It now shows Deactivated, Active (members) or **Not applicable** (no membership yet). The same value is used in Excel.
4. **Letterhead source.** The lines "Chartered Non-Profit Business Chamber under Companies Act No. 07 of 2007", "SCCI Secretariat, Chamber Building, Ratnapura, Sri Lanka", "+94 45 222 2345", "secretariat@saborachamber.lk", "https://saborachamber.lk" are **not in any code**. A case-insensitive grep of both repos (js, jsx, cs, json, html, md, sh, yml, without node_modules/bin/obj/dist) finds only: two form input placeholders (`coordinator@saborachamber.lk`, `academy@saborachamber.lk`) and one validation hint (`admin@saborachamber.lk`) in unrelated forms, tests that assert the absence of such strings, and one QA note. None is read by any report. They exist only in the design sample files, and in my review pack they were typed into Admin Settings > Chamber info of the throwaway DB. Test `R1-12` empties Chamber info and proves none of them (and no "Hotline:/Email:/Web:") appear in a PDF or Excel, then enters them in Settings and shows they appear.
5. **Review pack:** `review-pack-reports/` (not committed): dashboard, applications and club as PDF and Excel in Colour and B&W with charts off and on, plus dossier and audit PDFs (28 files). Page 1 and a detail page of every report type were rendered to PNG through Edge and looked at.

Bugs found on the way and fixed: the Excel chart label shortening looped forever on a long category label (page froze when charts were on); Excel export crashed with exactly one signatory (earlier).

## Packages and files added (all approved)

| Item | Version | Licence |
|---|---|---|
| exceljs | 4.4.0 | MIT |
| pdfjs-dist | 6.5.438 | Apache-2.0 |
| Plus Jakarta Sans 400/600/700 static TTF (about 30 kB each) | 5.3.1 (@fontsource, converted to TTF) | SIL OFL 1.1 |

Existing and unchanged: jspdf 4.2.1, jspdf-autotable 5.0.9 (MIT). Sinhala/Tamil support was dropped by decision: the data is English only.

## Bundle size (production build)

| | Main chunk | gzip |
|---|---|---|
| Before (`r1-final-verified`) | 2,902.71 kB | 803.17 kB |
| After | 2,527.82 kB | 681.89 kB |

Loaded only when a report dialog opens: ExcelJS 929.56 kB (256.44 gzip), pdf.js 442.59 kB (133.04 gzip) + worker 1,271.91 kB, three fonts, small report modules (each under 16 kB). jsPDF is still bundled in the main chunk because two older features (membership certificate, blank-form templates) import it statically; this is not new.

## Tests

* Backend `dotnet build Scci.slnx`: 0 errors. `dotnet test`: **341 passed, 0 failed**.
* Frontend `npm run build` (lint + vite): passes.
* New `e2e-phase4/reports-r1.spec.js`, 9 tests, **9 passed**: tab selection and one tab per page, API numbers in the PDF text, "Page X of Y" on every page, no Type 3 fonts (CID TrueType only), logo present, no placeholder text or SCCI-APP, B&W has only grey colour operands, a quick B&W then Colour switch keeps the Colour build, dossier ticked sections only with member/request numbers and dates in the text layer, signature/seal rules, letterhead only from Settings (empty and filled), Excel structure (sheets, logo on every sheet, frozen header, filter, typed dates, print setup, row count equals the API), club counts equal the dashboard analytics, dashboard Excel sheets and grey B&W fills, print stylesheet hides chrome.
* Existing specs updated for the removed UI (Data Sheet modal, Print / Export Excel buttons, audit dialog): `phase5-chamber`, `phase6-dashboard`, `phase7-ui`, `phase7b-ui`, `qa2-intake`, `qa2-dashboard`, both UI sweeps.
* Final full Playwright run (E2E_SEED=full, msedge, throwaway DB): **131 passed, 6 failed**. The six: two FIX-12 tests (the throwaway DB still held chamber details I had entered for report QA; they expect an empty chamber), two audit/dossier name checks (the letterhead prints the name in capitals; tests made case-insensitive), one test helper that did not recognise the Word notice, and **one real bug**: Excel export crashed when exactly one signatory was configured (fixed). After clearing the settings and fixing these, the five affected spec files were re-run: 30 passed, and the new reports spec 9 passed. **I did not repeat one more full 138-test run after those fixes.**

### Test results after the design revision

* `dotnet build`: 0 errors; `dotnet test`: 341 passed, 0 failed. `npm run build`: passes.
* `reports-r1.spec.js`: 13 tests (new: R1-10 landscape + whole words + Account, R1-11 charts off by default / max 2 / no donut, R1-12 empty Chamber info shows none of the sample letterhead lines, R1-13 Excel chart picture only when ticked), all passed.
* One full Playwright run (E2E_SEED=full, msedge) on the throwaway DB: 113 passed, 25 failed. Causes, none in report code: the throwaway DB still held the chamber details typed in for the review pack (FIX-12, 2 tests); the lab Vite server on port 5176 stopped partway, so every later spec failed on connection (22 tests). After clearing the settings and restarting Vite the same 6 spec files were re-run: **41 passed, 1 failed**. The one failure, `P8b-3c`, reads the seeded "Unpriced Association" application, which earlier runs on this same throwaway DB had already consumed (`pendingApplication` is null); it passed in the earlier full run on a fresher DB. I did not repeat the whole suite a second time.

## What could and could not be verified

* No LibreOffice or Excel is installed here, and no PDF renderer other than pdf.js. PDFs were rendered to PNG through pdf.js in Edge and looked at page by page for the dashboard, dossier (with photo, signatures, seal), applications, club and audit reports in colour and B&W. A B&W check was also done by operator scan (no non-grey colours).
* Excel files were checked by reading them back with ExcelJS (sheets, images, panes, filters, print setup, footers, types) and the embedded chart pictures were viewed. **I could not open them in Excel**, so the on-screen look of the sheets (row heights, merged KPI cells, image placement over cells) is not eyeballed. Please open one of each in Excel before sign-off.
* The in-app Excel preview is a plain data grid, not a styled render.
* The automated overlap check was done by eye on the rendered pages and by the kit's layout rules (keep-together, row-avoid page breaks); there is no separate overlap script.
* Playwright preview screenshots for light and dark were taken during development; the `qa-screenshots/` folder was not created or committed.

## Listed, not changed (E8)

1. **A Life Member with an Annual Subscription charge.** Both sources: the demo seeder gives every member with Role "Member" an AnnualFee bill (`Services/DemoSeeder.cs`, including the two seeded Life members), and the application logic (`ParticipantsController`, member billing step) adds an AnnualFee for any non-affiliate member without excluding the Life Member category; it uses the fee schedule amount for that category. So it can occur in real use unless the Life Member schedule is zero or billing is skipped.
2. **A wing enrolment date earlier than the membership join date.** This comes from the seed-demo data: `DemoSeeder` sets Life members' join date a few months ago and their LifeMember wing enrolment 30-60 months ago. Real application logic sets the enrolment date to today (or a user-entered date that `WingRules.DatesError` checks only against the exit date), so a user can still enter an earlier date.

Neither was changed.

## GO / NO-GO

* Reports: **GO** for the PR `release/r1-final` into `DEV_SD`, after someone opens one Excel file of each kind in Excel.
* Merge to `main` / production deploy: **NO-GO unchanged**: the EF migrations (15 new, 17 in total) are not applied by the deploy script (need `Database__MigrateOnStartup=true` or `docker compose ... run --rm api migrate`); production start-up needs secrets, a long JWT key, non-`*` CORS and AllowedHosts, and admin credentials; login rate limit is 15/min per IP; DEPLOYMENT.md is inconsistent about migrations. See `RELEASE_R1_DEPLOY_CHECKLIST.md` (backend repo), section 5a for the new report assets: nothing extra is needed on a Linux VPS container.
