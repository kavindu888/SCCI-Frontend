import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { setStoredAvatar, setToken } from '@/lib/auth';
import {
  getAdminSettings,
  updateAdminSettings,
  getFeeSettings,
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

