import { test, expect } from "@playwright/test";
import { apiClient, draftApplication, expectNoConsoleErrors, login, openAs, pdfPages, reportReady, setDate, showAwaitingRow, screen } from './helpers.js';

// P6-7..P6-12: every Dashboard tab shows the numbers of GET /api/dashboard/analytics (one metrics service), the
// totals agree, and each tab has loading, empty and error states. Run on the throwaway database after
// `dotnet run -- seed-demo` (the demo data gives every chart something to show).

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const analytics = () => api.get("/dashboard/analytics");
const count = (locator) => locator.getByTestId("count");

async function openTab(page, id) {
  await page.getByTestId(`dashboard-tab-${id}`).click();
}

test("P6-7: Overview: KPIs, charts, awaiting decision and purged accounts are the API numbers; load time", async ({
  page,
}) => {
  const a = await analytics();
  const awaiting = await api.get("/dashboard/awaiting-decision");
  const errors = await openAs(page, token);

  const started = Date.now();
  await page.goto("/");
  await expect(
    page.getByTestId("kpi-chamber-roll").getByTestId("value"),
  ).toHaveText(String(a.kpis.chamberRoll));
  const loadMs = Date.now() - started;
  test
    .info()
    .annotations.push({
      type: "load-time",
      description: `Overview ready in ${loadMs} ms`,
    });
  console.log(`[P6] Overview ready in ${loadMs} ms`);

  await expect(
    page.getByTestId("kpi-intake-pipeline").getByTestId("value"),
  ).toHaveText(String(a.kpis.intakePipeline));
  await expect(
    page.getByTestId("kpi-youth").getByTestId("value"),
  ).toContainText(`${a.kpis.youthPercent}%`);
  await expect(
    page.getByTestId("kpi-women").getByTestId("value"),
  ).toContainText(`${a.kpis.womenPercent}%`);
  expect(a.kpis.chamberRoll).toBe(a.kpis.active + a.kpis.grace);
  expect(a.kpis.intakePipeline).toBe(
    a.kpis.draft +
      a.kpis.eligibilityReview +
      a.kpis.underReview +
      a.kpis.needsMoreInformation +
      a.kpis.committeeApproved,
  );

  for (const id of [
    "chart-velocity",
    "chart-retention",
    "chart-active-lapsed",
    "chart-sectors",
    "chart-scales",
  ]) {
    await expect(page.getByTestId(id)).toBeVisible();
  }
  // Scale chart: the five tiers and Not classified only.
  await expect(
    page.getByTestId("chart-scales").getByTestId("bar-label"),
  ).toHaveText([
    "Micro",
    "Small",
    "Medium",
    "Large",
    "Extra Large",
    "Not classified",
  ]);
  await expect(page.getByTestId("chart-scales")).not.toContainText("Corporate");

  // Awaiting decision: the four stage counts, and one row per open application.
  await expect(count(page.getByTestId("awaiting-Draft"))).toHaveText(
    String(awaiting.draft),
  );
  await expect(count(page.getByTestId("awaiting-EligibilityReview"))).toHaveText(
    String(awaiting.pendingEligibility),
  );
  await expect(count(page.getByTestId("awaiting-UnderReview"))).toHaveText(
    String(awaiting.underReview),
  );
  await expect(
    count(page.getByTestId("awaiting-CommitteeApproved")),
  ).toHaveText(String(awaiting.committeeApproved));
  await expect(
    count(page.getByTestId("awaiting-NeedsMoreInformation")),
  ).toHaveText(String(awaiting.needsMoreInformation));
  await expect(page.getByTestId("awaiting-row")).toHaveCount(Math.min(5, awaiting.total));
  expect(awaiting.total).toBe(a.kpis.intakePipeline);
  const row = page.getByTestId("awaiting-row").first();
  await expect(row.getByRole("link", { name: "Review dossier" })).toBeVisible();
  await expect(row.getByTestId("days-waiting")).toHaveText(/^\d+$/);

  // Purged accounts: read-only, filter and refresh, no Delete.
  const purged = await api.get("/dashboard/purged-records");
  const widget = page.getByTestId("purged-records");
  await widget.scrollIntoViewIfNeeded();
  await expect(widget).toContainText(String(purged.total));
  await expect(widget.getByRole("button", { name: /delete/i })).toHaveCount(0);
  if (purged.items.length > 0) {
    const name = purged.items[0].displayName;
    await widget.getByRole("textbox").fill(name);
    await expect(widget.getByText(name).first()).toBeVisible();
    await widget.getByRole("textbox").fill("zz-no-such-record-zz");
    await expect(widget).toContainText("No purged records match");
  }
  await widget.getByRole("button", { name: /refresh/i }).click();

  expectNoConsoleErrors(errors);
});

