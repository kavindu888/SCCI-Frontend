import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { lobbyingActivitiesApi } from '@/api/lobbyingActivities.api';
import { parseApiError } from '@/api/client';

export function useLobbyingActivities(params = {}) {
  return useQuery({
    queryKey: ['lobbying-activities', params],
    queryFn: () => lobbyingActivitiesApi.list(params),
  });
}

export function useLobbyingActivity(id) {
  return useQuery({
    queryKey: ['lobbying-activities', id],
    queryFn: () => lobbyingActivitiesApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateLobbyingActivity(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => lobbyingActivitiesApi.create(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['lobbying-activities'] });
      toast.success('Lobbying & networking activity recorded successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useUpdateLobbyingActivity(id, options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => lobbyingActivitiesApi.update(id, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['lobbying-activities'] });
      queryClient.invalidateQueries({ queryKey: ['lobbying-activities', id] });
      toast.success('Activity updated successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useDeleteLobbyingActivity(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => lobbyingActivitiesApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lobbying-activities'] });
      toast.success('Activity record removed');
      options.onSuccess?.();
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useUpdateLobbyingApproval(id, options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => lobbyingActivitiesApi.updateApproval(id, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['lobbying-activities'] });
      queryClient.invalidateQueries({ queryKey: ['lobbying-activities', id] });
      toast.success('Approval status updated successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

