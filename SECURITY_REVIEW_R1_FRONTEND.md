# SCCI Release 1: security review, frontend part (SEC-R1)

Branch `release/r1-final`, tag `r1-security-reviewed`. The full review (all eleven checklist areas, the endpoint table, the OPEN items
and the list for the server team) is `SECURITY_REVIEW_R1.md` in the **backend** repository. This file is the browser side only.
No secret value appears here.

| # | Item | Status | Sev. | Evidence | Change / test |
|---|---|---|---|---|---|
| F-1 | Security headers on the frontend host | FIXED | Medium | None were set. Reference values (`vercel.json`; set them in the VPS web server): `Content-Security-Policy` (own scripts only, no inline script, no `eval`; styles `self` + inline + Google Fonts; images `self`/`data:`/`blob:`; `connect-src 'self' https:`; `worker-src 'self' blob:`; `object-src 'none'`; `frame-ancestors 'none'`; `base-uri`/`form-action` `self`), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Strict-Transport-Security`; long cache for hashed `/assets/*`, `no-store` for `index.html`. | `e2e-phase4/security-csp.spec.js` (built app + the same headers via `vite preview`: login, list, report dialog PDF + Excel, no violation; an injected inline script does not run) |
| F-2 | CSP needed `unsafe-eval` | FIXED | Low | The CSP test caught a violation from zod's `Function('')` feature probe. Fixed with zod `jitless` mode (`src/zodConfig.js`, imported first in `main.jsx`) and `isEvalSupported: false` for pdf.js, instead of weakening the policy. | `security-csp.spec.js` |
| F-3 | Token stored under seven keys | FIXED | Low | The sign-in page copied the token to `scci_membership_token`, `token`, `authToken`, `access_token`, `accessToken`, `scci_token` and `sessionStorage.token`; only the first is read. Now one key (`LoginPage.jsx`). | `security-r1.spec.js` SEC-5 |
| F-4 | Token in `localStorage` | OPEN | Medium | Readable by any script on the page. Mitigations: strict CSP, no third-party scripts, no `dangerouslySetInnerHTML` / `innerHTML` / `eval` anywhere in `src/`, short exposure after logout. Recommended later: httpOnly Secure SameSite cookie + CSRF header (needs a shared parent domain for site and API). | O-2 (backend report) |
| F-5 | Personal data in browser storage after logout | FIXED | Low | `scci_recent_applications` (applicant names) and the intake form copy (`sessionStorage`) survived logout. `clearToken()` removes them (`src/lib/auth.js`). | SEC-5 |
| F-6 | Uploaded file shown or downloaded with a caller-declared type | FIXED | Medium | The preview and download built `blob:` URLs with the type written in the stored data URL (a `text/html` declaration would run in the site's origin). Only PDF/PNG/JPG/WebP are shown or downloaded as such now; anything else is `application/octet-stream` (`DocumentPreviewModal.jsx`, `documentFiles.js`). The server now also refuses such uploads (backend report, 4.2). | `SecurityUploadTests` (backend) |
| F-7 | Excel formula injection | PASS | - | Cell text is written as string cells by ExcelJS (never a formula object). | SEC-1: five payloads as participant names; the `.xlsx` XML has no `<f>` element and the cells are String typed |
| F-8 | XSS | PASS | - | No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, `document.write` in `src/`; React escapes text. | SEC-2: three payloads as names, shown literally, nothing runs |
| F-9 | Console logging | PASS | - | No `console.log/debug/info` in `src/`; two `console.error` calls (missing build variable, failed blob conversion) carry no data. | existing `expectNoConsoleErrors` |
| F-10 | Source maps, debug routes | PASS | - | `npm run build` writes no `.map` files; no debug route. `report-lab.html` and `src/reports/dev/` are untracked developer files, not in `dist/`. | - |
| F-11 | External scripts / fonts / CDNs | OPEN | Low | None except Google Fonts (CSS + font files) in `index.html`; allowed in the CSP. Self-hosting Inter and Plus Jakarta Sans (OFL) removes the last third party. | O-8 |
| F-12 | Blob URLs and storage in the report dialogs | PASS | - | Download revokes after 2 s, print frame and URL after 60 s; only the report options (no data) are remembered. | existing `reports-r1.spec.js` |
| F-13 | Report exports not visible to the server | FIXED | Medium | The dialog now tells `POST /audit/export` (report, format, action) on download and print; fire-and-forget. | backend `SecurityTokenTests.A_report_export_is_written...` |
| F-14 | Open redirect | PASS | - | The post-sign-in target is `location.state.from.pathname` (router state, not a URL parameter). | - |
| F-15 | Dependencies | FIXED (part) / OPEN | see backend report 7 | `npm audit --omit=dev`: 18 (1 critical, 9 high, 8 moderate) -> 9 (0 critical, 3 high, 6 moderate). Fixed: dompurify, follow-redirects, seroval (critical), zod, postcss-selector-parser, source-map-js (lock file only); removed the unused `xlsx`. Left: `react-router` 6 (major upgrade; not reachable in this client-side app), ExcelJS transitive (fix = downgrade; only matters when reading untrusted files). | fresh clone: `npm ci`, `npm run build` |

**Tests added:** `e2e-phase4/security-r1.spec.js` (5 tests) and `e2e-phase4/security-csp.spec.js` (1 test, run with `E2E_CSP=1` against the built app; it skips in
the normal full run). How to run the CSP test: `npm run build`, `DEMO_API_TARGET=http://localhost:5100 npx vite preview --port 5176`, then
`E2E_CSP=1 E2E_BASE_URL=http://localhost:5176 npx playwright test security-csp`.

Run results: see "Test results" in the backend `SECURITY_REVIEW_R1.md`.
