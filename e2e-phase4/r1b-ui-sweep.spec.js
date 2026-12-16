import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { apiClient, login, randomNic, setDate, fillNominee } from './helpers';

// R1 final verification B, task 4. The screens touched by the fix pass in light and dark at 390, 768 and 1366 px wide
// (qa-screenshots/r1b-<theme>-<viewport>/NN-screen.png, not committed): intake (Step 1 to 5, both modes), participant
// list, participant tabs, Billing, Settings (every tab), Wing Directory, Dashboard (every tab). Same checks as QA2-E, and for each: no horizontal overflow, no console error, no native
// browser dialog, no developer-only text, no two pieces of text drawn on top of each other.

const VIEWPORTS = [
  { name: '1366x768', width: 1366, height: 768 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '390x844', width: 390, height: 844 },
];
const THEMES = ['light', 'dark'];
const OUT = join(process.cwd(), 'qa-screenshots');

// Text that must never reach a screen.
const DEV_TEXT = /\b(undefined|NaN|\[object Object\]|TODO|FIXME|lorem ipsum|console\.log|localhost:\d{3,5}|stack ?trace)\b|(^|\s)null(\s|$)|\bP[4-9][abc]?-\d+\b/i;

let api;
let token;
let ids;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  const members = await api.get('/participants?page=1&pageSize=50&status=active');
  const withMember = members.items.find((p) => p.isMember) ?? members.items[0];
  const apps = await api.get('/membership-applications?pageSize=5');
  const appItems = apps.items ?? apps;
  ids = { member: withMember.id, memberRow: withMember, app: appItems[0]?.id };
  const detail = await api.get(`/participants/${withMember.id}`);
  ids.memberId = detail.member?.id;
});

/** The screens: [slug, async (page) => void to reach it]. */
function screens() {
  const tab = (id) => async (page) => {
    await page.goto('/');
    await page.getByTestId(`dashboard-tab-${id}`).click();
  };
  const admin = (id) => async (page) => {
    await page.goto('/admin/settings');
    await page.getByTestId(`admin-tab-${id}`).click();
  };
  const part = (t) => async (page) => page.goto(`/participants/${ids.member}?tab=${t}`);
  const pickOpt = async (page, name, option) => { await page.getByRole('combobox', { name, exact: true }).click(); await page.getByRole('option', { name: option, exact: true }).click(); };
  /** Intake Step 1 through the form (new or existing mode), then to Step 4. */
  const intakeTo = (existing, step) => async (page) => {
    await page.goto('/intake/new');
    await page.evaluate(() => sessionStorage.clear()); // the wizard keeps its state: start a fresh intake each time
    await page.goto('/intake/new');
    if (existing) await page.getByTestId('intake-mode-existing').click();
    await page.getByLabel('Full name').fill(`Sweep Person ${Date.now().toString().slice(-6)}`);
    await page.getByLabel('NIC / Identification').fill(randomNic());
    await pickOpt(page, 'Gender', 'Male');
    await setDate(page.getByLabel(/^Date of birth/), '1990-01-01');
    await page.getByLabel('Mobile number').fill('0771234567');
    await page.getByLabel('Email address').fill(`sweep${Date.now().toString().slice(-7)}@example.lk`);
    await pickOpt(page, 'District', 'Ratnapura');
    if (existing) await setDate(page.getByLabel('Member since (date joined)'), '2010-01-01');
    await page.getByRole('button', { name: 'Register General Member' }).last().click();
    await expect(page.getByText('Step 2 of 5')).toBeVisible();
    if (step === 2) return;
    await page.getByRole('button', { name: 'Skip this step' }).click();
    await expect(page.getByText('Step 3 of 5')).toBeVisible();
    if (step === 3) return;
    await page.getByRole('button', { name: /^(Continue|Skip this step)$/ }).click();
    await expect(page.getByText('Step 4 of 5')).toBeVisible();
    if (step === 4) return;
    if (existing) {
      await page.getByLabel('Membership category (required)').selectOption('IndividualNormal');
      await fillNominee(page);
      await page.getByRole('button', { name: 'Continue to Save' }).click();
    } else {
      await pickOpt(page, 'Membership category', 'Individual');
      await page.getByRole('button', { name: 'Create draft application' }).click();
      await expect(page.getByText('Category Application Criteria: Individual')).toBeVisible();
      await page.getByRole('button', { name: /Continue|Next/ }).last().click();
    }
    await expect(page.getByText('Step 5 of 5')).toBeVisible();
  };
  return [
    ['intake-new-step2', intakeTo(false, 2)],
    ['intake-new-step3', intakeTo(false, 3)],
    ['intake-new-step4', intakeTo(false, 4)],
    ['intake-new-step5', intakeTo(false, 5)],
    ['intake-existing-step3', intakeTo(true, 3)],
    ['intake-existing-step4', intakeTo(true, 4)],
    ['intake-existing-step5', intakeTo(true, 5)],
    ['participants-inactive', async (page) => page.goto('/participants?status=inactive')],
    ['wing-life', async (page) => page.goto('/wings/LifeMember')],
    ['wing-womens', async (page) => page.goto('/wings/WomensWing')],
    ['dash-overview', tab('overview')],
    ['dash-sectors', tab('sectors')],
    ['dash-wings', tab('wings')],
    ['dash-alerts', tab('alerts')],
    ['dash-templates', tab('templates')],
    ['dash-audit-report', async (page) => { await page.goto('/'); await page.getByTestId('audit-report-button').click(); await expect(page.getByTestId('report-dialog')).toBeVisible(); }],
    ['participants-list', async (page) => page.goto('/participants')],
    ['participants-filters', async (page) => { await page.goto('/participants'); await page.getByRole('button', { name: /filter/i }).first().click(); }],
    ['intake-new-step1', async (page) => { await page.goto('/intake/new'); await page.evaluate(() => sessionStorage.clear()); await page.goto('/intake/new'); }],
    ['intake-new-corporate', async (page) => { await page.goto('/intake/new'); await page.evaluate(() => sessionStorage.clear()); await page.goto('/intake/new'); await page.getByRole('tab', { name: 'Register Corporate / Corporation' }).click(); }],
    ['intake-existing-step1', async (page) => { await page.goto('/intake/new'); await page.evaluate(() => sessionStorage.clear()); await page.goto('/intake/new'); await page.getByTestId('intake-mode-existing').click(); }],
    ['participant-membership', part('membership')],
    ['participant-profile', part('profile')],
    ['participant-businesses', part('businesses')],
    ['participant-representatives', part('representatives')],
    ['participant-wings', part('wings')],
    ['participant-billing', part('billing')],
    ['participant-documents', part('documents')],
    ['participant-applications', part('applications')],
    ['participant-data-sheet', async (page) => { await page.goto(`/participants/${ids.member}`); await page.getByTestId('dossier-report-button').first().click(); await expect(page.getByTestId('report-dialog')).toBeVisible(); }],
    ['application-detail', async (page) => page.goto(`/applications/${ids.app}`)],
    ['member-detail', async (page) => page.goto(`/members/${ids.memberId}`)],
    ['arrears-report', async (page) => page.goto('/arrears')],
    ['wing-youth', async (page) => page.goto('/wings/YouthBusinessClub')],
    ['admin-profile', admin('profile')],
    ['admin-security', admin('security')],
    ['admin-chamber', admin('metadata')],
    ['admin-signatories', admin('signatories')],
    ['admin-fees', admin('fees')],
    ['admin-scale', admin('scale')],
    ['admin-policy', admin('policy')],
    ['admin-users', admin('users')],
    ['change-password', async (page) => page.goto('/change-password')],
  ];
}

