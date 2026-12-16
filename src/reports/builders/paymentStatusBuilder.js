// Payment status: PDF, Excel and Word from the same rows (GET /fees/payment-status, as the panel lists them).
import { numbersText } from '../core/memberNumbers';
import { createPdfKit, standardMeta } from '../core/pdfKit';
import { dmy, num } from '../core/common';
import { formatCurrency } from '@/lib/formatters';
import { PAYMENT_STATUS_LABELS } from '@/components/fees/statusLabels';

const HEAD = ['Name', 'Member No.', 'Category / club', 'Year', 'Amount due', 'Amount paid', 'Status', 'Due date', 'Last payment', 'Recorded by'];
const textRow = (r) => [
  r.displayName, numbersText(r.membershipNo, r.lifeMemberNo), r.lineName, String(r.year), formatCurrency(r.amountDue), formatCurrency(r.amountPaid),
  PAYMENT_STATUS_LABELS[r.status] ?? r.status, dmy(r.dueDate), r.lastPaymentDate ? dmy(r.lastPaymentDate) : '-', r.recordedBy || '-',
];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export async function buildPaymentStatus({ format, ctx, data, options, pageData }) {
  const rows = data.rows ?? [];
  const c = data.counts;
  const meta = [`Filters: ${(pageData.filterSummary ?? []).join('; ') || 'none'}`, `${num(rows.length)} rows`];
  const kpis = [
    { value: c.paid, label: 'Paid', tone: 'green' },
    { value: c.notPaid, label: 'Not paid', tone: 'gold' },
    { value: c.partlyPaid, label: 'Partly paid', tone: 'cyan' },
    { value: c.overdue, label: 'Overdue', tone: 'blue' },
  ];

  if (format === 'doc') {
    const html = `<html><head><meta charset="utf-8"><title>Payment status</title></head><body style="font-family:Arial">
<b style="font-size:14pt">${esc((ctx.chamber?.name || '').toUpperCase())}</b><h2>Payment status</h2>
<p style="font-size:9pt">${meta.map(esc).join(' | ')}. ${kpis.map((k) => `${k.label}: ${k.value}`).join(', ')}.</p>
<table border="1" cellpadding="4" cellspacing="0" width="100%" style="border-collapse:collapse;font-size:9pt"><tr>${HEAD.map((h) => `<th align="left">${esc(h)}</th>`).join('')}</tr>${rows.map((r) => `<tr>${textRow(r).map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</table></body></html>`;
    return new TextEncoder().encode(`﻿${html}`).buffer;
  }

  const cfg = { reportName: 'Payment Status', mode: options.mode, chamber: ctx.chamber, generatedBy: ctx.generatedBy };
  if (format === 'xlsx') {
    const { createXlsxKit } = await import('../core/xlsxKit');
    const kit = await createXlsxKit(cfg);
    const s = kit.sheet({ name: 'Payment status', widths: [28, 38, 30, 8, 14, 14, 14, 12, 13, 26], kicker: 'Fees', title: 'Payment status', meta });
    s.kpis(kpis, 2);
    if (rows.length) {
      s.table({
        head: HEAD,
        rows: rows.map((r) => [r.displayName, numbersText(r.membershipNo, r.lifeMemberNo), r.lineName, String(r.year), r.amountDue, r.amountPaid, PAYMENT_STATUS_LABELS[r.status] ?? r.status, r.dueDate, r.lastPaymentDate || '', r.recordedBy || '']),
        types: ['text', 'text', 'text', 'text', 'dec', 'dec', 'text', 'date', 'date', 'text'],
        filter: true,
        freeze: true,
      });
    } else s.none('No members match this selection.');
    return kit.finish();
  }

  const kit = await createPdfKit({ ...cfg, orientation: 'landscape' });
  kit.letterhead();
  kit.titleBlock({ kicker: 'Fees', title: 'Payment status', metaLines: standardMeta({ generatedAt: kit.generatedAt, generatedBy: ctx.generatedBy, extra: meta }) });
  kit.kpis(kpis.map((k) => ({ ...k, value: num(k.value) })));
  if (rows.length) {
    kit.table({ head: HEAD, body: rows.map(textRow), widths: [3, 2.4, 2.8, 0.9, 1.9, 1.9, 1.6, 1.6, 1.6, 2.4], fontSize: 6.8 });
  } else kit.none('No members match this selection.');
  if (options.includeSignature) {
    await kit.signatureBlock({ signatories: ctx.signatories, signatureMode: options.signatureMode, sealMode: options.sealMode, sealImage: ctx.sealImage });
  }
  return kit.finish();
}
