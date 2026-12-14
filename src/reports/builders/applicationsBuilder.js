// Applications list report. Page 1: summary with vector charts; then detail tables with repeated headers.
// Rows are exactly the participants the page lists (same API, same filters), nothing else.
import { numbersText } from '../core/memberNumbers';
import { createPdfKit, standardMeta } from '../core/pdfKit';
import { dmy, num } from '../core/common';
import { formatCategory, humanize } from '@/lib/formatters';
import { resolveMembershipStanding } from '@/components/participants/MembershipStandingBadge';

const clean = (v) => (v === null || v === undefined ? '' : String(v).trim());
const joinList = (arr) => arr.map(clean).filter(Boolean).join(', ');

/** One flat, real-data record per account; shared by the PDF and the Excel export. */
export function applicationRecord(p) {
  const ind = p.individualProfile;
  const org = p.organisationProfile;
  const businesses = p.businessProfiles || [];
  const primary = businesses.find((b) => b.isPrimary) || businesses[0];
  const standing = resolveMembershipStanding(p);
  return {
    name: p.displayName,
    type: clean(p.type),
    requestNo: p.scciCode,
    memberNo: p.member?.membershipNo || '',
    lifeMemberNo: p.member?.lifeMemberNo || '',
    category: p.member ? formatCategory(p.member.category) : 'Not a member',
    standing: standing?.tag || standing?.label || '',
    // Account state: the participant record's own flag (what the Active / Deactivated tabs filter on). A prospect without a
    // membership has no account state of its own, so it is "Not applicable" instead of a misleading "Active".
    account: p.isActive === false ? 'Deactivated' : p.member ? 'Active' : 'Not applicable',
    idNo: ind?.nic || org?.registrationNo || p.identifier || '',
    gender: ind?.gender || '',
    dateOfBirth: ind?.dateOfBirth || '',
    mobile: p.mobile || '',
    email: p.email || '-',
    address: p.address || '',
    district: p.district || '',
    ds: p.dsDivision || primary?.dsDivision || '',
    gn: p.gnDivision || primary?.gnDivision || '',
    wings: joinList((p.wingEnrollments || []).map((w) => humanize(w.wingType))),
    business: joinList(businesses.map((b) => b.businessName)),
    brNo: joinList(businesses.map((b) => b.businessRegistrationNo)),
    sector: joinList(businesses.map((b) => b.sector)),
    scale: primary ? primary.sizeCategory || 'Not classified' : '',
    employees: primary?.employeeCount ?? '',
    turnoverMn: primary?.annualTurnoverMillions ?? '',
    registered: p.createdAt || '',
    joinDate: p.member?.joinDate || '',
    validUntil: p.member?.validUntil || '',
  };
}

const countBy = (rows, key) => {
  const map = new Map();
  rows.forEach((r) => map.set(r[key] || 'Not recorded', (map.get(r[key] || 'Not recorded') || 0) + 1));
  return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
};

const SUMMARY_WIDTHS = [30, 14, 14, 14, 14, 14, 14, 14];

