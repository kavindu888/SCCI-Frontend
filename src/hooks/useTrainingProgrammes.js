import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { trainingProgrammesApi } from '@/api/trainingProgrammes.api';
import { parseApiError } from '@/api/client';

export function useTrainingProgrammes(params = {}) {
  return useQuery({
    queryKey: ['training-programmes', params],
    queryFn: () => trainingProgrammesApi.list(params),
  });
}

export function useTrainingProgramme(id) {
  return useQuery({
    queryKey: ['training-programmes', id],
    queryFn: () => trainingProgrammesApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateTrainingProgramme(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => trainingProgrammesApi.create(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['training-programmes'] });
      toast.success('Training programme created successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useUpdateTrainingProgramme(id, options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => trainingProgrammesApi.update(id, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['training-programmes'] });
      queryClient.invalidateQueries({ queryKey: ['training-programmes', id] });
      toast.success('Training programme updated successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useDeleteTrainingProgramme(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => trainingProgrammesApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['training-programmes'] });
      toast.success('Training programme deleted');
      options.onSuccess?.();
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
    },
  });
}

