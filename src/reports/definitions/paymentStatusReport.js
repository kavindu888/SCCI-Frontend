import { getPaymentStatus } from '@/api/fees.api';

// Payment status (who has paid and who has not): exactly the rows of the panel, with its current filters.
// pageData = { params, filterSummary }.
export const paymentStatusReport = {
  id: 'payment-status',
  title: 'Payment status report',
  fileName: 'Payment_Status',
  sections: [{ id: 'list', label: 'Member list' }],
  sectionsLabel: 'Parts to include',
  sectionNoun: 'part',
  formats: ['pdf', 'xlsx', 'doc'],
  signatureOptional: true,
  defaults: {},
  dataKey: () => 'list',
  async loadData(_options, pageData) {
    return getPaymentStatus({ ...pageData.params, page: 1, pageSize: 5000 });
  },
  async build(args) {
    const b = await import('../builders/paymentStatusBuilder');
    return b.buildPaymentStatus(args);
  },
};
