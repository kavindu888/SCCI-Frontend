import { useQuery } from '@tanstack/react-query';
import * as dashboardApi from '@/api/dashboard.api';
import { useApiMutation } from './useApiMutation';

export const useDashboardAnalytics = (params = {}, options = {}) =>
  useQuery({
    queryKey: ['dashboard', 'analytics', params],
    queryFn: () => dashboardApi.getDashboardAnalytics(params),
    refetchInterval: 30000, // auto-refresh every 30s
    ...options,
  });

// Dashboard "Awaiting decision" card. Under the ['dashboard', 'analytics'] key, so every submit and decision
// (which already refresh that key) refreshes the counts too.
export const useAwaitingDecision = () =>
  useQuery({
    queryKey: ['dashboard', 'analytics', 'awaiting-decision'],
    queryFn: dashboardApi.getAwaitingDecision,
    refetchInterval: 30000,
  });

// P6: purged records (administrators only); the search runs on the server.
export const usePurgedRecords = (search, { enabled = true } = {}) =>
  useQuery({
    queryKey: ['dashboard', 'purged-records', search ?? ''],
    queryFn: () => dashboardApi.getPurgedRecords(search),
    enabled,
  });

export const useHistoricalReport = (params = {}, options = {}) =>
  useQuery({
    queryKey: ['dashboard', 'historical-report', params],
    queryFn: () => dashboardApi.getHistoricalReport(params),
    enabled: Boolean(params?.startDate && params?.endDate),
    ...options,
  });

export const useRenewMember = ({ onSuccess } = {}) =>
  useApiMutation({
    mutationFn: ({ memberId, ...payload }) => dashboardApi.renewMember(memberId, payload),
    invalidate: () => [['dashboard', 'analytics'], ['members'], ['participant']],
    success: 'Membership successfully renewed!',
    onSuccess,
  });

