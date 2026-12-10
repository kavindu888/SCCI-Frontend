// Date-Range Audit Report (PDF and Word). Numbers come from GET /dashboard/historical-report (the metrics service).
import { createPdfKit, standardMeta } from '../core/pdfKit';
import { loadLogo } from '../core/assets';
import { dmy, num, pct } from '../core/common';
import { AUDIT_SECTIONS } from '../definitions/auditReport';

/** The report as titled blocks of [label, value] rows: one source for the PDF and the Word file. */
export function auditBlocks(r) {
  const a = r.activity;
  const p = r.position;
  return {
    activity: {
      title: `Activity from ${dmy(r.period.startDate)} to ${dmy(r.period.endDate)}`,
      head: ['Measure', 'Count'],
      rows: [
        ['Applications submitted', num(a.applicationsSubmitted)],
        ['Applications approved by the Board', num(a.boardApproved)],
        ['Applications not approved', num(a.notApproved)],
        ['New members (joined in the period)', num(a.newMembers)],
        ['Deactivated during the period', num(a.deactivated)],
        ['Records deleted', num(a.deleted)],
        ['Net growth (new - deactivated - deleted)', num(a.netGrowth)],
      ],
    },
    position: {
      title: `Position on ${dmy(p.asOf)}`,
      head: ['Measure', 'Count'],
      rows: [
        ['Chamber roll (Active + Grace)', num(p.chamberRoll)],
        ['Active', num(p.active)],
        ['Grace', num(p.grace)],
        ['Arrears', num(p.arrears)],
        ['Pending deactivation', num(p.pendingDeactivation)],
        ['Deactivated (position today)', num(p.deactivated)],
        ['Intake pipeline (open applications)', num(p.intakePipeline)],
        ['Unpaid fees, including overdue', num(p.unpaidCount)],
        ['Overdue fees', num(p.overdueCount)],
        ['Subscriptions ending soon', num(p.endingSoonCount)],
        ['Next-gen youth (% of roll)', pct(p.youthPercent)],
        ["Women Entrepreneurs' Wing (% of roll)", pct(p.womenPercent)],
      ],
    },
    sectors: { title: 'Sector composition (chamber-roll businesses)', head: ['Sector', 'Businesses'], rows: p.sectors.map((s) => [s.label, `${num(s.count)} (${pct(s.percent)})`]) },
    scales: { title: 'Enterprise scale distribution', head: ['Scale', 'Businesses'], rows: p.scales.map((s) => [s.label, `${num(s.count)} (${pct(s.percent)})`]) },
    clubs: {
      title: 'Clubs (current enrolments)',
      head: ['Club', 'Enrolled (male / female)'],
      rows: p.clubs.map((c) => [c.name, `${num(c.total)} (male ${num(c.male)}, female ${num(c.female)})`]),
      footnote: 'Club enrolments include non-member affiliates; percentages are of the chamber roll.',
    },
    velocity: {
      title: 'Month by month',
      head: ['Month', 'Submitted', 'Board approved'],
      rows: (a.velocity ?? []).map((m) => [`${m.month} ${m.year}`, num(m.submitted), num(m.approved)]),
    },
  };
}