/** Excel: Summary sheet (KPIs, breakdown tables, chart) + Details sheet (every column, filter, frozen header). */
export async function buildApplicationsXlsx({ ctx, data, options, pageData }) {
  const { createXlsxKit } = await import('../core/xlsxKit');
  const rows = data.rows.map(applicationRecord);
  const title = options.scope === 'view' ? (pageData.tab === 'inactive' ? 'Deactivated Accounts' : 'Active Accounts') : { active: 'All active accounts', inactive: 'All deactivated accounts', all: 'Whole roster' }[options.scope];
  const filters = options.scope === 'view' ? pageData.filterSummary || [] : [];
  const meta = [`Search and filters: ${filters.length ? filters.join('; ') : 'none'}`, `${num(rows.length)} accounts`];
  const kit = await createXlsxKit({ reportName: 'Applications Report', mode: options.mode, chamber: ctx.chamber, generatedBy: ctx.generatedBy });
  if (options.sections.includes('summary')) {
    const s = kit.sheet({ name: 'Summary', widths: SUMMARY_WIDTHS, kicker: 'Applications report', title, meta });
    const members = rows.filter((r) => r.memberNo).length;
    s.kpis([
      { value: rows.length, label: 'Accounts in this report', tone: 'blue' },
      { value: members, label: 'With a member number', tone: 'green' },
      { value: rows.length - members, label: 'Not (yet) members', tone: 'gold' },
      { value: rows.filter((r) => r.business).length, label: 'With a registered business', tone: 'cyan' },
    ], 2);
    const breakdown = (heading, key, list) => {
      s.heading(heading);
      if (!list.length) { s.none(); return; }
      const total = list.reduce((a, b) => a + b.value, 0) || 1;
      s.table({ head: [key, 'Accounts', 'Share'], rows: list.map((x) => [x.label, x.value, (x.value / total) * 100]), types: ['text', 'int', 'pct'] });
    };
    const byCategory = countBy(rows, 'category');
    breakdown('1  By membership category', 'Category', byCategory);
    if (options.includeCharts) s.chart({ title: 'By membership category', items: byCategory });
    breakdown('2  By status', 'Status', countBy(rows, 'standing'));
    breakdown('3  By enterprise scale (primary business)', 'Scale', countBy(rows.filter((r) => r.scale), 'scale'));
    breakdown('4  By participant type', 'Type', countBy(rows, 'type'));
    if (options.includeSignature) await s.signature({ signatories: ctx.signatories, signatureMode: options.signatureMode, sealMode: options.sealMode, sealImage: ctx.sealImage });
  }
  if (options.sections.includes('details')) {
    const widths = [5, 28, 10, 15, 15, 18, 20, 18, 11, 16, 11, 14, 26, 28, 16, 16, 16, 26, 22, 14, 16, 12, 8, 12, 12, 12, 12];
    const s = kit.sheet({ name: 'Details', widths, kicker: 'Applications report', title: `${title}: details`, meta });
    const head = ['#', 'Name', 'Type', 'Request No.', 'Member No.', 'Life Member No.', 'Category', 'Status', 'Account', 'NIC / Reg. No.', 'Gender', 'Mobile', 'Email', 'Address', 'District', 'DS Division', 'GN Division', 'Wings / clubs', 'Business', 'BR No.', 'Sector', 'Scale', 'Staff', 'Turnover (Mn)', 'Registered', 'Member since', 'Valid until'];
    const r = rows.map((x, i) => [i + 1, x.name, x.type, x.requestNo, x.memberNo, x.lifeMemberNo, x.category, x.standing, x.account, x.idNo, x.gender, x.mobile, x.email, x.address, x.district, x.ds, x.gn, x.wings, x.business, x.brNo, x.sector, x.scale, x.employees, x.turnoverMn, x.registered, x.joinDate, x.validUntil]);
    const types = ['int', 'text', 'text', 'text', 'text', 'text', 'text', 'text', 'text', 'text', 'text', 'text', 'text', 'text', 'text', 'text', 'text', 'text', 'text', 'text', 'text', 'text', 'int', 'dec', 'date', 'date', 'date'];
    if (rows.length) s.table({ head, rows: r, types, filter: true, freeze: true });
    else s.none('No accounts match this selection.');
  }
  return kit.finish();
}

