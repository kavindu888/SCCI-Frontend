// Club / wing reports: rule + key figures, vector charts and the member table. The counts follow the Wing Directory
// page exactly: same list query, same "current enrolment" rule, same gender source, same search and filters.
import { createPdfKit, standardMeta } from '../core/pdfKit';
import { dmy, num } from '../core/common';
import { WING_ORDER, wingStanding, wingText } from '@/lib/wingInfo';

const clean = (v) => (v === null || v === undefined ? '' : String(v).trim());

const yearsBetween = (from, to) => {
  if (!from) return '';
  const a = new Date(`${String(from).slice(0, 10)}T00:00:00`);
  const b = to ? new Date(`${String(to).slice(0, 10)}T00:00:00`) : new Date();
  const y = (b - a) / (365.25 * 24 * 3600 * 1000);
  return y < 0 ? '' : y.toFixed(1);
};

/** Applies the Wing Directory page's search / gender / standing filters (same rules as the page). */
export function applyClubFilters(items, wing, f = {}) {
  const q = clean(f.search).toLowerCase();
  return items.filter((p) => {
    if (q) {
      const name = (p.displayName || '').toLowerCase().includes(q);
      const id = `${p.scciCode || ''} ${p.identifier || ''}`.toLowerCase().includes(q);
      const nic = (p.individualProfile?.nic || '').toLowerCase().includes(q);
      const bus = (p.businessProfiles || []).some((b) => (b.businessName || b.tradingName || '').toLowerCase().includes(q));
      if (!name && !id && !nic && !bus) return false;
    }
    if (f.gender && f.gender !== 'ALL' && p.individualProfile?.gender !== f.gender) return false;
    const e = (p.wingEnrollments || []).find((w) => w.wingType === wing);
    if (f.status === 'ACTIVE' && wingStanding(e) !== 'current') return false;
    if (f.status === 'ALUMNI' && wingStanding(e) !== 'alumni') return false;
    return true;
  });
}

const STANDING_TEXT = { current: 'Active', alumni: 'Alumni', exited: 'Exited' };

/** One real-data summary per club: used by the PDF and the Excel export. */
export function clubSummary(wing, items, youth, filters) {
  const e = (p) => (p.wingEnrollments || []).find((w) => w.wingType === wing);
  const standings = items.map((p) => wingStanding(e(p)));
  const shown = applyClubFilters(items, wing, filters);
  const text = wingText(wing, youth);
  return {
    wing,
    name: text.name,
    rule: text.rule,
    fee: text.fee,
    enrolled: standings.filter((s) => s === 'current').length, // equals the Dashboard club card / Wing page header
    alumni: standings.filter((s) => s === 'alumni').length,
    exited: standings.filter((s) => s === 'exited').length,
    male: items.filter((p) => p.individualProfile?.gender === 'Male').length,
    female: items.filter((p) => p.individualProfile?.gender === 'Female').length,
    members: items.filter((p) => p.isMember).length,
    affiliates: items.filter((p) => !p.isMember).length,
    rows: shown.map((p) => {
      const en = e(p);
      const biz = (p.businessProfiles || []).find((b) => b.isPrimary) || (p.businessProfiles || [])[0];
      const d = en?.wingData || {};
      return {
        name: p.displayName,
        type: p.isMember ? 'Member' : 'Affiliate',
        nic: p.individualProfile?.nic || '',
        scciId: p.member?.membershipNo || p.scciCode || '',
        enrolled: en?.enrolledDate || '',
        years: yearsBetween(en?.enrolledDate, en?.exitDate),
        standing: STANDING_TEXT[wingStanding(en)],
        fee: d.wingFeeStatus || 'Not recorded',
        phone: p.mobile || '',
        enterprise: biz?.businessName || biz?.tradingName || '',
        gender: p.individualProfile?.gender || '',
        id: p.id,
      };
    }),
  };
}

