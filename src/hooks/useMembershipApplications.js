import { useQuery } from '@tanstack/react-query';
import * as applicationsApi from '@/api/membershipApplications.api';
import { useApiMutation } from './useApiMutation';

export const useApplication = (id) =>
  useQuery({
    queryKey: ['application', id],
    queryFn: () => applicationsApi.getById(id),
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

export const useSubmitApplication = (id, { onSuccess, onError } = {}) =>
  useApiMutation({
    mutationFn: (payload) => applicationsApi.submit(id, payload),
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
    success: 'Application submitted. It is now under review.',
    onSuccess,
    onError,
  });

const DECISION_TOASTS = {
  Approved: (stage) => (stage === 'Board' ? 'Board approval recorded. Member created.' : 'Committee approval recorded.'),
  NeedsMoreInformation: () => 'Marked as pending further information.',
  NotApproved: () => 'Marked as not approved.',
};

export const useRecordDecision = (id, { onSuccess, onError } = {}) =>
  useApiMutation({
    mutationFn: (payload) => applicationsApi.recordDecision(id, payload),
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
    success: (_data, v) => DECISION_TOASTS[v.decision]?.(v.stage),
    onSuccess,
    onError,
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
    success: (data) => `Activated as member ${data.membershipNo}.`,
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
