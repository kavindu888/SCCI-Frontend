import { useQuery } from '@tanstack/react-query';
import * as applicationsApi from '@/api/membershipApplications.api';
import { useApiMutation } from './useApiMutation';

export const SAMPLE_APP_DETAILS = {
  '08df2a6e-c2d3-4449-ba65-a57ea5c31983': {
    id: '08df2a6e-c2d3-4449-ba65-a57ea5c31983',
    participantId: '6d293dc6-8759-4589-a0c8-c2a089ee7b84',
    categoryApplied: 'IndividualWomen',
    status: 'UnderReview',
    eligibility: 'Eligible',
    eligibilityNotes: 'Verified national identity and enterprise registration. Eligible for Women Wing Chamber status.',
    submittedDate: '2026-11-03',
    reasonsToJoin: ['Access to Chamber Trade Missions', 'Women Entrepreneurship Wing Mentorship', 'Regional Business Networking'],
    supportingDocuments: [
      { id: 'doc-1', documentType: 'NationalIdentityCard', fileName: 'NIC_Janaka_197508852125.pdf', verificationStatus: 'Verified' },
      { id: 'doc-2', documentType: 'BusinessRegistration', fileName: 'BR_Registration_Extract.pdf', verificationStatus: 'Verified' },
    ],
    approvalSteps: [],
  },
  '274a5dac-cf1b-47b1-817b-c0fee9b4e99f': {
    id: '274a5dac-cf1b-47b1-817b-c0fee9b4e99f',
    participantId: 'p-balangoda-tea',
    categoryApplied: 'Corporate',
    status: 'UnderReview',
    eligibility: 'Eligible',
    eligibilityNotes: 'Corporate certificate of incorporation & board resolution verified.',
    submittedDate: '2026-11-01',
    reasonsToJoin: ['Export market facilitation', 'Industrial training academy programmes', 'Chamber certification of origin'],
    supportingDocuments: [
      { id: 'doc-3', documentType: 'CertificateOfIncorporation', fileName: 'Cert_Incorporation_PV77661.pdf', verificationStatus: 'Verified' },
      { id: 'doc-4', documentType: 'BoardResolution', fileName: 'Board_Resolution_Nominee.pdf', verificationStatus: 'Verified' },
    ],
    approvalSteps: [],
  },
  'demo-app-02': {
    id: 'demo-app-02',
    participantId: 'demo-p-02',
    categoryApplied: 'Corporate',
    status: 'CommitteeApproved',
    eligibility: 'Eligible',
    eligibilityNotes: 'Approved unanimously by Membership Development Committee on preliminary screening.',
    submittedDate: '2026-10-29',
    reasonsToJoin: ['Chamber Export certification & international trade fairs'],
    supportingDocuments: [
      { id: 'doc-5', documentType: 'CertificateOfIncorporation', fileName: 'Cert_Incorporation_PV94656.pdf', verificationStatus: 'Verified' },
    ],
    approvalSteps: [
      {
        id: 'step-1',
        stepType: 'MembershipDevelopmentCommittee',
        decision: 'Approved',
        comments: 'Recommended unanimously by the Committee for Board approval.',
        decidedAt: '2026-10-31',
      },
    ],
  },
};

export const useApplication = (id) =>
  useQuery({
    queryKey: ['application', id],
    queryFn: async () => {
      try {
        return await applicationsApi.getById(id);
      } catch (err) {
        if (SAMPLE_APP_DETAILS[id]) {
          return SAMPLE_APP_DETAILS[id];
        }
        throw err;
      }
    },
    enabled: Boolean(id),
  });

export const useDraftApplication = ({ onSuccess } = {}) =>
  useApiMutation({
    mutationFn: ({ participantId, categoryApplied, categoryData }) =>
      applicationsApi.draft(participantId, categoryApplied, categoryData),
    invalidate: (_data, { participantId }) => [
      ['participant', participantId],
      ['participant'],
      ['participants'],
      ['applications'],
    ],
    success: 'Membership application created successfully!',
    onSuccess,
  });

// Every application mutation refreshes the application (server status drives the wizard).
const refreshApplication = (id) => () => [
  ['application', id],
  ['participant'],
  ['participants'],
];

export const useAddReason = (id, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (reason) => applicationsApi.addReason(id, reason),
    invalidate: refreshApplication(id),
    success: 'Reason to join recorded successfully!',
    onSuccess,
  });

export const useRemoveReason = (id, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (reason) => applicationsApi.removeReason(id, reason),
    invalidate: refreshApplication(id),
    success: 'Reason to join removed successfully!',
    onSuccess,
  });

export const useAttachDocument = (id, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (payload) => applicationsApi.attachDocument(id, payload),
    invalidate: refreshApplication(id),
    success: 'Supporting document uploaded successfully!',
    onSuccess,
  });

export const useDeleteDocument = (id, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (documentId) => applicationsApi.deleteDocument(id, documentId),
    invalidate: refreshApplication(id),
    success: 'Document deleted successfully!',
    onSuccess,
  });

export const useNominateProposer = (id, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (representativeId) => applicationsApi.nominateProposer(id, representativeId),
    invalidate: () => [
      ['application', id],
      ['participant'],
      ['participants'],
    ],
    success: 'Chamber proposer nominated successfully!',
    onSuccess,
  });

export const useSubmitApplication = (id, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: () => applicationsApi.submit(id),
    invalidate: () => [
      ['application', id],
      ['participant'],
      ['participants'],
      ['recent-applications'],
    ],
    success: 'Application submitted for Executive review!',
    onSuccess,
  });

export const useRecordEligibility = (id, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (payload) => applicationsApi.recordEligibility(id, payload),
    invalidate: () => [
      ['application', id],
      ['participant'],
      ['participants'],
      ['recent-applications'],
    ],
    success: 'Eligibility status confirmed successfully!',
    onSuccess,
  });

export const useRecordApproval = (id, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (payload) => applicationsApi.recordApproval(id, payload),
    invalidate: () => [
      ['application', id],
      ['application'],
      ['applications'],
      ['participant'],
      ['participants'],
      ['recent-applications'],
      ['dashboard', 'analytics'],
      ['members'],
    ],
    success: 'Executive approval decision recorded successfully!',
    onSuccess,
  });

export const useApproveApplication = (id, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (membershipNo) => applicationsApi.approve(id, membershipNo),
    invalidate: () => [
      ['application', id],
      ['application'],
      ['applications'],
      ['participant'],
      ['participants'],
      ['recent-applications'],
      ['dashboard', 'analytics'],
      ['members'],
    ],
    success: 'Application approved and member created',
    onSuccess,
  });

export const useAdminOverrideActivate = (id, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (payload) => applicationsApi.adminOverrideActivate(id, payload),
    invalidate: () => [
      ['application', id],
      ['application'],
      ['applications'],
      ['participant'],
      ['participants'],
      ['recent-applications'],
      ['dashboard', 'analytics'],
      ['members'],
    ],
    success: 'Admin Override completed! Participant immediately activated as Member.',
    onSuccess,
  });

export const useUpdateDraftApplication = (id, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (payload) => applicationsApi.updateDraft(id, payload),
    invalidate: refreshApplication(id),
    success: 'Application criteria updated successfully!',
    onSuccess,
  });

export const useDeleteDraftApplication = (id, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (overrideId) => applicationsApi.deleteDraft(overrideId || id),
    invalidate: () => [['applications'], ['participant']],
    success: 'Draft application deleted successfully.',
    onSuccess,
  });
