// Dashboard report: one page (more if long) per ticked tab, in tab order. Every number comes from the same API the
// Dashboard tabs read (/dashboard/analytics, /dashboard/awaiting-decision, /dashboard/historical-report); nothing is invented.
import { createPdfKit, fmtDate, standardMeta } from '../core/pdfKit';
import { dmy, num, pct } from '../core/common';
import { DASHBOARD_TABS } from '../definitions/dashboardReport';
import { TEMPLATE_INFO } from '@/lib/formTemplateInfo';
import { formatCategory, humanize } from '@/lib/formatters';

const CHART_SERIES = 0;

/** A table drawn beside a chart card (same top, no page split); returns its height for kit.pair. */
function sideTable(kit, box, cfg) {
  const y0 = kit.y;
  kit.table({ ...cfg, x: box.x, width: box.width });
  return kit.y - y0 - 6;
}

function tabOverview(kit, { analytics: a, awaiting, activity }, options) {
  const k = a.kpis;
  kit.section(1, 'Key figures');
  kit.kpis([
    { value: num(k.chamberRoll), label: 'Chamber roll (Active + Grace)', tone: 'blue' },
    { value: num(k.intakePipeline), label: 'Intake pipeline (open applications)', tone: 'gold' },
    { value: pct(k.youthPercent), label: `Next-gen youth (${num(k.youthOnRoll)} on the roll)`, tone: 'cyan' },
    { value: pct(k.womenPercent), label: `Women's wing (${num(k.womenOnRoll)} on the roll)`, tone: 'green' },
  ]);

  kit.section(2, `Activity from ${dmy(options.startDate)} to ${dmy(options.endDate)}`);
  if (activity) {
    const x = activity.activity;
    kit.table({
      head: ['Measure', 'Count'],
      body: [
        ['Applications submitted', num(x.applicationsSubmitted)],
        ['Applications approved by the Board', num(x.boardApproved)],
        ['Applications not approved', num(x.notApproved)],
        ['New members (joined in the period)', num(x.newMembers)],
        ['Deactivated during the period', num(x.deactivated)],
        ['Records deleted', num(x.deleted)],
        ['Net growth (new - deactivated - deleted)', num(x.netGrowth)],
      ],
      widths: [6, 1.4],
      align: ['left', 'right'],
    });
  } else kit.none('Activity for this date range is not available.');
  kit.note(`Deletion audit trail: ${num(k.purgedRecords)} purged records are held (Administrators only).`);

  kit.section(3, 'Membership lifecycle');
  kit.pair(
    (b) =>
      kit.barChart({
        title: 'Members by lifecycle status',
        items: [
          { label: 'Active', value: k.active },
          { label: 'Grace', value: k.grace },
          { label: 'Arrears', value: k.arrears },
          { label: 'Pending deactivation', value: k.pendingDeactivation },
          { label: 'Deactivated', value: k.deactivated },
        ],
        seriesIndex: CHART_SERIES,
        ...b,
      }),
    (b) =>
      kit.donutChart({
        title: 'On the roll vs lapsed',
        items: [
          { label: 'On the roll', value: k.chamberRoll },
          { label: 'Lapsed', value: k.lapsed },
        ],
        height: 52,
        ...b,
      }),
  );

  kit.section(4, 'Intake velocity, last 12 months');
  const velocity = a.velocity ?? [];
  if (velocity.length) {
    kit.table({
      head: ['Month', 'Applications submitted', 'Approved by the Board'],
      body: velocity.map((m) => [`${m.month} ${m.year}`, num(m.submitted), num(m.approved)]),
      widths: [3, 3, 3],
      align: ['left', 'right', 'right'],
      fontSize: 7.8,
    });
  } else kit.none();

  kit.section(5, 'Applications waiting for a decision');
  if (awaiting) {
    kit.kpis([
      { value: num(awaiting.pendingEligibility), label: 'Pending eligibility', tone: 'grey' },
      { value: num(awaiting.underReview), label: 'Under review', tone: 'blue' },
      { value: num(awaiting.committeeApproved), label: 'Committee approved (awaiting Board)', tone: 'green' },
      { value: num(awaiting.needsMoreInformation), label: 'Needs more information', tone: 'gold' },
    ]);
    kit.note(`${num(awaiting.total)} open applications, ${num(awaiting.staleCount)} waiting longer than ${num(awaiting.staleApplicationDays)} days.`);
    const rows = (awaiting.rows ?? []).slice(0, 40);
    if (rows.length) {
      kit.table({
        head: ['Applicant', 'Request No.', 'Category', 'Stage', 'Days', 'Eligibility'],
        body: rows.map((r) => [r.applicant, r.requestNo, formatCategory(r.category), r.stage, num(r.daysWaiting), r.eligibility]),
        widths: [4.2, 2.7, 2.3, 2.5, 1.1, 2],
        align: ['left', 'left', 'left', 'left', 'right', 'left'],
        fontSize: 7.4,
      });
      if ((awaiting.rows ?? []).length > rows.length) kit.note(`The first ${rows.length} of ${awaiting.rows.length} waiting applications are listed; the full list is in Applications.`);
    }
  } else kit.none('Applications waiting for a decision are not available to this account.');

}

