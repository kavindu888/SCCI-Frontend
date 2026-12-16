// Participant dossier (membership file). Every word and number comes from the participant record, its history or the
// Chamber settings; unchosen sections do not appear and an empty section says "None recorded".
import { wingSpelling } from '@/lib/fees';
import { createPdfKit, fmtDateTime, standardMeta } from '../core/pdfKit';
import { prepareImage } from '../core/assets';
import { amt, dmy, money, num } from '../core/common';
import { DOSSIER_SECTIONS } from '../definitions/dossierReport';
import { formatCategory, humanize } from '@/lib/formatters';
import { registrationLabel, registrationValue } from '@/lib/codes';

const clean = (v) => (v === null || v === undefined ? '' : String(v).trim());
const join = (parts, sep = ' / ') => parts.filter((x) => x !== false && x !== null && x !== undefined).map(clean).filter(Boolean).join(sep);
const initialsOf = (name) =>
  clean(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

const yearsBetween = (from, to) => {
  if (!from) return '';
  const a = new Date(`${String(from).slice(0, 10)}T00:00:00`);
  const b = to ? new Date(`${String(to).slice(0, 10)}T00:00:00`) : new Date();
  const y = (b - a) / (365.25 * 24 * 3600 * 1000);
  return y < 0 ? '' : y.toFixed(1);
};

const chamberRoles = (roles) => {
  if (!roles) return '';
  if (Array.isArray(roles)) return roles.filter(Boolean).join(', ');
  try {
    const parsed = JSON.parse(roles);
    return Array.isArray(parsed) ? parsed.filter(Boolean).join(', ') : clean(parsed);
  } catch {
    return String(roles).replace(/[[\]"']/g, '').trim();
  }
};

/** Scale text with the manual-override marker; the reason is listed under the table. */
const scaleText = (b) => {
  const s = clean(b.sizeCategory);
  if (!s) return 'Not classified';
  return b.isManualScaleOverride ? `${s} (manual override)` : s;
};

const turnoverText = (b) => (b.annualTurnoverMillions !== null && b.annualTurnoverMillions !== undefined ? `LKR ${num(b.annualTurnoverMillions)} Mn` : '');

function outstandingOf(payments) {
  return payments.filter((p) => p.status === 'Due' || p.status === 'Overdue').reduce((s, p) => s + (parseFloat(p.amount) || 0), 0);
}

const SECTION_FNS = {
  membership(kit, { participant: p }) {
    const m = p.member;
    const apps = p.membershipApplications || [];
    const latest = [...apps].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
    const payments = m?.payments || [];
    const outstanding = outstandingOf(payments);
    const rows = [
      ['Member No.', m?.membershipNo || 'Not a member yet'],
      ...(m?.lifeMemberNo ? [['Life Member No.', m.lifeMemberNo]] : []),
      ['Request No.', latest?.requestNo || p.scciCode || ''],
    ];
    if (m) {
      rows.push(
        ['Category', formatCategory(m.category)],
        ['Status', humanize(m.status)],
        ['Member since', dmy(m.joinDate)],
        ['Valid until', dmy(m.validUntil)],
        ['Chamber role', humanize(m.role)],
        ['Last renewed', dmy(m.lastRenewedDate)],
        ['Outstanding', money(outstanding)],
        ['Billing', outstanding > 0 ? 'Payment due' : 'Fully settled'],
      );
      if (m.oldMembershipNo) rows.push(['Old member No.', m.oldMembershipNo]);
      if (m.paperFileReference) rows.push(['Paper file ref.', m.paperFileReference]);
      if (m.numberHistory) rows.push(['Number history', m.numberHistory]);
      if (m.additionalDetails) rows.push(['Additional details', m.additionalDetails]);
      if (m.closedDate) rows.push(['Closed on', dmy(m.closedDate)]);
    } else {
      rows.push(['Standing', humanize(p.membershipStandingKey)], ['Record status', p.isActive === false ? 'Deactivated' : 'Active']);
    }
    kit.kv(rows, { labelW: 22 });
  },

  profile(kit, { participant: p }) {
    const ind = p.individualProfile;
    const org = p.organisationProfile;
    const rows = [['Full name', p.displayName], ['Participant type', clean(p.type)]];
    if (ind) {
      rows.push(
        ['Title', ind.title],
        ['Gender', ind.gender],
        [registrationLabel(p.type), ind.nic || registrationValue(p.identifier)],
        ['Date of birth', dmy(ind.dateOfBirth)],
        ['Marital status', ind.maritalStatus],
      );
      if (ind.spouseName || ind.spouseContact) rows.push(['Spouse', ind.spouseName], ['Spouse contact', ind.spouseContact]);
      if (ind.nomineeName) {
        rows.push(['Nominee', ind.nomineeName], ['Nominee relationship', ind.nomineeRelationship], ['Nominee contact', ind.nomineeContact]);
        if (ind.nomineeNic) rows.push(['Nominee NIC', ind.nomineeNic]);
        if (ind.nomineeAddress) rows.push(['Nominee address', ind.nomineeAddress]);
      }
    } else if (org) {
      rows.push(
        [registrationLabel(p.type), registrationValue(org.registrationNo || p.identifier)],
        ['Registered name', org.registeredName],
        ['Trading name', org.tradingName],
        ['Legal status', org.legalStatus],
        ['Incorporated', dmy(org.incorporationDate)],
        ['Trade classification', org.tradeClassification],
        ['Association type', org.associationType],
        ['Organisation type', org.organisationType],
        ['Corporate form', org.corporateForm],
        ['Branch details', org.branchDetails],
      );
    }
    rows.push(
      ['Mobile', p.mobile],
      ['WhatsApp / Viber', p.whatsappOrViber],
      ['Email', p.email || 'Not provided'],
      ['Telephone', p.telephone],
      ['Website', p.website],
      ['District', p.district],
    );
    const div = join([p.dsDivision && `DS ${p.dsDivision}`, p.gnDivision && `GN ${p.gnDivision}`], ', ');
    if (div) rows.push(['Divisions', div]);
    if (clean(p.serviceRegional)) rows.push(['Region', p.serviceRegional]);
    const roles = wingSpelling(chamberRoles(p.chamberRoles));
    if (roles) rows.push(['Chamber roles', roles]);
    if (p.parentParticipant) rows.push(['Linked sponsor', join([p.parentParticipant.displayName, p.parentParticipant.identifier && `(${p.parentParticipant.identifier})`], ' ')]);
    if ((p.secondGenAffiliates || []).length) rows.push(['Next-gen affiliates', `${p.secondGenAffiliates.length} enrolled`]);
    rows.push({ label: 'Address', value: p.address, full: true });
    kit.kv(rows.filter((r) => (Array.isArray(r) ? clean(r[1]) !== '' : true)), { labelW: 27 });
  },

  businesses(kit, { participant: p }) {
    const list = p.businessProfiles || [];
    if (!list.length) return kit.none();
    kit.table({
      head: ['Enterprise', 'BR No.', 'Sector', 'Scale', 'Turnover', 'Staff'],
      body: list.map((b) => [b.businessName + (b.tradingName ? ` (${b.tradingName})` : ''), b.businessRegistrationNo, b.sector, scaleText(b), turnoverText(b), b.employeeCount]),
      widths: [3.6, 2.6, 2.8, 2.2, 2.2, 1],
      align: ['left', 'left', 'left', 'left', 'left', 'right'],
      fontSize: 7.6,
    });
    list
      .filter((b) => b.isManualScaleOverride)
      .forEach((b) => kit.note(`${b.businessName}: scale set manually to ${b.sizeCategory}${b.scaleOverrideReason ? `. Reason: ${b.scaleOverrideReason}` : ''}${b.scaleOverrideBy ? ` (by ${b.scaleOverrideBy}${b.scaleOverrideAt ? `, ${dmy(b.scaleOverrideAt)}` : ''})` : ''}.`));
    list.forEach((b) => {
      const accounts = b.bankAccounts || [];
      const statutory = b.statutoryCompliances || [];
      if (accounts.length) {
        kit.note(`${b.businessName}: bank accounts`, { weight: 'semi', color: 'ink' });
        kit.table({
          head: ['Bank', 'Branch', 'Account No.', 'Account name'],
          body: accounts.map((a) => [a.bankName, a.branch, a.accountNumber, a.accountName || a.accountHolderName]),
          widths: [3, 3, 3, 3],
          fontSize: 7.4,
        });
      }
      if (statutory.length) {
        kit.note(`${b.businessName}: statutory compliance`, { weight: 'semi', color: 'ink' });
        kit.table({
          head: ['Responsibility', 'Paid up to', 'Details'],
          body: statutory.map((s) => [humanize(s.responsibilityType), s.paidUpToYear ? `${s.paidUpToMonth ? `${String(s.paidUpToMonth).padStart(2, '0')}/` : ''}${s.paidUpToYear}` : '', s.details]),
          widths: [3, 2, 5],
          fontSize: 7.4,
        });
      }
    });
  },

  representatives(kit, { participant: p }) {
    const list = p.representatives || [];
    if (!list.length) return kit.none();
    kit.table({
      head: ['Name', 'Role', 'Designation', 'Contact', 'NIC / ID', 'Ownership'],
      body: list.map((r) => [r.isParticipant ? `${r.name} (participant)` : r.name, humanize(r.role), r.designation, r.contactNo, r.nic, r.ownershipPercentage != null ? `${r.ownershipPercentage}%` : '']),
      widths: [3.2, 2, 2.2, 2.2, 2.4, 1.6],
      fontSize: 7.6,
    });
  },

  wings(kit, { participant: p }) {
    const list = p.wingEnrollments || [];
    if (!list.length) return kit.none();
    kit.table({
      head: ['Wing / club', 'Enrolled', 'Years', 'Status', 'Club fee', 'Notes'],
      body: list.map((w) => {
        const d = w.wingData || {};
        const fee = d.wingFeeAmount ? `${money(d.wingFeeAmount)}${d.wingFeeStatus ? ` (${d.wingFeeStatus})` : ''}${d.wingFeeReceiptNo ? `, receipt ${d.wingFeeReceiptNo}` : ''}` : d.wingFeeStatus || '';
        const notes = join([d.businessSector && `Sector: ${d.businessSector}`, w.disabilityType && `Accessibility: ${w.disabilityType}`, d.enterpriseFocus && `Focus: ${d.enterpriseFocus}`, w.isAlumni && `Alumni${w.exitDate ? ` on ${dmy(w.exitDate)}` : ''}${w.exitReason ? ` (${w.exitReason})` : ''}`], '; ');
        return [humanize(w.wingType), dmy(w.enrolledDate || w.enrollmentDate), yearsBetween(w.enrolledDate || w.enrollmentDate, w.exitDate), w.isAlumni ? 'Alumni' : w.isActive !== false ? 'Active' : 'Inactive', fee || 'Not recorded', notes];
      }),
      widths: [2.8, 1.8, 1, 1.5, 2.8, 3.4],
      align: ['left', 'left', 'right', 'left', 'left', 'left'],
      badgeCols: [3],
      fontSize: 7.4,
    });
  },

  billing(kit, { participant: p }) {
    const payments = p.member?.payments || [];
    if (!p.member) return kit.none('Not a member yet, so no membership billing exists.');
    const paid = payments.filter((x) => x.status === 'Paid').reduce((s, x) => s + (parseFloat(x.amount) || 0), 0);
    const out = outstandingOf(payments);
    kit.kpis([
      { value: money(paid), label: 'Settled / paid', tone: 'green' },
      { value: money(out), label: 'Outstanding', tone: out > 0 ? 'red' : 'grey' },
      { value: num(payments.length), label: 'Fee lines on the account', tone: 'blue' },
    ]);
    if (!payments.length) return kit.none('No fee lines recorded.');
    const sorted = [...payments].sort((a, b) => (a.year ?? 0) - (b.year ?? 0) || String(a.dueDate).localeCompare(String(b.dueDate)));
    kit.table({
      head: ['Fee', 'Year', 'Amount (LKR)', 'Due date', 'Status'],
      body: sorted.map((x) => [humanize(x.type), x.year, amt(x.amount), dmy(x.dueDate), x.status]),
      widths: [3, 1.2, 2.4, 2, 2],
      align: ['left', 'left', 'right', 'left', 'left'],
      badgeCols: [4],
      fontSize: 7.8,
    });
  },

  documents(kit, { participant: p, photoUrl }) {
    const rows = [];
    rows.push(['Member photo', 'Photo', photoUrl ? 'On file' : 'Missing']);
    (p.documentSlots || []).forEach((s) => rows.push([s.label, humanize(s.kind), humanize(s.state) + (s.fileName ? ` (${s.fileName})` : '')]));
    (p.documents || []).forEach((d) => rows.push([d.label, 'Other document', `On file${d.fileName ? ` (${d.fileName})` : ''}`]));
    kit.table({ head: ['Document', 'Type', 'Status'], body: rows, widths: [4, 2.4, 3.4], fontSize: 7.8 });
  },

  applications(kit, { participant: p }) {
    const apps = p.membershipApplications || [];
    if (!apps.length) return kit.none();
    kit.table({
      head: ['Request No.', 'Member No.', 'Category', 'Status', 'Submitted', 'Eligibility'],
      body: apps.map((a) => [a.requestNo, a.resultingMembershipNo, formatCategory(a.categoryApplied), humanize(a.status), dmy(a.submittedDate), humanize(a.eligibility)]),
      widths: [2.6, 2.6, 2.4, 2.4, 1.8, 1.8],
      badgeCols: [3],
      fontSize: 7.6,
    });
    apps.forEach((a) => {
      const bits = [];
      if ((a.reasonsToJoin || []).length) bits.push(`Reasons to join: ${a.reasonsToJoin.join(', ')}`);
      if (a.proposerMembershipNo) bits.push(`Proposer: ${a.proposerMembershipNo}`);
      if (a.eligibilityNotes) bits.push(`Eligibility notes: ${a.eligibilityNotes}`);
      if (bits.length) kit.note(`${a.requestNo}. ${bits.join('. ')}.`);
    });
  },

  stagehistory(kit, { participant: p }) {
    const rows = [];
    (p.membershipApplications || []).forEach((a) => (a.approvalSteps || []).forEach((s) => rows.push({ a, s })));
    if (!rows.length) return kit.none();
    rows.sort((x, y) => String(x.s.createdAt).localeCompare(String(y.s.createdAt)));
    kit.table({
      head: ['Date', 'Request No.', 'Stage', 'Decision', 'Moved', 'Recorded by', 'Comments'],
      body: rows.map(({ a, s }) => [dmy(s.meetingDate || s.createdAt), a.requestNo, humanize(s.stepType), humanize(s.decision), s.fromStatus || s.toStatus ? `${humanize(s.fromStatus)} to ${humanize(s.toStatus)}` : '', s.recordedBy, join([s.meetingNo && `Meeting ${s.meetingNo}`, s.comments], '. ')]),
      widths: [2, 2.6, 1.7, 1.7, 2.6, 1.7, 2.2],
      fontSize: 7.2,
    });
  },

  audit(kit, { history }) {
    if (!history.length) return kit.none();
    kit.table({
      head: ['When', 'By', 'Action', 'Field', 'Change', 'Reason'],
      body: history.map((h) => [fmtDateTime(h.at), h.changedBy, humanize(h.action), h.field, join([clean(h.oldValue), clean(h.newValue)], ' to '), h.reason]),
      widths: [2.2, 2.2, 1.9, 2.8, 2.4, 3.8],
      fontSize: 7,
    });
  },

  ledger(kit, { participant: p }) {
    const payments = (p.member?.payments || []).filter((x) => x.status === 'Paid');
    if (!payments.length) return kit.none();
    const sorted = [...payments].sort((a, b) => String(a.paidDate).localeCompare(String(b.paidDate)));
    kit.table({
      head: ['Paid on', 'Fee', 'Year', 'Amount (LKR)', 'Method', 'Receipt No.', 'Notes'],
      body: sorted.map((x) => [dmy(x.paidDate), humanize(x.type), x.year, amt(x.amount), humanize(x.paymentMethod), x.receiptNo, join([x.isLegacy && 'Legacy payment', x.isHistorical && 'Historical entry', x.notes], '. ')]),
      widths: [1.8, 2.8, 1, 2.2, 1.5, 2.6, 2.4],
      align: ['left', 'left', 'left', 'right', 'left', 'left', 'left'],
      fontSize: 7.4,
    });
  },
};

export async function buildDossierReport({ ctx, data, options }) {
  const p = data.participant;
  const kit = await createPdfKit({ reportName: 'Membership Dossier', mode: options.mode, chamber: ctx.chamber, generatedBy: ctx.generatedBy });
  const chosen = DOSSIER_SECTIONS.filter((s) => options.sections.includes(s.id));
  const grey = options.mode === 'bw';
  const photo = data.photoUrl ? await prepareImage(data.photoUrl, { grey, aspect: 35 / 45, maxPx: 700 }) : null;

  kit.letterhead();
  const m = p.member;
  const badges = [
    { text: m ? humanize(m.status) : p.isActive === false ? 'Deactivated' : 'Applicant' },
    ...(m ? [{ text: formatCategory(m.category), tone: 'info' }] : []),
    ...((p.businessProfiles || []).filter((b) => b.isPrimary && b.sizeCategory).slice(0, 1).map((b) => ({ text: `${b.sizeCategory} enterprise`, tone: 'warn' }))),
  ];
  kit.titleBlock({
    kicker: 'Membership dossier',
    title: p.displayName,
    badges,
    metaRight: 192,
    metaLeft: 132,
    metaLines: standardMeta({ generatedAt: kit.generatedAt, generatedBy: ctx.generatedBy, extra: [chosen.length === DOSSIER_SECTIONS.length ? 'Sections: all' : `Sections: ${chosen.length} of ${DOSSIER_SECTIONS.length}`] }),
  });
  // passport photo box (35 x 45 mm), top right of page 1; neat initials placeholder when there is no photo
  const photoY = Math.max(kit.y - 4, 62);
  kit.photoBox({ x: 192 - 35, y: photoY, image: photo, initials: initialsOf(p.displayName) });
  kit.reserveRight(35, photoY + 45 + 8);
  kit.y = Math.max(kit.y - 2, photoY - 1);

  chosen.forEach((s, i) => {
    kit.section(i + 1, s.label);
    SECTION_FNS[s.id](kit, data);
  });

  await kit.signatureBlock({ signatories: ctx.signatories, signatureMode: options.signatureMode, sealMode: options.sealMode, sealImage: ctx.sealImage });
  return kit.finish();
}
