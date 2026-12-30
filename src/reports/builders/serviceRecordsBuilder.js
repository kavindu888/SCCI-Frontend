import { createPdfKit, standardMeta } from '../core/pdfKit';
import { num } from '../core/common';
import { isoToDisplay } from '@/lib/dates';

const HEAD = ['#', 'Date', 'Person', 'Number / NIC', 'Member / non-member', 'Category', 'Service', 'Free / paid', 'Amount (LKR)', 'Description'];

const who = (r) => (r.personType === 'Member' ? 'Member' : r.nowMember ? 'Non-member (now a member)' : 'Non-member');
const rows = (items, date) =>
  items.map((r, i) => [
    i + 1, date(r.dateGiven), r.person, r.number || r.nic || '', who(r), r.category, r.service, r.isPaid ? 'Paid' : 'Free',
    r.amount ?? '', r.description || '',
  ]);

const notes = ({ query, catalog }) => {
  const parts = [];
  const category = catalog.find((c) => c.id === query.categoryId);
  if (category) parts.push(`category ${category.name}`);
  const service = catalog.flatMap((c) => c.services).find((s) => s.id === query.serviceTypeId);
  if (service) parts.push(`service ${service.name}`);
  if (query.from) parts.push(`from ${isoToDisplay(query.from)}`);
  if (query.to) parts.push(`to ${isoToDisplay(query.to)}`);
  if (query.person) parts.push(query.person === 'member' ? 'members only' : 'non-members only');
  if (query.payment) parts.push(`${query.payment} only`);
  if (query.search) parts.push(`search "${query.search}"`);
  return `Selection: ${parts.length ? parts.join(', ') : 'all service records'}`;
};

export async function buildServiceRecordsXlsx({ ctx, data, options, pageData }) {
  const { createXlsxKit } = await import('../core/xlsxKit');
  const kit = await createXlsxKit({ reportName: 'Service records', mode: options.mode, chamber: ctx.chamber, generatedBy: ctx.generatedBy });
  const s = kit.sheet({
    name: 'Service records', widths: [5, 12, 28, 18, 18, 22, 28, 11, 14, 40], kicker: 'Services', title: 'Service records',
    meta: [notes(pageData), `${num(data.items.length)} records listed`],
  });
  if (!data.items.length) s.none('No service record matches this selection.');
  else s.table({ head: HEAD, rows: rows(data.items, (d) => d), types: ['int', 'date', 'text', 'text', 'text', 'text', 'text', 'text', 'dec', 'text'], filter: true, freeze: true });
  return kit.finish();
}

export async function buildServiceRecordsReport({ ctx, data, options, pageData }) {
  const kit = await createPdfKit({ reportName: 'Service records', mode: options.mode, chamber: ctx.chamber, generatedBy: ctx.generatedBy, orientation: 'landscape' });
  kit.letterhead();
  kit.titleBlock({
    kicker: 'Services',
    title: 'Service records',
    metaLines: standardMeta({ generatedAt: kit.generatedAt, generatedBy: ctx.generatedBy, extra: [notes(pageData), `${num(data.items.length)} records listed`] }),
  });
  kit.section(1, 'Service records');
  if (!data.items.length) kit.none('No service record matches this selection.');
  else kit.table({ head: HEAD, body: rows(data.items, isoToDisplay), widths: [0.7, 2, 3.2, 2.4, 2.3, 2.5, 3, 1.5, 1.8, 3.6], fontSize: 7 });
  if (options.includeSignature) {
    await kit.signatureBlock({ signatories: ctx.signatories, signatureMode: options.signatureMode, sealMode: options.sealMode, sealImage: ctx.sealImage });
  }
  return kit.finish();
}