export async function buildApplicationsReport({ ctx, data, options, pageData }) {
  const rows = data.rows.map(applicationRecord);
  const scopeLabel =
    options.scope === 'view'
      ? pageData.tab === 'inactive'
        ? 'Deactivated accounts (current list)'
        : 'Active accounts (current list)'
      : { active: 'All active accounts', inactive: 'All deactivated accounts', all: 'Whole roster' }[options.scope];
  const title = options.scope === 'view' ? (pageData.tab === 'inactive' ? 'Deactivated Accounts' : 'Active Accounts') : scopeLabel;
  const kit = await createPdfKit({ reportName: 'Applications Report', mode: options.mode, chamber: ctx.chamber, generatedBy: ctx.generatedBy, orientation: 'landscape' });
  const filters = options.scope === 'view' ? pageData.filterSummary || [] : [];

  kit.letterhead();
  kit.titleBlock({
    kicker: 'Applications report',
    title,
    metaLines: standardMeta({
      generatedAt: kit.generatedAt,
      generatedBy: ctx.generatedBy,
      extra: [`Search and filters: ${filters.length ? filters.join('; ') : 'none'}`, `${num(rows.length)} accounts`],
    }),
  });

  let n = 0;
  if (options.sections.includes('summary')) {
    const members = rows.filter((r) => r.memberNo).length;
    const withBusiness = rows.filter((r) => r.business).length;
    n += 1;
    kit.section(n, 'Summary');
    kit.kpis([
      { value: num(rows.length), label: 'Accounts in this report', tone: 'blue' },
      { value: num(members), label: 'With a member number', tone: 'green' },
      { value: num(rows.length - members), label: 'Not (yet) members', tone: 'gold' },
      { value: num(withBusiness), label: 'With a registered business', tone: 'cyan' },
    ]);
    if (rows.length) {
      const byCategory = countBy(rows, 'category');
      const byStanding = countBy(rows, 'standing');
      const byScale = countBy(rows.filter((r) => r.scale), 'scale');
      const byType = countBy(rows, 'type');
      kit.summaryTable({ items: byCategory, head: ['Membership category', 'Accounts', '% of total'] });
      kit.gap(2);
      kit.summaryTable({ items: byStanding, head: ['Status', 'Accounts', '% of total'] });
      kit.gap(2);
      if (byScale.length) { kit.summaryTable({ items: byScale, head: ['Enterprise scale (primary business)', 'Accounts', '% of total'] }); kit.gap(2); }
      kit.summaryTable({ items: byType, head: ['Participant type', 'Accounts', '% of total'] });
      if (options.includeCharts) {
        if (kit.canChart()) kit.barChart({ title: 'By membership category', items: byCategory.slice(0, 10) });
        if (kit.canChart()) kit.barChart({ title: 'By status', items: byStanding.slice(0, 10) });
      }
      kit.note(`Percentages are of the ${num(rows.length)} accounts in this report. Scale is the primary business' enterprise size from the Scale settings.`);
    } else kit.none('No accounts match this selection.');
  }

  if (options.sections.includes('details')) {
    if (n > 0) kit.newPage();
    n += 1;
    kit.section(n, 'Accounts');
    if (!rows.length) kit.none('No accounts match this selection.');
    else {
      kit.table({
        head: ['Name', 'Type', 'Request No.', 'Member No.', 'Category', 'Status'],
        body: rows.map((r) => [r.name, r.type, r.requestNo, numbersText(r.memberNo, r.lifeMemberNo), r.category, r.standing]),
        widths: [3.6, 2.3, 3.3, 3.3, 2.6, 2.4],
        fontSize: 7,
      });
      n += 1;
      kit.section(n, 'Contact and location');
      kit.table({
        head: ['Name', 'NIC / Reg. No.', 'Mobile', 'Email', 'District', 'DS / GN'],
        body: rows.map((r) => [r.name, r.idNo, r.mobile, r.email, r.district, [r.ds, r.gn].filter(Boolean).join(' / ')]),
        widths: [3, 2.9, 2.3, 3.8, 1.8, 2.2],
        fontSize: 7,
      });
      n += 1;
      kit.section(n, 'Business and clubs');
      kit.table({
        head: ['Name', 'Business', 'BR No.', 'Sector', 'Scale', 'Staff', 'Wings / clubs'],
        body: rows.map((r) => [r.name, r.business, r.brNo, r.sector, r.scale, r.employees, r.wings]),
        widths: [2.8, 3, 2.7, 2.4, 1.8, 1, 2.4],
        align: ['left', 'left', 'left', 'left', 'left', 'right', 'left'],
        fontSize: 7,
      });
      n += 1;
      kit.section(n, 'Dates');
      kit.table({
        head: ['Name', 'Registered', 'Member since', 'Valid until', 'Account'],
        body: rows.map((r) => [r.name, dmy(r.registered), dmy(r.joinDate), dmy(r.validUntil), r.account]),
        widths: [4.4, 2, 2, 2, 1.8],
        badgeCols: [4],
        fontSize: 7.2,
      });
    }
  }

  if (options.includeSignature) {
    await kit.signatureBlock({ signatories: ctx.signatories, signatureMode: options.signatureMode, sealMode: options.sealMode, sealImage: ctx.sealImage });
  }
  return kit.finish();
}