function tabSectors(kit, { analytics: a }) {
  const sectors = a.sectors ?? [];
  const scales = a.scales ?? [];
  const cross = a.crossTab ?? { columns: [], rows: [], columnTotals: [], total: 0 };
  kit.section(1, 'Sector composition (chamber-roll businesses)');
  if (sectors.length) {
    kit.pair(
      (b) => kit.barChart({ title: 'Businesses by sector', items: sectors.map((s) => ({ label: s.label, value: s.count })), ...b, height: 14 + Math.max(sectors.length, 4) * 8.2 }),
      (b) => sideTable(kit, b, { head: ['Sector', 'Count', 'Share'], body: sectors.map((s) => [s.label, num(s.count), pct(s.percent)]), widths: [4, 1.6, 1.8], align: ['left', 'right', 'right'] }),
    );
  } else kit.none();

  kit.section(2, 'Enterprise scale distribution');
  if (scales.length) {
    kit.pair(
      (b) => kit.donutChart({ title: 'Businesses by scale', items: scales.map((s) => ({ label: s.label, value: s.count })), height: 56, ...b }),
      (b) => sideTable(kit, b, { head: ['Scale', 'Count', 'Share'], body: scales.map((s) => [s.label, num(s.count), pct(s.percent)]), widths: [4, 1.6, 1.8], align: ['left', 'right', 'right'] }),
    );
  } else kit.none();

  kit.section(3, 'Sector by scale');
  if (cross.rows.length) {
    kit.table({
      head: ['Sector', ...cross.columns, 'Total'],
      body: [
        ...cross.rows.map((r) => [r.sector, ...r.cells.map(num), num(r.total)]),
        ['Total', ...cross.columnTotals.map(num), num(cross.total)],
      ],
      widths: [2.6, ...cross.columns.map(() => 1.55), 1.2],
      align: ['left', ...cross.columns.map(() => 'right'), 'right'],
      fontSize: 7.4,
      totalRow: true,
    });
  } else kit.none();
  kit.note(
    `${num(a.kpis?.rollBusinesses)} businesses of ${num(a.kpis?.chamberRoll)} chamber-roll members are counted; ${num(a.kpis?.rollWithoutBusiness)} members on the roll have no business recorded. ` +
      'Scale is calculated from annual turnover and employees using the thresholds in Admin Settings. Manual overrides are shown with their reason in the member dossier.',
  );
}

function tabWings(kit, { analytics: a }) {
  const clubs = a.clubs ?? [];
  const k = a.kpis;
  kit.section(1, 'Clubs and wings');
  kit.kpis([
    { value: pct(k.youthPercent), label: 'Next-gen youth (% of the roll)', tone: 'cyan' },
    { value: pct(k.womenPercent), label: "Women's wing (% of the roll)", tone: 'green' },
    { value: num(clubs.reduce((s, c) => s + c.total, 0)), label: 'Current club enrolments', tone: 'blue' },
    { value: num(clubs.length), label: 'Clubs and wings', tone: 'gold' },
  ]);
  if (clubs.length) {
    kit.table({
      head: ['Club / wing', 'Enrolled', 'Male', 'Female', 'Not recorded', 'On the chamber roll'],
      body: clubs.map((c) => [c.name, num(c.total), num(c.male), num(c.female), num(c.notRecorded), num(c.onChamberRoll)]),
      widths: [4, 1.4, 1.2, 1.3, 1.6, 2.2],
      align: ['left', 'right', 'right', 'right', 'right', 'right'],
    });
    kit.note('Club enrolments include non-member affiliates; percentages are of the chamber roll.');
  } else kit.none();

  kit.section(2, 'Gender split by club');
  for (let i = 0; i < clubs.length; i += 2) {
    const [c1, c2] = [clubs[i], clubs[i + 1]];
    const donut = (c) => (b) =>
      kit.donutChart({
        title: c.name,
        items: [
          { label: 'Male', value: c.male },
          { label: 'Female', value: c.female },
          ...(c.notRecorded ? [{ label: 'Not recorded', value: c.notRecorded }] : []),
        ],
        height: 42,
        ...b,
      });
    if (c2) kit.pair(donut(c1), donut(c2));
    else kit.pair(donut(c1), () => 0);
  }
}

