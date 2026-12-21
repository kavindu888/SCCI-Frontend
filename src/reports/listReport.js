import { createPdfKit, standardMeta } from './core/pdfKit';
import { num } from './core/common';
import { isoToDisplay } from '@/lib/dates';

/**
 * One definition for a simple "table of rows" export (Excel + PDF) of a filtered list page.
 * cfg: id, title, fileName, kicker, head[], widths[] (xlsx), pdfWidths[], types[], fetchPage(query, page, pageSize) -> { items, total },
 *      rowsOf(items, date), notes(pageData), empty
 */
export function makeListReport(cfg) {
  return {
    id: cfg.id,
    title: cfg.title,
    fileName: cfg.fileName,
    sections: [{ id: 'list', label: cfg.title }],
    formats: ['pdf', 'xlsx'],
    signatureOptional: true,
    dataKey: () => 'list',
    async loadData(_options, pageData) {
      const items = [];
      for (let page = 1; ; page += 1) {
        const next = await cfg.fetchPage(pageData.query, page, 5000);
        items.push(...next.items);
        if (items.length >= next.total || !next.items.length) return { items };
      }
    },
    async build({ ctx, data, options, pageData, format }) {
      const notes = [cfg.notes(pageData), `${num(data.items.length)} listed`];
      if (format === 'xlsx') {
        const { createXlsxKit } = await import('./core/xlsxKit');
        const kit = await createXlsxKit({ reportName: cfg.title, mode: options.mode, chamber: ctx.chamber, generatedBy: ctx.generatedBy, vendorMark: cfg.vendorMark });
        const s = kit.sheet({ name: cfg.title.slice(0, 31), widths: cfg.widths, kicker: cfg.kicker, title: cfg.title, meta: notes });
        if (!data.items.length) s.none(cfg.empty);
        else s.table({ head: cfg.head, rows: cfg.rowsOf(data.items, (d) => d || '', format), types: cfg.types, filter: true, freeze: true });
        return kit.finish();
      }
      const kit = await createPdfKit({ reportName: cfg.title, mode: options.mode, chamber: ctx.chamber, generatedBy: ctx.generatedBy, orientation: 'landscape', vendorMark: cfg.vendorMark });
      kit.letterhead();
      kit.titleBlock({ kicker: cfg.kicker, title: cfg.title, metaLines: standardMeta({ generatedAt: kit.generatedAt, generatedBy: ctx.generatedBy, extra: notes }) });
      kit.section(1, cfg.title);
      if (!data.items.length) kit.none(cfg.empty);
      else kit.table({ head: cfg.head, body: cfg.rowsOf(data.items, (d) => (d ? isoToDisplay(d) : ''), format), widths: cfg.pdfWidths, fontSize: cfg.fontSize ?? 7 });
      if (options.includeSignature) {
        await kit.signatureBlock({ signatories: ctx.signatories, signatureMode: options.signatureMode, sealMode: options.sealMode, sealImage: ctx.sealImage });
      }
      return kit.finish();
    },
  };
}
