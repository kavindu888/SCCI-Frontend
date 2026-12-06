import { useQuery } from '@tanstack/react-query';
import * as membersApi from '@/api/members.api';
import { useApiMutation } from './useApiMutation';

export const useMember = (id) =>
  useQuery({ queryKey: ['member', id], queryFn: () => membersApi.getById(id), enabled: Boolean(id) });

export const useMemberLookup = ({ search = '', limit = 20, enabled = true } = {}) =>
  useQuery({
    queryKey: ['members', 'lookup', search, limit],
    queryFn: () => membersApi.lookupMembers({ search, limit }),
    enabled,
    staleTime: 30000,
  });

// `enabled` lets the dashboard skip the call for users without the permission (it would just 403).
export const useArrears = ({ enabled = true } = {}) =>
  useQuery({ queryKey: ['members', 'arrears'], queryFn: membersApi.listInArrears, enabled });

const refreshMember = (memberId) => () => [['member', memberId], ['members', 'arrears']];

export const useScheduleFee = (memberId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (payload) => membersApi.scheduleFee(memberId, payload),
    invalidate: refreshMember(memberId),
    success: 'Fee scheduled',
    onSuccess,
  });

export const useRecordPayment = (memberId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: ({ paymentId, ...payload }) => membersApi.recordPayment(memberId, paymentId, payload),
    invalidate: refreshMember(memberId),
    success: 'Payment recorded',
    onSuccess,
  });

export const useCloseMember = (memberId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (closedDate) => membersApi.close(memberId, closedDate),
    invalidate: refreshMember(memberId),
    success: 'Membership closed',
    onSuccess,
  });

export const useReopenMember = (memberId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (reason) => membersApi.reopen(memberId, reason),
    invalidate: refreshMember(memberId),
    success: 'Membership reopened',
    onSuccess,
  });

export const useChangeRole = (memberId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (role) => membersApi.changeRole(memberId, role),
    invalidate: refreshMember(memberId),
    success: 'Role updated',
    onSuccess,
  });

export const useRenewMember = (memberId, { onSuccess } = {}) =>
  useApiMutation({
    // P5-3: { validityYears, reason }: renewing without a payment is an admin waiver.
    mutationFn: ({ validityYears, reason }) => membersApi.renewMember(memberId, validityYears, reason),
    invalidate: refreshMember(memberId),
    success: 'Membership renewed successfully',
    onSuccess,
  });


// P6b-3: a past payment from a paper file (no invoice, no status change).
export const useAddHistoricalPayment = (memberId, participantId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (payload) => membersApi.addHistoricalPayment(memberId, payload),
    invalidate: () => [['member', memberId], ['participant', participantId], ['change-history', participantId], ['members']],
    success: 'Historical payment added',
    onSuccess,
  });
