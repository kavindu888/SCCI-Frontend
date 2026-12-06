# Phase 7 (7a + 7b): final UI, visual rebuild only (release/r1-phase7)

Branch `release/r1-phase7` in SCCI-Frontend, created from `release/r1-phase6b` (tag `p6b-done`). Commits are named
`P7a-<n>` and `P7b-<n>`. Tags: `p7a-done` (part 1), `p7-done` (part 2, end of Phase 7). Visual only: no route, permission, API call, business rule or data change. Every existing button, field,
switch and function works as before (including the Phase 6b "Existing member" switch, "Save and add another" and the
"Historical entry" chip). The same file is kept in SCCI-Backend (its branch `release/r1-phase7` holds only this file).

## Progress / Remaining

All items P7a-1 to P7a-7 and P7b-1 to P7b-6 are done. Nothing remains in Phase 7.

| Item | Commit | State |
|------|--------|-------|
| P7a-1 Theme tokens, fonts, glass, background, persistent theme | P7a-1 | Done (build + browser test) |
| P7a-2 Sidebar, logo states, collapse toggle, header buttons, favicon | P7a-2 | Done (build + browser test) |
| P7a-3 Dashboard shell: header, hero, folder tabs | P7a-3 | Done (build + browser test) |
| P7a-4 Dashboard Overview & KPIs | P7a-4 | Done (build + browser test) |
| P7a-5 Dashboard tabs 2 to 5 | P7a-5 | Done (build + browser test) |
| P7a-6 New Intake | P7a-6 | Done (build + browser test) |
| P7a-7 Full browser suite, light + dark check | P7a-7 | Done (see Tests) |
| P7b-1 Applications list | P7b-1 | Done (build + browser test) |
| P7b-2 Participant detail | P7b-2 | Done (build + browser test) |
| P7b-2b Phase 6b screens (membership details, change history, billing & ledger) | P7b-2b | Done (build + browser test) |
| P7b-3 Admin Settings shell | P7b-3 | Done (build + browser test) |
| P7b-4 Admin Settings tab contents | P7b-4 | Done (build + browser test) |
| P7b-5 Login, dialogs, toasts, empty / error / loading states | P7b-5 | Done (build + browser test) |
| P7b-6 Full check, light + dark walkthrough | P7b-6 | Done (see Tests) |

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

### P7b-1 Applications
- Header "Active Accounts" / "Deactivated Accounts" (switched from the sidebar sub-links) as a glass banner.
- Quick registration buttons (Register General Member / Corporate / Association) in the Active view only.
- Glass toolbar: search, Standing filter, Filters panel (glass drawer), Print, green Export Excel split button.
- Rows: coloured type line on the left edge (Individual blue, Association green, others cyan), district / wing
  chips, SCCI-A or SCCI-M code / NIC / phone / email, status pill, "Historical entry" chip, Open.

### P7b-2 Participant detail
- Same tabs and actions (Individual and Organisation sets). Header shows "Request No. SCCI-A…" until Board approval,
  "Member No. SCCI-M…" after, plus "Old number" when set. Banners are glass with a coloured edge.
- Approval timeline (Committee then Board, on the application page) in brand colours; eligibility checks, billing,
  decision and lifecycle actions unchanged. Radix tabs are glassy with a brand-gradient active tab.

### P7b-2b Phase 6b screens
- Membership details panel, edit form (with reason) and Change history list in glass with gold / cyan accents.
- Billing & Ledger: gold "+ Historical payment" button and "Historical" marks; glass historical payment form.

### P7b-3 Admin Settings shell
- Dashboard-style hero banner ("System Governance") and 8 glassy folder tabs (blue, cyan, green, gold cycle, icon
  tile per tab, edge arrows), content in the joined folder panel. The left sub-navigation was replaced by the tabs.

### P7b-4 Admin Settings contents
- Brand buttons, glass surfaces and borders on all 8 tabs (profile, security with the existing strength meter and
  checklist, chamber info, signatures and seal, fee matrix, scale thresholds, policies, users).
- Policies: sticky pill navigation (Membership, Membership lifecycle, Youth Club, Dashboard alerts, Lifecycle run &
  maintenance) that scrolls to each existing section.

### P7b-5 Login and shared states
- Login follows the saved light / dark theme (before, it forced dark). Dark: the video background with a dark glass
  card; light: the light hero image with a light glass card. Brand blue / cyan instead of neon cyan; the same fields,
  labels, validation, sign-in transition and developer token form.
