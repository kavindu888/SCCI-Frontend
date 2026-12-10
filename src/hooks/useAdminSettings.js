import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { setStoredAvatar, setToken } from '@/lib/auth';
import {
  getAdminSettings,
  updateAdminSettings,
  getFeeSettings,
  updateFeeSettings,
  deleteFeeSchedule,
  evaluateLifecycle,
} from '@/api/adminSettings.api';

export const ADMIN_SETTINGS_KEY = ['admin', 'settings'];
export const FEE_SETTINGS_KEY = ['admin', 'settings', 'fees'];

export function useAdminSettings(options = {}) {
  return useQuery({
    queryKey: ADMIN_SETTINGS_KEY,
    queryFn: getAdminSettings,
    ...options,
  });
}

export function useUpdateAdminSettings(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminSettings,
    onSuccess: (data) => {
      queryClient.setQueryData(ADMIN_SETTINGS_KEY, (prev) => ({
        ...prev,
        profile: data.profile,
      }));
      if (data.token) {
        setToken(data.token);
      }
      if (data.profile) {
        setStoredAvatar(data.profile.avatarUrl || null);
      }
      toast.success(data.message || 'Administrator profile updated successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const msg = err.response?.data?.error?.message || err.message || 'Failed to update admin settings';
      toast.error(msg);
      options.onError?.(err);
    },
  });
}

export function useFeeSettings(options = {}) {
  return useQuery({
    queryKey: FEE_SETTINGS_KEY,
    queryFn: getFeeSettings,
    ...options,
  });
}

export function useUpdateFeeSettings(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateFeeSettings,
    onSuccess: (data) => {
      // The API answers with the saved fee table: show it at once, then reload.
      if (data.feeSettings) queryClient.setQueryData(FEE_SETTINGS_KEY, data.feeSettings);
      queryClient.invalidateQueries({ queryKey: FEE_SETTINGS_KEY });
      queryClient.invalidateQueries({ queryKey: ['settings', 'Fees'] }); // P5-7: fee change history
      queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_KEY });
      if (!options.ownMessages) toast.success(data.message || 'Fee prices updated successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const msg = err.response?.data?.error?.message || err.message || 'Failed to update fee settings';
      if (!options.ownMessages) toast.error(msg); // P5-7: the fee form shows the API message inline
      options.onError?.(err);
    },
  });
}

export function useDeleteFeeSchedule(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ category, year }) => deleteFeeSchedule(category, year),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: FEE_SETTINGS_KEY });
      queryClient.invalidateQueries({ queryKey: ['settings', 'Fees'] });
      queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_KEY });
      toast.success(data.message || 'Fee schedule deleted successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const msg = err.response?.data?.error?.message || err.message || 'Failed to delete fee schedule';
      toast.error(msg);
      options.onError?.(err);
    },
  });
}

export function useEvaluateLifecycle(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: evaluateLifecycle,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['participants'] });
      toast.success(data.message || 'Membership lifecycle evaluated successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const msg = err.response?.data?.error?.message || err.message || 'Failed to evaluate lifecycle';
      toast.error(msg);
      options.onError?.(err);
    },
  });
}

