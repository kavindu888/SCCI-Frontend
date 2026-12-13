import { numbersText } from '../core/memberNumbers';
import { createPdfKit, standardMeta } from '../core/pdfKit';
import { num } from '../core/common';

const HEAD = ['#', 'Business', 'Reg. No.', 'Participant / member', 'Number', 'Sector', 'Turnover (Mn)', 'Employees', 'Scale', 'Member status'];

const rows = (items) =>
  items.map((b, i) => [
    i + 1, b.businessName || '', b.registrationNo || '', b.participantName, numbersText(b.memberNo, b.lifeMemberNo, b.participantCode || ''), b.sector,
    b.turnoverMillions ?? '', b.employees ?? '', b.manualScale ? `${b.scale} (manual)` : b.scale, b.memberStatus || 'Not a member',
  ]);

const notes = (pageData) => {
  const q = pageData.query;
  const parts = [pageData.scopeLabel];
  if (q.tier) parts.push(`scale ${q.tier}`);
  if (q.sector) parts.push(`sector ${q.sector}`);
  if (q.search) parts.push(`search "${q.search}"`);
  return `Selection: ${parts.join(', ')}`;
};

const summaryItems = (data) => data.counts.map((c) => ({ label: c.tier, value: c.count }));

export async function buildScaleXlsx({ ctx, data, options, pageData }) {
  const { createXlsxKit } = await import('../core/xlsxKit');
  const kit = await createXlsxKit({ reportName: 'Businesses by scale', mode: options.mode, chamber: ctx.chamber, generatedBy: ctx.generatedBy });
  const meta = [notes(pageData)];
  if (options.sections.includes('summary')) {
    const s = kit.sheet({ name: 'Summary', widths: [28, 16], kicker: 'Enterprise scale', title: 'Businesses by scale', meta });
    s.table({ head: ['Scale', 'Businesses'], rows: summaryItems(data).map((x) => [x.label, x.value]), types: ['text', 'int'] });
    s.note('The counts cover every business of the chosen group; the list also follows the scale, sector and search filters.');
  }
  if (options.sections.includes('list')) {
    const m = kit.sheet({ name: 'Businesses', widths: [5, 30, 16, 28, 16, 28, 14, 11, 18, 18], kicker: 'Enterprise scale', title: 'Business list', meta: [...meta, `${num(data.items.length)} businesses listed`] });
    if (!data.items.length) m.none('No business matches this selection.');
    else m.table({ head: HEAD, rows: rows(data.items), types: ['int', 'text', 'text', 'text', 'text', 'text', 'dec', 'int', 'text', 'text'], filter: true, freeze: true });
  }
  return kit.finish();
}

export async function buildScaleReport({ ctx, data, options, pageData }) {
  const kit = await createPdfKit({ reportName: 'Businesses by scale', mode: options.mode, chamber: ctx.chamber, generatedBy: ctx.generatedBy, orientation: 'landscape' });
  kit.letterhead();
  kit.titleBlock({
    kicker: 'Enterprise scale',
    title: 'Businesses by scale',
    metaLines: standardMeta({ generatedAt: kit.generatedAt, generatedBy: ctx.generatedBy, extra: [notes(pageData), `${num(data.items.length)} businesses listed`] }),
  });
  let n = 0;
  if (options.sections.includes('summary')) {
    n += 1;
    kit.section(n, 'Counts per scale');
    kit.summaryTable({ items: summaryItems(data), head: ['Scale', 'Businesses', '% of total'] });
  }
  if (options.sections.includes('list')) {
    n += 1;
    kit.section(n, 'Businesses');
    if (!data.items.length) kit.none('No business matches this selection.');
    else kit.table({ head: HEAD, body: rows(data.items), widths: [0.8, 3.6, 2.2, 3.4, 2.4, 3, 1.8, 1.6, 2, 2.2], fontSize: 7 });
  }
  if (options.includeSignature) {
    await kit.signatureBlock({ signatories: ctx.signatories, signatureMode: options.signatureMode, sealMode: options.sealMode, sealImage: ctx.sealImage });
  }
  return kit.finish();
}
