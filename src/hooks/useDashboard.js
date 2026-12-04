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

