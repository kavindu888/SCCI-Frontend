import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { projectsAndEventsApi } from '@/api/projectsAndEvents.api';
import { parseApiError } from '@/api/client';

export function useProjectsAndEvents(params = {}) {
  return useQuery({
    queryKey: ['projects-and-events', params],
    queryFn: () => projectsAndEventsApi.list(params),
  });
}

export function useProjectAndEvent(id) {
  return useQuery({
    queryKey: ['projects-and-events', id],
    queryFn: () => projectsAndEventsApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateProjectAndEvent(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => projectsAndEventsApi.create(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['projects-and-events'] });
      toast.success('Project or event record created successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useUpdateProjectAndEvent(id, options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => projectsAndEventsApi.update(id, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['projects-and-events'] });
      queryClient.invalidateQueries({ queryKey: ['projects-and-events', id] });
      toast.success('Project or event record updated successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useDeleteProjectAndEvent(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => projectsAndEventsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects-and-events'] });
      toast.success('Project record removed');
      options.onSuccess?.();
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

