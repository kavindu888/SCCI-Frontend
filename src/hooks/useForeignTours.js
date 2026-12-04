import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { foreignToursApi } from '@/api/foreignTours.api';
import { parseApiError } from '@/api/client';

export function useForeignTours(params = {}) {
  return useQuery({
    queryKey: ['foreign-tours', params],
    queryFn: () => foreignToursApi.list(params),
  });
}

export function useForeignTour(id) {
  return useQuery({
    queryKey: ['foreign-tours', id],
    queryFn: () => foreignToursApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateForeignTour(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => foreignToursApi.create(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['foreign-tours'] });
      toast.success('Foreign tour record created successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useUpdateForeignTour(id, options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => foreignToursApi.update(id, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['foreign-tours'] });
      queryClient.invalidateQueries({ queryKey: ['foreign-tours', id] });
      toast.success('Foreign tour record updated successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useDeleteForeignTour(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => foreignToursApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['foreign-tours'] });
      toast.success('Foreign tour record deleted');
      options.onSuccess?.();
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useUpdateTourApproval(id, options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => foreignToursApi.updateApproval(id, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['foreign-tours'] });
      queryClient.invalidateQueries({ queryKey: ['foreign-tours', id] });
      toast.success('Tour governance approval updated');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