- Dialogs: brand glass with a blue top edge (light + dark). Toasts: glass with green (success) / red (error) edge.
  Skeletons: brand shimmer (reduced motion respected). Error and empty states: glass with a red edge / brand icon tile.

### P7b-6 Full check
- Build, the full browser suite, and a walkthrough test (Dashboard, New Intake, Applications, participant detail,
  Admin Settings) in light and dark: content + no console errors.

## Tests

- New: `e2e-phase4/phase7-ui.spec.js` (7 tests: P7a-1 to P7a-7): content and console errors in light and dark;
  screenshots only on failure.
- Changed selector only: `applications.spec.js` uses the sidebar sub-links instead of the removed pill tabs.
- Full suite on a fresh throwaway database: **57 passed** (`scci_p7_full_e2e`, 7.6 min; 50 earlier tests + 7 Phase 7 tests).
  Run: `E2E_DB_CONNECTION=<throwaway db> PW_CHANNEL=msedge npx playwright test`
- Build: `npm run build` passes (lint + vite).
- Phase 7b: `e2e-phase4/phase7b-ui.spec.js` (P7b-1 to P7b-6, 8 tests), light and dark, content + console errors.
  Full suite on a fresh throwaway database (`scci_p7b_full_e2e`): **65 passed** (7.2 min; 57 earlier tests + 8 Phase 7b tests).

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
- Pages outside the Release 1 screens covered here get the new tokens, fonts and glass surfaces through the shared
  CSS, but were not redesigned one by one.
- P7b-1: the Filters panel has no "category" or "date range" field (it has Entity Classification, Membership & Account
  Status, Wings & Clubs, Sector & Scale, Gender, Geography). None were added (that would be a new function).
- P7b-2: the participant detail Applications tab is a table; the approval timeline is on the application page.
  "Edit membership details" and the historical payment form stay inline forms, not dialogs.
- P7b-4: the fee matrix lists the configured schedules, not 11 fixed category rows with "Not configured". The Policies
  tab has no "Eligibility & documents" or "Master lists" section and no DB backup area; the pills cover the existing
  sections. Change history is per settings section. Pills scroll; all sections stay on the page.
- P7b-5: the login page has no theme toggle of its own; it uses the theme saved in the app (dark on a first visit).
- Backdrop blur needs a browser with `backdrop-filter` (Edge / Chrome / Safari); others show the translucent colour.

## Phase 7c: design fidelity pass (release/r1-phase7, tag `p7c-done`)

Visual only. Full suite: 65 passed (63 first run + the 2 Phase 7a tests whose assertions were updated for the removed procedures section and the PNG, no-box logo). Compared with the owner boards in `design-refs/` (board10 to board15) at 1440 px, light and dark.

