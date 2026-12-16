import { listServiceRecords } from '@/api/services.api';

// The service records list, honouring every filter of the Services page.
export const serviceRecordsReport = {
  id: 'service-records',
  title: 'Service records',
  fileName: 'Service_Records',
  sections: [{ id: 'list', label: 'Service records' }],
  formats: ['pdf', 'xlsx'],
  signatureOptional: true,
  dataKey: () => 'list',
  async loadData(_options, pageData) {
    const items = [];
    for (let page = 1; ; page += 1) {
      const next = await listServiceRecords({ ...pageData.query, page, pageSize: 5000 });
      items.push(...next.items);
      if (items.length >= next.total || !next.items.length) return { items };
    }
  },
  async build(args) {
    const b = await import('../builders/serviceRecordsBuilder');
    return args.format === 'xlsx' ? b.buildServiceRecordsXlsx(args) : b.buildServiceRecordsReport(args);
  },
};