test("P6-7: Date-Range Audit Report uses the chosen range, real numbers, the chamber name and signatories; PDF downloads", async ({
  page,
}) => {
  // The chamber name and a signatory come from Admin Settings (restored afterwards).
  const chamber = (await api.get("/settings/Chamber")).value;
  const signatories = (await api.get("/settings/Signatories")).value;
  const chamberName = `Audit Test Chamber ${Date.now().toString().slice(-5)}`;
  await api.put("/settings/Chamber", {
    value: { ...chamber, name: chamberName },
    reason: "P6 audit report e2e",
  });
  const sig = structuredClone(signatories);
  sig.signatories[0] = {
    ...sig.signatories[0],
    name: "R. Auditor",
    title: "Secretary General",
  };
  await api.put("/settings/Signatories", {
    value: sig,
    reason: "P6 audit report e2e",
  });
  try {
    const errors = await openAs(page, token);
    await page.goto("/");
    await page.getByTestId("audit-report-button").click();
    const dialog = page.getByTestId("report-dialog");
    const year = new Date().getFullYear();
    const start = `${year}-01-01`;
    const end = new Date().toISOString().slice(0, 10);
    await setDate(dialog.getByTestId("report-start"), start);
    await setDate(dialog.getByTestId("report-end"), end);
    await reportReady(page);
    const r = await api.get(
      `/dashboard/historical-report?startDate=${start}&endDate=${end}`,
    );
    // The preview is the real PDF; its text layer carries the API numbers, the chamber name and the signatory.
    const [dl] = await Promise.all([
      page.waitForEvent("download"),
      dialog.getByTestId("report-download").click(),
    ]);
    expect(dl.suggestedFilename()).toMatch(/^SCCI_Audit_Report_\d{4}-\d{2}-\d{2}\.pdf$/);
    const { readFile } = await import("node:fs/promises");
    const text = (await pdfPages(await readFile(await dl.path()))).join(" ");
    expect(text.toLowerCase()).toContain(chamberName.toLowerCase());
    expect(text).toContain("R. Auditor");
    expect(text).toContain("Secretary General");
    for (const n of [r.activity.applicationsSubmitted, r.activity.boardApproved, r.position.chamberRoll]) {
      expect(text).toContain(String(n));
    }

    // Word export is still offered.
    await dialog.getByTestId("report-format-doc").check();
    await reportReady(page);
    const [word] = await Promise.all([
      page.waitForEvent("download"),
      dialog.getByTestId("report-download").click(),
    ]);
    expect(word.suggestedFilename()).toMatch(/\.doc$/);

    // A reversed range is refused before any request.
    await dialog.getByTestId("report-format-pdf").check();
    await setDate(dialog.getByTestId("report-start"), end);
    await setDate(dialog.getByTestId("report-end"), start);
    await expect(dialog.getByText("The start date must be on or before the end date.")).toBeVisible();
    await expect(dialog.getByTestId("report-download")).toBeDisabled();
    expectNoConsoleErrors(errors);
  } finally {
    await api.put("/settings/Chamber", {
      value: chamber,
      reason: "P6 audit report e2e: restore",
    });
    await api.put("/settings/Signatories", {
      value: signatories,
      reason: "P6 audit report e2e: restore",
    });
  }
});

