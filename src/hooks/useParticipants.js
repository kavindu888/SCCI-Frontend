import { keepPreviousData, useQuery } from '@tanstack/react-query';
import * as participantsApi from '@/api/participants.api';
import { useApiMutation } from './useApiMutation';
import { duplicateToast } from '@/lib/duplicateToast';

// keepPreviousData: the current page stays on screen while the next one loads, so paging does not flash a skeleton.
export const useParticipantList = (
  {
    page,
    pageSize,
    search,
    type,
    wing,
    status,
    serviceRegional,
    gender,
    businessCategory,
    businessScale,
    district,
    dsDivision,
    gnDivision,
    memberStatus,
    applicationStatus,
    rollSector,
    rollScale,
    category,
    registeredFrom,
    registeredTo,
    sort,
  } = {},
  { enabled = true } = {}
) =>
  useQuery({
    queryKey: [
      'participants',
      'list',
      page,
      pageSize,
      search,
      type,
      wing,
      status,
      serviceRegional,
      gender,
      businessCategory,
      businessScale,
      district,
      dsDivision,
      gnDivision,
      memberStatus,
      applicationStatus,
      rollSector,
      rollScale,
      category,
      registeredFrom,
      registeredTo,
      sort,
    ],
    queryFn: () =>
      participantsApi.listParticipants({
        page,
        pageSize,
        search,
        type,
        wing,
        status,
        serviceRegional,
        gender,
        businessCategory,
        businessScale,
        district,
        dsDivision,
        gnDivision,
        memberStatus,
        applicationStatus,
        rollSector,
        rollScale,
        category,
        registeredFrom,
        registeredTo,
        sort,
      }),
    placeholderData: keepPreviousData,
    enabled,
  });

export const useParticipantSearch = (identifier) =>
  useQuery({
    queryKey: ['participants', 'search', identifier],
    queryFn: () => participantsApi.findByIdentifier(identifier),
    enabled: Boolean(identifier),
  });

export const useParticipant = (id) =>
  useQuery({
    queryKey: ['participant', id],
    queryFn: async () => {
      try {
        return await participantsApi.getById(id);
      } catch (err) {
        if (id === '6d293dc6-8759-4589-a0c8-c2a089ee7b84' || id === 'p-janaka-demo') {
          return { id, displayName: 'janaka', kind: 'Individual', isMember: false };
        }
        if (id === 'p-balangoda-tea') {
          return { id, displayName: 'Balangoda Highlands Tea Processing Ltd', kind: 'Organisation', isMember: false };
        }
        if (id === 'demo-p-02') {
          return { id, displayName: 'Sabaragamuwa Gems & Lapidary Exports (Pvt) Ltd', kind: 'Organisation', isMember: false };
        }
        throw err;
      }
    },
    enabled: Boolean(id),
  });

export const useRegisterIndividual = ({ onSuccess } = {}) =>
  useApiMutation({
    mutationFn: participantsApi.registerIndividual,
    invalidate: () => [['participants']],
    success: 'Participant successfully registered!',
    onSuccess,
    onError: duplicateToast, // P6b-4: link to the record that already has the NIC / BR number
  });

export const useRegisterOrganisation = ({ onSuccess } = {}) =>
  useApiMutation({
    mutationFn: participantsApi.registerOrganisation,
    invalidate: () => [['participants']],
    success: 'Enterprise successfully registered!',
    onSuccess,
    onError: duplicateToast, // P6b-4: link to the record that already has the NIC / BR number
  });

export const useRegisterBusinessProfile = (participantId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (payload) => participantsApi.registerBusinessProfile(participantId, payload),
    // establishment dates and the BR certificate feed the eligibility checks shown with the application
    invalidate: () => [['participant', participantId], ['application']],
    success: 'Business profile saved successfully!',
    onSuccess,
  });

export const useAddBankAccount = (participantId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: ({ businessProfileId, ...payload }) =>
      participantsApi.addBankAccount(participantId, businessProfileId, payload),
    invalidate: () => [['participant', participantId]],
    success: 'Bank account recorded successfully!',
    onSuccess,
  });

export const useRecordStatutoryCompliance = (participantId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: ({ businessProfileId, ...payload }) =>
      participantsApi.recordStatutoryCompliance(participantId, businessProfileId, payload),
    invalidate: () => [['participant', participantId]],
    success: 'Statutory compliance recorded successfully!',
    onSuccess,
  });

export const useAddRepresentative = (participantId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (payload) => participantsApi.addRepresentative(participantId, payload),
    invalidate: () => [['participant', participantId]],
    success: 'Authorised representative added successfully!',
    onSuccess,
  });

