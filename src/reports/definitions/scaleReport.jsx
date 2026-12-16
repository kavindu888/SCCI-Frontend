import { getScaleBusinesses } from '@/api/scale.api';

// Businesses by scale, honouring the page's scope, scale, sector, search and sort.
export const scaleReport = {
  id: 'businesses-by-scale',
  title: 'Businesses by scale',
  fileName: 'Businesses_By_Scale',
  sections: [
    { id: 'summary', label: 'Counts per scale' },
    { id: 'list', label: 'Business list' },
  ],
  formats: ['pdf', 'xlsx'],
  signatureOptional: true,
  dataKey: (o) => [...o.sections].join(','),
  async loadData(_options, pageData) {
    // Every page of the list: the API gives at most 5000 rows at a time.
    const first = await getScaleBusinesses({ ...pageData.query, page: 1, pageSize: 5000 });
    const items = [...first.items];
    for (let page = 2; items.length < first.total; page += 1) {
      const next = await getScaleBusinesses({ ...pageData.query, page, pageSize: 5000 });
      if (!next.items.length) break;
      items.push(...next.items);
    }
    return { ...first, items };
  },
  async build(args) {
    const b = await import('../builders/scaleBuilder');
    return args.format === 'xlsx' ? b.buildScaleXlsx(args) : b.buildScaleReport(args);
  },
};