test("P6-7: an application moves through Awaiting decision; Board approval removes it and the roll grows by one", async ({
  page,
}) => {
  const stamp = Date.now().toString().slice(-6);
  const { appId, name } = await draftApplication(api, {
    name: `Transit Co ${stamp}`,
  });
  const { appId: niId, name: niName } = await draftApplication(api, {
    name: `Pending Info Co ${stamp}`,
  });
  const { appId: naId, name: naName } = await draftApplication(api, {
    name: `Declined Co ${stamp}`,
  });
  const decide = (id, stage, decision, reason) =>
    api.post(`/membership-applications/${id}/decision`, {
      stage,
      decision,
      reason,
      meetingNo: "P6-7",
    });
  const errors = await openAs(page, token);
  const rowOf = (n) => page.getByTestId("awaiting-row").filter({ hasText: n });
  const stageOf = async (n, status) => {
    await page.goto("/");
    await showAwaitingRow(page, n);
    await expect(rowOf(n)).toHaveAttribute("data-stage", status);
  };

  await stageOf(name, "Draft");
  await api.post(`/membership-applications/${appId}/submit`, {});
  await stageOf(name, "EligibilityReview");
  await screen(api, appId);
  await stageOf(name, "UnderReview");
  await decide(appId, "Committee", "Approved");
  await stageOf(name, "CommitteeApproved");

  const before = (await analytics()).kpis.chamberRoll;
  await decide(appId, "Board", "Approved");
  await page.goto("/");
  await expect(
    page.getByTestId("kpi-chamber-roll").getByTestId("value"),
  ).toHaveText(String(before + 1));
  await showAwaitingRow(page, name);
  await expect(rowOf(name)).toHaveCount(0);

  // Pending further information stays listed at that stage; Not approved leaves the list.
  await api.post(`/membership-applications/${niId}/submit`, {});
  await screen(api, niId);
  await decide(
    niId,
    "Committee",
    "NeedsMoreInformation",
    "Send the latest BR copy",
  );
  await api.post(`/membership-applications/${naId}/submit`, {});
  await screen(api, naId);
  await decide(naId, "Committee", "NotApproved", "Outside the province");
  await stageOf(niName, "NeedsMoreInformation");
  await showAwaitingRow(page, naName);
  await expect(rowOf(naName)).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test("P6-8: Sectors: cards, scale and cross-tab totals agree; a cell opens the Applications list with that many rows", async ({
  page,
}) => {
  const a = await analytics();
  const errors = await openAs(page, token);
  await page.goto("/");
  await openTab(page, "sectors");
  const tab = page.getByTestId("sectors-tab");
  await expect(tab).toBeVisible();

  const sectorSum = a.sectors.reduce((s, x) => s + x.count, 0);
  const scaleSum = a.scales.reduce((s, x) => s + x.count, 0);
  expect(sectorSum).toBe(a.crossTab.total);
  expect(scaleSum).toBe(a.crossTab.total);
  expect(a.crossTab.total).toBe(a.kpis.rollBusinesses);
  await expect(tab.getByTestId("cross-total")).toHaveText(
    String(a.crossTab.total),
  );
  for (const s of a.sectors)
    await expect(count(tab.getByTestId(`sector-card-${s.label}`))).toHaveText(
      String(s.count),
    );
  for (const [i, c] of a.crossTab.columns.entries()) {
    await expect(tab.getByTestId(`column-total-${c}`)).toHaveText(
      String(a.crossTab.columnTotals[i]),
    );
  }
  await expect(tab.getByTestId("scale-bands")).toBeVisible();

  // The first non-empty cell opens the filtered list.
  for (const r of a.crossTab.rows)
    await expect(
      tab.getByTestId(`cross-row-${r.sector}`).getByTestId("row-total"),
    ).toHaveText(String(r.total));
  const row = a.crossTab.rows.find((r) => r.cells.some((n) => n > 0));
  test.skip(!row, "no roll business to click");
  const col = a.crossTab.columns[row.cells.findIndex((n) => n > 0)];
  const n = row.cells[row.cells.findIndex((x) => x > 0)];
  await tab.getByTestId(`cell-${row.sector}-${col}`).click();
  await expect(page).toHaveURL(/rollSector=/);
  await expect(page.getByTestId("roll-cell-chip")).toBeVisible();
  await expect(page.getByTestId("participant-results-list").getByRole("listitem")).toHaveCount(n);
  expectNoConsoleErrors(errors);
});

test("P6-9: Wings: four club cards with real counts; registering a club affiliate still works and counts", async ({
  page,
}) => {
  const a = await analytics();
  const errors = await openAs(page, token);
  await page.goto("/");
  await openTab(page, "wings");
  for (const c of a.clubs) {
    await expect(count(page.getByTestId(`club-card-${c.code}`))).toHaveText(
      String(c.total),
    );
    await expect(page.getByTestId(`roster-card-${c.code}`)).toBeVisible();
  }
  expect(a.clubs.map((c) => c.code).sort()).toEqual([
    "DifferentlyAbledNetwork",
    "LifeMember",
    "WomensWing",
    "YouthBusinessClub",
  ]);
  const women = a.clubs.find((c) => c.code === "WomensWing");
  expect(women.male).toBe(0); // females only

  const before = a.clubs.find(
    (c) => c.code === "DifferentlyAbledNetwork",
  ).total;
  await page.getByRole("button", { name: /Register Club Affiliate/ }).click();
  await page
    .getByPlaceholder("e.g. K. D. Kasun Chamara")
    .fill(`Affiliate ${Date.now().toString().slice(-6)}`);
  await page
    .locator("select")
    .filter({ hasText: "Youth Business Club" })
    .filter({ hasNotText: "All clubs" })
    .selectOption("DifferentlyAbledNetwork");
  await page.getByPlaceholder("+94 77 123 4567").fill("0771234567");
  await page
    .getByRole("button", { name: /Register & Enroll Affiliate/ })
    .click();
  await expect(page).toHaveURL(/\/participants\/[0-9a-f-]{36}/);
  expect(
    (await analytics()).clubs.find((c) => c.code === "DifferentlyAbledNetwork")
      .total,
  ).toBe(before + 1);
  expectNoConsoleErrors(errors);
});

test("P6-10: Alerts: renewal horizon, urgent, pending deactivation, age-out; registers and links work", async ({
  page,
}) => {
  const { alerts } = await analytics();
  const errors = await openAs(page, token);
  await page.goto("/");
  await openTab(page, "alerts");
  const tab = page.getByTestId("alerts-tab");
  await expect(count(tab.getByTestId("alert-renewal-horizon"))).toHaveText(
    String(alerts.expiring.length),
  );
  await expect(count(tab.getByTestId("alert-urgent"))).toHaveText(
    String(alerts.grace + alerts.arrears),
  );
  await expect(count(tab.getByTestId("alert-pending-deactivation"))).toHaveText(
    String(alerts.pendingDeactivation),
  );
  await expect(count(tab.getByTestId("alert-age-out"))).toHaveText(
    String(alerts.ageOut.length),
  );
  await expect(tab.getByTestId("validity-register")).toContainText(
    `${alerts.expiryAlertDays}-day validity register`,
  );

  const ageOut = tab.getByTestId("age-out-register");
  await expect(ageOut.getByTestId("age-out-filter")).toHaveValue("affiliates");
  await ageOut.getByTestId("age-out-filter").selectOption("all");
  if (alerts.ageOut.length === 0)
    await expect(ageOut.getByTestId("dashboard-empty")).toBeVisible();
  else
    await expect(ageOut).toContainText(
      alerts.ageOut[0].displayName ?? alerts.ageOut[0].name,
    );

  await tab.getByTestId("pending-deactivation-link").click();
  await expect(page).toHaveURL(/\/participants/);
  await page.goBack();
  await openTab(page, "alerts");
  if (alerts.expiring.length > 0) {
    await page.getByTestId("renew-dues").first().click();
    await expect(page).toHaveURL(/\/participants\/[0-9a-f-]{36}\?tab=billing/);
    // The link opens "Add fee" straight away (renewals are billed by hand).
    await expect(page.getByTestId("add-fee-dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("tab", { name: /Billing/ })).toHaveAttribute(
      "data-state",
      "active",
    );
  }
  expectNoConsoleErrors(errors);
});

test("P6-11: Templates: both .xlsx templates download", async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto("/");
  await openTab(page, "templates");
  for (const [key, file] of [
    ["assoc-xlsx", "SCCI_Association_Member_Roster_Template.xlsx"],
    ["corp-xlsx", "SCCI_Corporate_Organisation_Template.xlsx"],
  ]) {
    const [dl] = await Promise.all([
      page.waitForEvent("download"),
      page.getByTestId(`download-${key}`).click(),
    ]);
    expect(dl.suggestedFilename()).toBe(file);
  }
  await expect(page.getByTestId("template-error")).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test("P6-12: a failed load shows the error state, and Retry loads the tab", async ({
  page,
}) => {
  await openAs(page, token);
  let fail = true;
  await page.route("**/api/dashboard/analytics", (route) =>
    fail
      ? route.fulfill({
          status: 500,
          body: "{}",
          contentType: "application/json",
        })
      : route.continue(),
  );
  await page.goto("/");
  await openTab(page, "sectors");
  const error = page.getByTestId("dashboard-error").first();
  await expect(error).toBeVisible();
  fail = false;
  await error.getByRole("button", { name: /retry/i }).click();
  await expect(page.getByTestId("sectors-tab")).toBeVisible();
});