export async function buildAuditReport({ format, ctx, data, options }) {
  const chosen = AUDIT_SECTIONS.filter((s) => options.sections.includes(s.id));
  const blocks = auditBlocks(data);
  if (format === 'doc') return buildWord({ ctx, data, options, chosen, blocks });

  const kit = await createPdfKit({ reportName: 'Date-Range Audit Report', mode: options.mode, chamber: ctx.chamber, generatedBy: ctx.generatedBy });
  kit.letterhead();
  kit.titleBlock({
    kicker: 'Audit report',
    title: 'Date-Range Audit Report',
    metaLines: standardMeta({ generatedAt: kit.generatedAt, generatedBy: ctx.generatedBy, extra: [`Period ${dmy(data.period.startDate)} to ${dmy(data.period.endDate)}`, `Position as of ${dmy(data.position.asOf)}`] }),
  });
  chosen.forEach((s, i) => {
    const b = blocks[s.id];
    kit.section(i + 1, b.title);
    if (!b.rows.length) kit.none();
    else {
      kit.table({
        head: b.head,
        body: b.rows,
        widths: b.head.length === 3 ? [3, 2, 2] : [6, 2.4],
        align: b.head.length === 3 ? ['left', 'right', 'right'] : ['left', 'right'],
        fontSize: 8,
      });
    }
    if (b.footnote) kit.note(b.footnote);
  });
  await kit.signatureBlock({ signatories: ctx.signatories, signatureMode: options.signatureMode, sealMode: options.sealMode, sealImage: ctx.sealImage });
  return kit.finish();
}

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

/** Word export (HTML opened by Word), restyled: real logo, chamber lines from settings, same blocks, signature block. */
async function buildWord({ ctx, data, options, chosen, blocks }) {
  const logo = await loadLogo(options.mode === 'bw' ? 'bw' : 'colour');
  const ch = ctx.chamber || {};
  const lines = [ch.legalStatus, ch.headOffice, [ch.hotline && `Hotline: ${ch.hotline}`, ch.email && `Email: ${ch.email}`, ch.website && `Web: ${ch.website}`].filter(Boolean).join('   |   ')].filter((x) => x && String(x).trim());
  const head = options.mode === 'bw' ? '#3A3A3A' : '#1B3E9C';
  const table = (b) =>
    `<h3 style="color:${head};font-family:Arial">${esc(b.title)}</h3><table border="1" cellpadding="5" cellspacing="0" width="100%" style="border-collapse:collapse;font-family:Arial;font-size:10pt"><tr>${b.head.map((h) => `<th align="left" style="background:${head};color:#fff">${esc(h)}</th>`).join('')}</tr>${b.rows.map((r, i) => `<tr style="background:${i % 2 ? '#F4F6FB' : '#fff'}">${r.map((c, k) => `<td align="${k ? 'right' : 'left'}">${esc(c)}</td>`).join('')}</tr>`).join('')}</table>${b.footnote ? `<p style="font-size:8pt;color:#555">${esc(b.footnote)}</p>` : ''}`;
  const sigs = ctx.signatories.length ? ctx.signatories : [{ name: '', title: 'Authorised signatory' }, { name: '', title: 'Authorised signatory' }];
  const sigHtml = `<table width="100%" style="margin-top:36px;font-family:Arial"><tr>${sigs.slice(0, 2).map((s) => `<td width="50%">${options.signatureMode === 'digital' && s.signature ? `<img src="${s.signature}" height="50"/><br/>` : '<br/><br/><br/>'}______________________________<br/><b>${esc(s.name)}</b><br/>${esc(s.title)}</td>`).join('')}</tr></table>`;
  const html = `<html><head><meta charset="utf-8"><title>Audit report</title></head><body style="font-family:Arial">
<table width="100%"><tr><td width="130"><img src="${logo.dataUrl}" width="120"/></td><td><b style="font-size:14pt;color:${head}">${esc((ch.name || '').toUpperCase())}</b><br/><span style="font-size:8pt;color:#555">${lines.map(esc).join('<br/>')}</span></td></tr></table><hr style="border:1px solid ${head}"/>
<h2 style="font-family:Arial">Date-Range Audit Report</h2><p style="font-size:9pt;color:#555">Period ${esc(dmy(data.period.startDate))} to ${esc(dmy(data.period.endDate))}. Generated ${esc(new Date().toLocaleString('en-GB'))}${ctx.generatedBy ? ` by ${esc(ctx.generatedBy)}` : ''}. Confidential.</p>
${chosen.map((s) => table(blocks[s.id])).join('')}${sigHtml}</body></html>`;
  return new TextEncoder().encode(`\uFEFF${html}`).buffer;
}