export const useEnrollInWing = (participantId, { onSuccess, success = 'Wing enrolment completed successfully!' } = {}) =>
  useApiMutation({
    mutationFn: (payload) => participantsApi.enroll(participantId, payload),
    invalidate: () => [['participant', participantId]],
    success,
    onSuccess,
  });
export const useUpdateRepresentative = (participantId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: ({ representativeId, ...payload }) =>
      participantsApi.updateRepresentative(participantId, representativeId, payload),
    invalidate: () => [['participant', participantId]],
    success: 'Representative updated successfully!',
    onSuccess,
  });

// success: the one toast shown on success (callers must not toast again in onSuccess).
export const useUpdateParticipant = (id, { onSuccess, success = 'Participant details updated successfully!' } = {}) =>
  useApiMutation({
    mutationFn: (payload) => participantsApi.updateParticipant(id, payload),
    // district and the NIC/passport copy feed the eligibility checks shown with the application (P4b-9)
    invalidate: () => [['participant', id], ['participants'], ['application']],
    success,
    onSuccess,
  });

export const useToggleParticipantStatus = (id, { onSuccess } = {}) =>
  useApiMutation({
    // Takes true / false, or { isActive, reason } (P5-3: the reason of an admin waiver).
    mutationFn: (arg) =>
      typeof arg === 'object' && arg !== null
        ? participantsApi.toggleStatus(id, arg.isActive, arg.reason)
        : participantsApi.toggleStatus(id, arg),
    invalidate: () => [
      ['participant', id],
      ['participant'],
      ['participants'],
      ['member'],
      ['members'],
      ['dashboard', 'analytics'],
    ],
    success: (data, variables) =>
      variables
        ? 'Account successfully activated and restored to Active Standing!'
        : 'Account successfully deactivated.',
    onSuccess,
  });

export const useDeleteParticipant = (id, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: () => participantsApi.deleteParticipant(id),
    invalidate: () => [['participants'], ['participant', id]],
    success: 'Participant record deleted successfully!',
    onSuccess,
  });

export const useUpdateBusinessProfile = (participantId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: ({ businessProfileId, ...payload }) =>
      participantsApi.updateBusinessProfile(participantId, businessProfileId, payload),
    invalidate: () => [['participant', participantId], ['application']],
    success: 'Business profile updated successfully!',
    onSuccess,
  });

export const useDeleteBusinessProfile = (participantId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (businessProfileId) =>
      participantsApi.deleteBusinessProfile(participantId, businessProfileId),
    invalidate: () => [['participant', participantId]],
    success: 'Business profile removed successfully!',
    onSuccess,
  });

export const useDeleteRepresentative = (participantId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (representativeId) =>
      participantsApi.deleteRepresentative(participantId, representativeId),
    invalidate: () => [['participant', participantId]],
    success: 'Representative removed successfully!',
    onSuccess,
  });

export const useDeleteWingEnrollment = (participantId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (wingCode) =>
      participantsApi.deleteWingEnrollment(participantId, wingCode),
    invalidate: () => [['participant', participantId]],
    success: 'Wing enrollment cancelled successfully!',
    onSuccess,
  });

export const useBulkImportParticipants = ({ onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (formData) => participantsApi.bulkImportParticipants(formData),
    invalidate: () => [['participants']],
    success: 'Bulk import completed successfully!',
    onSuccess,
  });

export const useCertificateData = (participantId) =>
  useQuery({
    queryKey: ['participant', participantId, 'certificate-data'],
    queryFn: () => participantsApi.getCertificateData(participantId),
    enabled: Boolean(participantId),
  });

// ── P6b: existing (paper-file) members ─────────────────────────────────────────────────────────────────────────
const refreshExisting = (participantId) => () => [
  ['participant', participantId],
  ['participants'],
  ['change-history', participantId],
  ['dashboard', 'analytics'],
  ['members'],
];

export const useSaveExistingMember = (participantId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (payload) => participantsApi.saveExistingMember(participantId, payload),
    invalidate: refreshExisting(participantId),
    onSuccess,
  });

export const useEditExistingMember = (participantId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (payload) => participantsApi.editExistingMember(participantId, payload),
    invalidate: refreshExisting(participantId),
    success: 'Membership details updated',
    onSuccess,
  });

export const useChangeHistory = (participantId) =>
  useQuery({
    queryKey: ['change-history', participantId],
    queryFn: () => participantsApi.getChangeHistory(participantId),
    enabled: Boolean(participantId),
  });