function tabAlerts(kit, { analytics: a }) {
  const al = a.alerts;
  kit.section(1, 'Alerts at a glance');
  kit.kpis([
    { value: num(al.expiring?.length), label: `Validity ends within ${al.expiryAlertDays} days`, tone: 'gold' },
    { value: num((al.arrears ?? 0) + (al.grace ?? 0)), label: `Urgent action (arrears ${num(al.arrears)}, grace ${num(al.grace)})`, tone: 'red' },
    { value: num(al.pendingDeactivation), label: 'Pending deactivation', tone: 'grey' },
    { value: num(al.ageOut?.length), label: `Youth within ${al.nearAgeOutAlertDays} days of leaving`, tone: 'cyan' },
  ]);

  kit.section(2, `${al.expiryAlertDays}-day validity register`);
  if (!al.showExpiryAlerts) kit.none('Expiry alerts are switched off in Admin Settings.');
  else if (al.expiring?.length) {
    kit.table({
      head: ['Member No.', 'Member', 'Category', 'Status', 'Valid until', 'Days left'],
      body: al.expiring.map((m) => [m.membershipNo, m.displayName, formatCategory(m.category), humanize(m.status), dmy(m.validUntil), num(m.daysRemaining)]),
      widths: [2.6, 3.8, 2.3, 1.6, 1.8, 1.2],
      align: ['left', 'left', 'left', 'left', 'left', 'right'],
      badgeCols: [3],
      fontSize: 7.4,
    });
    kit.note('A negative number of days means the validity has already ended.');
  } else kit.none(`No membership ends within the next ${al.expiryAlertDays} days.`);

  kit.section(3, 'Youth age-out register');
  if (!al.showYouthAgeOutAlerts) kit.none('Youth age-out alerts are switched off in Admin Settings.');
  else if (al.ageOut?.length) {
    kit.table({
      head: ['Member', 'SCCI ID', 'Date of birth', 'Age', 'Ages out on', 'Days left'],
      body: al.ageOut.map((m) => [m.displayName, m.scciCode, dmy(m.dateOfBirth), num(m.currentAge), dmy(m.ageOutDate), m.hasAgedOut ? 'Aged out' : num(m.daysUntilAgeOut)]),
      widths: [3.6, 2.6, 2, 1, 2, 1.5],
      align: ['left', 'left', 'left', 'right', 'left', 'right'],
      fontSize: 7.4,
    });
  } else kit.none('No Youth Club member is near the age limit.');
}

function tabTemplates(kit) {
  kit.section(1, 'Official blank templates');
  kit.note('The blank forms are separate downloads on the Dashboard (Official Blank Templates tab). They are listed here with their purpose.');
  kit.table({
    head: ['Template', 'Purpose', 'Format', 'File name'],
    body: TEMPLATE_INFO.map((t) => [t.title, `${t.purpose} ${t.description}`, t.format, t.fileName]),
    widths: [3, 5.4, 2.4, 3.2],
    fontSize: 7.4,
  });
}

const TAB_BUILDERS = { overview: tabOverview, sectors: tabSectors, wings: tabWings, alerts: tabAlerts, templates: tabTemplates };

export async function buildDashboardReport({ ctx, data, options }) {
  const kit = await createPdfKit({
    reportName: 'Dashboard Report',
    mode: options.mode,
    chamber: ctx.chamber,
    generatedBy: ctx.generatedBy,
  });
  const chosen = DASHBOARD_TABS.filter((t) => options.sections.includes(t.id)); // tab order, only the ticked tabs
  const range = `${dmy(options.startDate)} to ${dmy(options.endDate)}`;
  chosen.forEach((tab, i) => {
    if (i === 0) kit.letterhead();
    else kit.newPage({ letterhead: true });
    kit.titleBlock({
      kicker: `Dashboard report  |  Tab ${i + 1} of ${chosen.length}`,
      title: tab.label,
      metaLines: standardMeta({
        generatedAt: kit.generatedAt,
        generatedBy: ctx.generatedBy,
        extra: [`Data as of ${fmtDate(data.analytics.asOf)}`, ...(tab.id === 'overview' ? [`Activity range ${range}`] : [])],
      }),
    });
    TAB_BUILDERS[tab.id](kit, data, options);
  });
  await kit.signatureBlock({
    signatories: ctx.signatories,
    signatureMode: options.signatureMode,
    sealMode: options.sealMode,
    sealImage: ctx.sealImage,
  });
  return kit.finish();
}