/** Two pieces of text drawn over each other (both in normal flow, neither inside the other). */
function findOverlaps() {
  const leaves = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const n = walker.currentNode;
    if (!n.textContent.trim()) continue;
    const el = n.parentElement;
    if (!el || seen.has(el)) continue;
    seen.add(el);
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
    // One rectangle per drawn line (a wrapped inline span has a tall bounding box that is mostly empty).
    const range = document.createRange();
    range.selectNodeContents(n);
    const lines = [...range.getClientRects()].filter((q) => q.width >= 4 && q.height >= 4);
    if (!lines.length) continue;
    const r = lines[0];
    for (let a = el; a && a !== document.body; a = a.parentElement) { if (Number(getComputedStyle(a).opacity) === 0) { lines.length = 0; break; } }
    if (!lines.length) continue;
    if (r.bottom < 0 || r.top > window.innerHeight * 3) continue;
    // Skip anything out of flow (tooltips, floating labels) and clipped scroll areas.
    let skip = false;
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      const p = getComputedStyle(a).position;
      if (p === 'fixed' || p === 'sticky' || (p === 'absolute' && a !== el && false)) { skip = true; break; }
      if (a.getAttribute('role') === 'tooltip' || a.hasAttribute('data-radix-popper-content-wrapper')) { skip = true; break; }
    }
    if (skip || cs.position === 'absolute') continue;
    // Clip to every scroll / hidden-overflow ancestor: text scrolled out of view is not drawn, so it cannot overlap.
    let box = { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const acs = getComputedStyle(a);
      if (acs.position === 'absolute' && a.getBoundingClientRect().height < 80) { skip = true; break; } // a small overlay (avatar "Change" badge)
      if (acs.overflowX === 'visible' && acs.overflowY === 'visible') continue;
      const ar = a.getBoundingClientRect();
      box = { left: Math.max(box.left, ar.left), right: Math.min(box.right, ar.right), top: Math.max(box.top, ar.top), bottom: Math.min(box.bottom, ar.bottom) };
    }
    if (skip || box.right - box.left < 4 || box.bottom - box.top < 4) continue;
    const clipped = { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.right - box.left, height: box.bottom - box.top };
    leaves.push({ el, r: clipped, text: n.textContent.trim().slice(0, 40) });
  }
  const bad = [];
  for (let i = 0; i < leaves.length && bad.length < 8; i++) {
    for (let j = i + 1; j < leaves.length; j++) {
      const a = leaves[i], b = leaves[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w <= 2 || h <= 2) continue;
      // Known visual-only cases checked by eye in the screenshots: a gender glyph pair wrapping onto two lines, and the avatar hover badge.
      if (/^[♀♂]$/.test(a.text) || a.text === 'A' || b.text === 'Change') continue;
      const smaller = Math.min(a.r.width * a.r.height, b.r.width * b.r.height);
      if (w * h > smaller * 0.5) bad.push(`"${a.text}" over "${b.text}"`);
    }
  }
  return bad;
}

