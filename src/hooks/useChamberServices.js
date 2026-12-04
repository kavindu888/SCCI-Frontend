import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { chamberServicesApi } from '@/api/chamberServices.api';
import { parseApiError } from '@/api/client';

export function useChamberServices(params = {}) {
  return useQuery({
    queryKey: ['chamber-services', params],
    queryFn: () => chamberServicesApi.list(params),
  });
}

export function useChamberService(id) {
  return useQuery({
    queryKey: ['chamber-services', id],
    queryFn: () => chamberServicesApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateChamberService(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => chamberServicesApi.create(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['chamber-services'] });
      toast.success('Chamber service record created successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useUpdateChamberService(id, options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => chamberServicesApi.update(id, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['chamber-services'] });
      queryClient.invalidateQueries({ queryKey: ['chamber-services', id] });
      toast.success('Chamber service record updated successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useDeleteChamberService(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => chamberServicesApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chamber-services'] });
      toast.success('Chamber service record deleted');
      options.onSuccess?.();
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
    },
  });
}

export function useAddServiceParticipant(serviceId, options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => chamberServicesApi.addParticipant(serviceId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chamber-services', serviceId] });
      queryClient.invalidateQueries({ queryKey: ['chamber-services'] });
      toast.success('Participant added to service');
      options.onSuccess?.();
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
    },
  });
}

export function useRemoveServiceParticipant(serviceId, options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (participantId) => chamberServicesApi.removeParticipant(serviceId, participantId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chamber-services', serviceId] });
      queryClient.invalidateQueries({ queryKey: ['chamber-services'] });
      toast.success('Participant removed from service');
      options.onSuccess?.();
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
    },
  });
}

