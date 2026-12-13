import { keepPreviousData, useQuery } from '@tanstack/react-query';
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
export const useAwaitingDecision = (paging) =>
  useQuery({
    queryKey: ['dashboard', 'analytics', 'awaiting-decision', paging],
    queryFn: () => dashboardApi.getAwaitingDecision(paging),
    refetchInterval: 30000,
    placeholderData: keepPreviousData, // the current page stays on screen while the next one loads
  });

// P6: purged records (administrators only); the search runs on the server.
export const usePurgedRecords = (search, paging, { enabled = true } = {}) =>
  useQuery({
    queryKey: ['dashboard', 'purged-records', search ?? '', paging],
    queryFn: () => dashboardApi.getPurgedRecords(search, paging),
    enabled,
    placeholderData: keepPreviousData, // also keeps the filter box in place while a search loads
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

