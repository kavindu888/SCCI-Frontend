import { useQuery, useQueryClient } from '@tanstack/react-query';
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
    success: (data) =>
      ({
        UnderReview: 'Resubmitted. Returned to the Committee.',
        CommitteeApproved: 'Resubmitted. Returned to the Board.',
      })[data?.status] ?? 'Submitted. Waiting for the Eligibility decision.',
    onSuccess,
    onError,
  });

const DECISION_TOASTS = {
  Approved: (stage) => (stage === 'Board' ? 'Board approval recorded. Member created.' : `${stage} approval recorded.`),
  NeedsMoreInformation: () => 'Marked as pending further information.',
  NotApproved: () => 'Marked as not approved.',
};

export const useRecordDecision = (id, { onSuccess, onError } = {}) => {
  const queryClient = useQueryClient();
  return useApiMutation({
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
    onError: (error) => {
      if (error?.response?.status === 409) queryClient.invalidateQueries({ queryKey: ['application', id] });
      return onError?.(error);
    },
  });
};

export const useSkipStages = (id, { onSuccess } = {}) => {
  const queryClient = useQueryClient();
  return useApiMutation({
    mutationFn: (payload) => applicationsApi.skipStages(id, payload),
    invalidate: () => [['application'], ['applications'], ['participant'], ['participants'], ['recent-applications'], ['dashboard']],
    success: (_data, v) => `Skipped to ${v.to}.`,
    onSuccess,
    onError: (error) => {
      if (error?.response?.status === 409) queryClient.invalidateQueries({ queryKey: ['application', id] });
      return false;
    },
  });
};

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

export const useReviseDecision = (id, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (payload) => applicationsApi.reviseDecision(id, payload),
    invalidate: () => [['application'], ['applications'], ['participant'], ['participants'], ['members'], ['member'], ['dashboard'], ['missing-details']],
    success: 'Decision changed and logged.',
    onSuccess,
  });