export function clubFilterNotes(pageData) {
  if (!pageData) return 'none';
  const out = [];
  if (pageData.search) out.push(`search "${pageData.search}"`);
  if (pageData.gender && pageData.gender !== 'ALL') out.push(`gender ${pageData.gender}`);
  if (pageData.status && pageData.status !== 'ALL') out.push(pageData.status === 'ACTIVE' ? 'active members only' : 'alumni only');
  return out.length ? out.join(', ') : 'none';
}

export async function buildClubReport({ ctx, data, options, pageData }) {
  const clubs = WING_ORDER.filter((w) => options.sections.includes(w));
  const parts = options.parts || ['rules', 'chart', 'members'];
  const kit = await createPdfKit({ reportName: 'Club Report', mode: options.mode, chamber: ctx.chamber, generatedBy: ctx.generatedBy });
  const filters = pageData || {};
  clubs.forEach((wing, i) => {
    const items = data.lists.find((l) => l.wing === wing)?.items ?? [];
    const c = clubSummary(wing, items, data.youth, filters);
    if (i === 0) kit.letterhead();
    else kit.newPage({ letterhead: true });
    kit.titleBlock({
      kicker: clubs.length > 1 ? `Club report  |  ${i + 1} of ${clubs.length}` : 'Club report',
      title: c.name,
      metaLines: standardMeta({ generatedAt: kit.generatedAt, generatedBy: ctx.generatedBy, extra: [`Search and filters: ${clubFilterNotes(pageData)}`, `${num(c.rows.length)} members listed`] }),
    });
    let n = 0;
    if (parts.includes('rules')) {
      kit.callout('Rule:', `${c.rule} Fee: ${c.fee}.`);
      kit.kpis([
        { value: num(c.enrolled), label: 'Enrolled', tone: 'blue' },
        { value: `${num(c.male)} / ${num(c.female)}`, label: 'Male / Female', tone: 'gold' },
        { value: `${num(c.members)} / ${num(c.affiliates)}`, label: 'Members / non-member affiliates', tone: 'green' },
        { value: `${num(c.alumni)} / ${num(c.exited)}`, label: 'Alumni / Exited', tone: 'grey' },
      ]);
    }
    if (parts.includes('chart')) {
      const unknown = Math.max(0, items.length - c.male - c.female);
      kit.pair(
        (b) => kit.donutChart({ title: 'Gender split', items: [{ label: 'Male', value: c.male }, { label: 'Female', value: c.female }, ...(unknown ? [{ label: 'Not recorded', value: unknown }] : [])], height: 44, ...b }),
        (b) => kit.barChart({ title: 'Standing', items: [{ label: 'Active', value: c.enrolled }, { label: 'Alumni', value: c.alumni }, { label: 'Exited', value: c.exited }], ...b, height: 44 }),
      );
    }
    if (parts.includes('members')) {
      n += 1;
      kit.section(n, 'Members');
      if (!c.rows.length) kit.none('No members match this selection.');
      else {
        kit.table({
          head: ['Name', 'Type', 'NIC', 'SCCI ID', 'Standing', 'Phone'],
          body: c.rows.map((r) => [r.name, r.type, r.nic, r.scciId, r.standing, r.phone]),
          widths: [3.4, 1.8, 2.8, 3.6, 1.8, 2.4],
          badgeCols: [4],
          fontSize: 7,
        });
        n += 1;
        kit.section(n, 'Enrolment, club fee and enterprise');
        kit.table({
          head: ['Name', 'Enrolled', 'Years in club', 'Club fee', 'Enterprise'],
          body: c.rows.map((r) => [r.name, dmy(r.enrolled), r.years, r.fee, r.enterprise]),
          widths: [3.4, 2, 1.7, 2.4, 4.2],
          align: ['left', 'left', 'right', 'left', 'left'],
          fontSize: 7,
        });
      }
    }
  });
  if (options.includeSignature) {
    await kit.signatureBlock({ signatories: ctx.signatories, signatureMode: options.signatureMode, sealMode: options.sealMode, sealImage: ctx.sealImage });
  }
  return kit.finish();
}
