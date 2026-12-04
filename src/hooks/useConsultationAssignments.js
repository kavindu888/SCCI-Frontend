import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { consultationAssignmentsApi } from '@/api/consultationAssignments.api';
import { parseApiError } from '@/api/client';

export function useConsultationAssignments(params = {}) {
  return useQuery({
    queryKey: ['consultation-assignments', params],
    queryFn: () => consultationAssignmentsApi.list(params),
  });
}

export function useConsultationAssignment(id) {
  return useQuery({
    queryKey: ['consultation-assignments', id],
    queryFn: () => consultationAssignmentsApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateConsultationAssignment(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => consultationAssignmentsApi.create(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['consultation-assignments'] });
      toast.success('Consultation diagnostic assignment created successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useUpdateConsultationAssignment(id, options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => consultationAssignmentsApi.update(id, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['consultation-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['consultation-assignments', id] });
      toast.success('Consultation assignment updated successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useDeleteConsultationAssignment(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => consultationAssignmentsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['consultation-assignments'] });
      toast.success('Consultation record deleted');
      options.onSuccess?.();
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useUpdateConsultationApproval(id, options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => consultationAssignmentsApi.updateApproval(id, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['consultation-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['consultation-assignments', id] });
      toast.success('Consultation governance sign-off updated');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

