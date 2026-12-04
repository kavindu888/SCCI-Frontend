import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { setStoredAvatar, setToken } from '@/lib/auth';
import {
  getAdminSettings,
  updateAdminSettings,
  updateChamberPolicy,
  getFeeSettings,
  updateFeeSettings,
  deleteFeeSchedule,
  getScaleThresholds,
  updateScaleThresholds,
  recalculateScale,
  evaluateLifecycle,
  getSignatorySettings,
  updateSignatorySettings,
} from '@/api/adminSettings.api';

export const ADMIN_SETTINGS_KEY = ['admin', 'settings'];
export const FEE_SETTINGS_KEY = ['admin', 'settings', 'fees'];
export const SCALE_THRESHOLDS_KEY = ['admin', 'settings', 'scale-thresholds'];
export const SIGNATORY_SETTINGS_KEY = ['admin', 'settings', 'signatories'];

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

export function useUpdateChamberPolicy(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateChamberPolicy,
    onSuccess: (data) => {
      queryClient.setQueryData(ADMIN_SETTINGS_KEY, (prev) => ({
        ...prev,
        policy: data.policy,
      }));
      toast.success(data.message || 'Chamber policies and wing rules updated successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const msg = err.response?.data?.error?.message || err.message || 'Failed to update policy settings';
      toast.error(msg);
      options.onError?.(err);
    },
  });
}

export function useScaleThresholds(options = {}) {
  return useQuery({
    queryKey: SCALE_THRESHOLDS_KEY,
    queryFn: getScaleThresholds,
    ...options,
  });
}

export function useUpdateScaleThresholds(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateScaleThresholds,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: SCALE_THRESHOLDS_KEY });
      queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_KEY });
      queryClient.invalidateQueries({ queryKey: ['participants'] });
      toast.success(data.message || `Thresholds updated and ${data.updatedBusinessesCount || 0} business(es) recalculated!`);
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const msg = err.response?.data?.error?.message || err.message || 'Failed to update scale thresholds';
      toast.error(msg);
      options.onError?.(err);
    },
  });
}

export function useRecalculateScale(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: recalculateScale,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['participants'] });
      toast.success(data.message || `Successfully recalculated ${data.updatedCount || 0} business(es)!`);
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const msg = err.response?.data?.error?.message || err.message || 'Failed to recalculate scale';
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
      queryClient.invalidateQueries({ queryKey: FEE_SETTINGS_KEY });
      queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_KEY });
      toast.success(data.message || 'Fee prices updated successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const msg = err.response?.data?.error?.message || err.message || 'Failed to update fee settings';
      toast.error(msg);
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

export function useSignatorySettings(options = {}) {
  return useQuery({
    queryKey: SIGNATORY_SETTINGS_KEY,
    queryFn: getSignatorySettings,
    ...options,
  });
}

export function useUpdateSignatorySettings(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateSignatorySettings,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: SIGNATORY_SETTINGS_KEY });
      queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_KEY });
      toast.success(data.message || 'Chamber signatories and official seal updated successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const msg = err.response?.data?.error?.message || err.message || 'Failed to update signatories';
      toast.error(msg);
      options.onError?.(err);
    },
  });
}

