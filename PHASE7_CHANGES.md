# Phase 7a: final UI, visual rebuild only (release/r1-phase7)

Branch `release/r1-phase7` in SCCI-Frontend, created from `release/r1-phase6b` (tag `p6b-done`). Commits are named
`P7a-<n>`. Visual only: no route, permission, API call, business rule or data change. Every existing button, field,
switch and function works as before (including the Phase 6b "Existing member" switch, "Save and add another" and the
"Historical entry" chip). The same file is kept in SCCI-Backend (its branch `release/r1-phase7` holds only this file).

## Progress / Remaining

All items P7a-1 to P7a-7 are done. Phase 7b is not started.

| Item | Commit | State |
|------|--------|-------|
| P7a-1 Theme tokens, fonts, glass, background, persistent theme | P7a-1 | Done (build + browser test) |
| P7a-2 Sidebar, logo states, collapse toggle, header buttons, favicon | P7a-2 | Done (build + browser test) |
| P7a-3 Dashboard shell: header, hero, folder tabs | P7a-3 | Done (build + browser test) |
| P7a-4 Dashboard Overview & KPIs | P7a-4 | Done (build + browser test) |
| P7a-5 Dashboard tabs 2 to 5 | P7a-5 | Done (build + browser test) |
| P7a-6 New Intake | P7a-6 | Done (build + browser test) |
| P7a-7 Full browser suite, light + dark check | P7a-7 | Done (see Tests) |

## Done

### P7a-1 Theme tokens, fonts, glass, background
- CSS variables for light and dark (`src/index.css`): brand Blue `#1B3E9C`, UI blue `#2563EB`, Cyan `#1BA3C6`,
  Green `#2F9E44`, Gold `#D9A021`, Danger `#C2362F`; dark background `#0F121B`. The shadcn tokens use the same palette.
- Fonts: Plus Jakarta Sans for headings, Inter for body (Google Fonts). `font-roboto` stays as an alias and now means Inter.
- Glass: `.glass`, `.glass-strong`, `.glass-panel`, `.glass-sidebar`, `.gradient-border`. The old solid card surfaces
  (`bg-white` / `dark:bg-[#0f1423]` …) become glass through CSS, so components did not need markup changes.
- Background: a soft layered mountain silhouette (inline SVG) over brand gradients, light and dark.
- The theme choice persists in `localStorage` (`scci_theme`); dark is the default on a first visit.

### P7a-2 Sidebar and header
- Logos from `public/brand/`: expanded = wide logo, collapsed = square S icon, picked by theme. Dark: inside a
  gradient-border box. Light: coloured logo, no box, tightly cropped and centred. Favicon = square icon.
- Sidebar: logo, Quick find (Ctrl+K), Dashboard, New Intake, Applications with sub-links Active Accounts [count] and
  Deactivated Accounts [count], Admin Settings pinned at the bottom, profile card. The counts come from the existing
  `GET /participants` list call (page size 1, `total` only), the same call the lists use.
- The pill tabs (Active | Deactivated) on the Applications list page were removed; the sidebar sub-links do this.
- Round edge toggle hides / shows the sidebar labels; the chevron rotates. Ctrl+B still works.
- Light / Dark toggle and Log out at the top right.

### P7a-3 Dashboard shell
- Hero banner (`hero-light.jpg` / `hero-dark.jpg`, art on the right, text on the left) behind the header and the tab strip.
- Header: date chip with Public holidays (opens the holiday calendar), Date-Range Audit Report (PDF / Word), refresh.
- Glassy folder tabs: colours cycle blue, cyan, green, gold; an icon tile per tab; the active tab joins the panel below;
  inactive tabs have a solid tinted background; edge arrows appear when the tabs overflow (hover scrolls, click jumps).

### P7a-4 Overview & KPIs
- 4 KPI cards in glass, brand icon tiles, no coloured top borders.
- Charts: intake-velocity line, retention wave (members by lifecycle status), sectors donut, active-vs-lapsed donut,
  scale bars. Each has a hover tooltip, a dashed crosshair (line / wave / bars) and click to filter (a segment, bar,
  series or legend entry isolates it in that chart; "Filtered: … ×" clears it). Filters are local to the chart.
- Primary administrative procedures, Awaiting decision counts + "Applications awaiting administrative decision" table,
  Purged accounts audit trail (read-only, no Delete record).

### P7a-5 Tabs 2 to 5
- Sectors & Enterprise Scale (cards, composition, scale bands, cross-tab), Wings & Gender Split (club cards, gender
  donuts, roster cards, Register Club Affiliate), Alerts & Renewals (renewal horizon, urgent action, age-out, 90-day
  register, Renew dues), Official Blank Templates (2 xlsx): glass panels and brand colours, same content.

### P7a-6 New Intake
- 3 forms (General Member, Corporate / Corporation, Association), 5 steps, wing chips in step 3, unchanged.
- Mode switch "New application | Existing member" at the top (Admin only, unchanged behaviour); in Existing mode
  step 4 is still the 5-field form.
- Right column: Eligibility checks (with the Admin override + reason and the Submit button on step 5), Fees on approval
  (entrance + annual fee from the fee schedule for the category and the current year; "Fee not configured" warning
  when none), Next after submit. In Existing mode the column explains the direct save instead.
- The applicant bar shows the request number (the SCCI-A code); the member number comes only at Board approval.
- Draft autosave (sessionStorage) and the derived, read-only values (for example age) are unchanged.

## Tests

- New: `e2e-phase4/phase7-ui.spec.js` (7 tests: P7a-1 to P7a-7): content and console errors in light and dark;
  screenshots only on failure.
- Changed selector only: `applications.spec.js` uses the sidebar sub-links instead of the removed pill tabs.
- Full suite on a fresh throwaway database: **57 passed** (`scci_p7_full_e2e`, 7.6 min; 50 earlier tests + 7 Phase 7 tests).
  Run: `E2E_DB_CONNECTION=<throwaway db> PW_CHANNEL=msedge npx playwright test`
- Build: `npm run build` passes (lint + vite).

## Known limits

- The four logo originals in `public/brand/` are named `*.jpg.jpg` (about 1.3 MB each). Phase 7 uses cropped and
  resized copies with the spec names (`scci-logo-light.jpg`, `scci-icon-dark.jpg`, …), plus `favicon-scci.png`,
  `apple-touch-scci.png`, `hero-light.jpg` and `hero-dark.jpg` (JPG copies of the design PNGs, about 90 KB each).
  The `*.jpg.jpg` originals are not committed. The older logo files in `public/` are kept, unused.
- Fonts load from Google Fonts; offline, the system font is used.
- Chart click-to-filter is visual and local to each chart (no route or list filter); the sector cross-tab cells keep
  their existing link to the filtered Applications list.
- The Fees-on-approval box reads the fee schedule only for an Admin (the settings endpoint is Admin only); other
  users see a text note. The year shown is the current year.
- Pages outside Release 1's Dashboard / New Intake / Applications get the new tokens, fonts and glass surfaces
  through the shared CSS, but were not redesigned one by one (Phase 7b).
- Backdrop blur needs a browser with `backdrop-filter` (Edge / Chrome / Safari); others show the translucent colour.
