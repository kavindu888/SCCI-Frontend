// Applications list report. Page 1: summary with vector charts; then detail tables with repeated headers.
// Rows are exactly the participants the page lists (same API, same filters), nothing else.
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
    category: p.member ? formatCategory(p.member.category) : 'Not a member',
    standing: standing?.tag || standing?.label || '',
    account: p.isActive === false ? 'Deactivated' : 'Active',
    idNo: ind?.nic || org?.registrationNo || p.identifier || '',
    gender: ind?.gender || '',
    dateOfBirth: ind?.dateOfBirth || '',
    mobile: p.mobile || '',
    email: p.email || '',
    address: p.address || '',
    district: p.district || '',
    ds: p.dsDivision || primary?.dsDivision || '',
    gn: p.gnDivision || primary?.gnDivision || '',
    wings: joinList((p.wingEnrollments || []).map((w) => humanize(w.wingType))),
    business: joinList(businesses.map((b) => b.businessName)),
    brNo: joinList(businesses.map((b) => b.businessRegistrationNo)),
    sector: joinList(businesses.map((b) => b.sectorGroup || b.sector)),
    scale: primary ? primary.sizeCategory || 'Not enough data' : '',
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

export async function buildApplicationsReport({ ctx, data, options, pageData }) {
  const rows = data.rows.map(applicationRecord);
  const scopeLabel =
    options.scope === 'view'
      ? pageData.tab === 'inactive'
        ? 'Deactivated accounts (current list)'
        : 'Active accounts (current list)'
      : { active: 'All active accounts', inactive: 'All deactivated accounts', all: 'Whole roster' }[options.scope];
  const title = options.scope === 'view' ? (pageData.tab === 'inactive' ? 'Deactivated Accounts' : 'Active Accounts') : scopeLabel;
  const kit = await createPdfKit({ reportName: 'Applications Report', mode: options.mode, chamber: ctx.chamber, generatedBy: ctx.generatedBy });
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
      const byCategory = countBy(rows, 'category').slice(0, 8);
      const byStanding = countBy(rows, 'standing').slice(0, 8);
      const byScale = countBy(rows.filter((r) => r.scale), 'scale');
      const byType = countBy(rows, 'type');
      kit.pair(
        (b) => kit.barChart({ title: 'By membership category', items: byCategory, ...b }),
        (b) => kit.barChart({ title: 'By status', items: byStanding, ...b, seriesIndex: 1 }),
      );
      kit.pair(
        (b) => kit.donutChart({ title: 'By enterprise scale (primary business)', items: byScale.length ? byScale : [], ...b, height: 46 }),
        (b) => kit.donutChart({ title: 'By participant type', items: byType, ...b, height: 46 }),
      );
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
        body: rows.map((r) => [r.name, r.type, r.requestNo, r.memberNo, r.category, r.standing]),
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