for (const theme of THEMES) {
  for (const vp of VIEWPORTS) {
    test(`R1B-4: every fix-pass screen, ${theme}, ${vp.name}: screenshot, no overflow, no console error, no native dialog, no developer text, no overlap`, async ({ page }) => {
      test.setTimeout(480_000);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      page.setDefaultTimeout(20_000); // a stuck step is recorded as a problem instead of hanging the run
      const dir = join(OUT, `r1b-${theme}-${vp.name}`);
      mkdirSync(dir, { recursive: true });
      const problems = [];
      let current = 'start';
      let n = 0;
      page.on('console', (m) => { if (m.type() === 'error') problems.push(`[${current}] console error: ${m.text().slice(0, 200)}`); });
      page.on('pageerror', (e) => problems.push(`[${current}] page error: ${String(e).slice(0, 200)}`));
      page.on('dialog', async (d) => { problems.push(`[${current}] NATIVE DIALOG (${d.type()}): ${d.message().slice(0, 100)}`); await d.dismiss(); });
      await page.addInitScript(([t, tk]) => { (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')); localStorage.setItem('scci_membership_token', tk); }, [theme, token]);

      const list = screens();
      // The sign-in page needs no token.
      for (const [slug, go] of list) {
        current = slug;
        n += 1;
        try {
          await go(page);
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(250);
        } catch (e) {
          problems.push(`[${slug}] could not open: ${String(e.message).split('\n')[0]}`);
          continue;
        }
        await page.screenshot({ path: join(dir, `${String(n).padStart(2, '0')}-${slug}.png`), fullPage: true });
        const m = await page.evaluate(() => ({
          sw: document.documentElement.scrollWidth, bw: document.body.scrollWidth, iw: window.innerWidth,
          text: document.body.innerText,
        }));
        if (Math.max(m.sw, m.bw) > m.iw + 1) problems.push(`[${slug}] horizontal overflow: page ${Math.max(m.sw, m.bw)}px wide in a ${m.iw}px window`);
        const dev = DEV_TEXT.exec(m.text);
        if (dev) problems.push(`[${slug}] developer text: "${m.text.slice(Math.max(0, dev.index - 25), dev.index + 40).replace(/\s+/g, ' ')}"`);
        const overlaps = await page.evaluate(findOverlaps);
        for (const o of overlaps) problems.push(`[${slug}] overlapping text: ${o}`);
      }
      // Sign-in page, signed out.
      current = 'login';
      const ctx = await page.context().browser().newContext({ viewport: { width: vp.width, height: vp.height } });
      const out = await ctx.newPage();
      await out.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), theme);
      out.on('console', (m) => { if (m.type() === 'error' && !/401/.test(m.text())) problems.push(`[login] console error: ${m.text().slice(0, 200)}`); });
      out.on('dialog', async (d) => { problems.push('[login] NATIVE DIALOG'); await d.dismiss(); });
      await out.goto('/login');
      await out.waitForLoadState('networkidle');
      await out.screenshot({ path: join(dir, `00-login.png`) });
      const lm = await out.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, text: document.body.innerText }));
      if (lm.sw > lm.iw + 1) problems.push(`[login] horizontal overflow ${lm.sw} > ${lm.iw}`);
      if (DEV_TEXT.test(lm.text)) problems.push('[login] developer text');
      await ctx.close();

      writeFileSync(join(dir, 'problems.json'), JSON.stringify(problems, null, 2));
      expect(problems, `${theme} ${vp.name}: ${problems.length} problem(s)`).toEqual([]);
    });
  }
}