| Item | Commit | What changed |
|------|--------|--------------|
| P7c-1 Sidebar | P7c-1/5/6 | Full-height flush panel with a right border (not floating), plain idle icons, blue active block with a left edge bar, Applications group with a blue guide line and Active / Deactivated sub-links (grey count pills, dark-blue pill when selected), Admin Settings and profile card at the bottom, round edge toggle. Header buttons are rounded rectangles "Dark Mode" / "Light Mode" and "Log out". |
| P7c-2 Logos | P7c-2 | Transparent PNGs `scci-logo-{light,dark}.png` and `scci-icon-{light,dark}.png` in `public/brand/` (background removed from the originals with smooth edges). Used directly on the sidebar, no box, in both themes. Icon when collapsed. Originals untouched. |
| P7c-3 | P7c-3 | "System Active / version" chip removed from Admin Settings. Header shows a quiet green dot + "System online". |
| P7c-4 | P7c-4 | "Primary administrative procedures" (3 cards) removed from Dashboard Overview. |
| P7c-5 Dark colours | P7c-1/5/6 | Deep navy (`--app-bg` #0A0E19), calm shadows, no glow, no gradient text (greeting is solid blue), solid blue instead of blue-to-cyan gradients on buttons and tiles. |
| P7c-6 Chips | P7c-1/5/6 | Standing, account state and the other pastel Tailwind chip colours are remapped to small tinted pills in the logo colours (green, gold, cyan, blue, danger), light and dark (generated rules at the end of `index.css`). Pills have no icons at small size. |
| P7c-7 New Intake | P7c-7/8 | Left column: "Intake steps" card (vertical, progress bar and %) with Eligibility checks, Fees on approval and Next after submit under it; form on the right. Mode switch kept at the top (Admin). |
| P7c-8 Applications | P7c-7/8 | Plain board header (eyebrow, big title, subtitle), quick registration buttons under it. Rows keep the left type line and Open button. |

### Design fidelity: remaining differences from the boards

- Dashboard: data differs from the boards (real data). The boards' chart set is the same; chart labels and the donut legend show real values. KPI card wording follows the existing app text.
- New Intake: the category tabs (Register General Member / Corporate / Association) sit inside the form card, not above the stepper as on the boards; the form fields are the existing step 1 form (title, NIC, etc.), not the board's reduced sample layout. The board's step-1 category chips are in step 4 in the app.
- Applications: rows still show a small initials / photo avatar (a Phase 5 test depends on it); the board has none. The Pending-deactivation box and pager appear when data needs them.
- Sidebar in a full-page screenshot ends at the viewport height (it is fixed); in the browser it is full height.
- Chip colours elsewhere (forms, modals) are remapped by CSS, not restyled one by one.
- The Admin Settings hero and tabs were not re-checked against a board (none supplied).

## Phase 7d: Applications rows + chips fidelity (release/r1-phase7, tag `p7d-done`)

Visual only. Compared with `design-refs/board14` (light) and `board15` (dark) at 1440 px. No route, API, permission or data change.

### Progress / Remaining

All items done (P7d-1 to P7d-5). Nothing remains in Phase 7d.

| Item | Commit | What changed |
|------|--------|--------------|
| P7d-1 Rows | P7d-1/2/2b | Initials avatar removed from Applications rows (photos stay on the participant detail). Line 1: name (bold) + chips. Line 2: coloured type text, code, NIC, phone, email (dots). Right: status pill + Open. Test `phase5-documents` (row avatar) now checks there is none and that the photo shows on the detail page. |
| P7d-2 / 2b Shared chip | P7d-1/2/2b | `src/components/common/Chip.jsx`: `Chip`, `DistrictChip`, `WingChip`, `StatusPill`. Pill shape, thin border, tinted fill, logo palette, light + dark. Icons (lucide, 12 px, stroke 2, text colour) are chosen only inside this file: MapPin district, Sprout Youth Business Club, Award Life Member, UserRound Women's Wing, Accessibility Differently-Abled Network, BadgeCheck Member #, Clock In review, Info Pending info, ShieldCheck Recommended, Users Club Affiliate, Contact Directory Contact, TriangleAlert Overdue, History Historical entry. Text format with the middle dot: "Application · In review", "Application · Pending info", "Application · Recommended", "Member #SCCI-M-… · Overdue". |
| P7d-3 Everywhere | P7d-3 | Shared chips on Applications rows, participant detail (header numbers, standing / account state, eligibility, generation and affiliate tags, banners), Dashboard (awaiting decision, purged accounts), Admin Settings, `StatusBadge` (tables). The global chip CSS (P7c-6 generated block in `index.css`) and `badgeClass` were removed. |
| P7d-4 List details | P7d-4 | Open button (rounded, bold), row hover, separators, footer "Showing N of N" inside the list card (pager arrows only when there is more than one page). Wing label "Women's Wing". |
| P7d-5 Check | this commit | See below. |

### Tests (P7d-5)

- Build: `npm run build` passes (lint + vite).
- Full browser suite on a fresh throwaway database (`scci_p7d_full_e2e`): see the result line at the end of this section.

### Design fidelity: Applications, remaining differences from board14 / board15

- The rows keep the 4 px coloured type line on the left edge (Phase 7b/7c, covered by a Phase 7b test); the boards show none.
- Real data: the list shows demo records, the "Pending deactivation" box (when data needs it) and no "Sample data" tag.
- The standing sub-line shows the app's existing text (for example "Application Under Review (Committee Approved)"); the boards show shortened sample text.
- Draft applications show "Application · Draft" (the boards have no draft example).
- The Dashboard "renewal register" and other places that use hand-written pastel Tailwind chips that were not converted (forms, modals, Wing Directory, Billing tab) now show the plain Tailwind colours, since the global mapping is gone. They are not on the boards. Convert them to `Chip` if they are to be restyled.
- `board14-marked.png` was not in `design-refs/`; the marked screenshot sent in the chat was used.
- Full suite on a fresh throwaway database (`scci_p7d_full_e2e`): **65 passed** (9.6 min). No regressions.
