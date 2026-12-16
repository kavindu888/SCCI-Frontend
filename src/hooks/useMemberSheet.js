import { useQuery } from '@tanstack/react-query';
import { useApiMutation } from '@/hooks/useApiMutation';
import * as api from '@/api/registrationDocuments.api';

const key = (participantId) => ['member-sheet', participantId];

/** The saved sheet of a registration (null when none). Only asked for Association / Corporate registrations. */
export const useMemberSheet = (participantId, enabled = true) =>
  useQuery({
    queryKey: key(participantId),
    queryFn: () => api.getMemberSheet(participantId).then((r) => r.document),
    enabled: Boolean(participantId) && enabled,
  });

export const useUploadMemberSheet = (participantId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (file) => api.uploadMemberSheet(participantId, file),
    invalidate: () => [key(participantId)],
    success: 'Details sheet saved',
    onSuccess,
  });

export const useReplaceMemberSheet = (participantId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: (file) => api.replaceMemberSheet(participantId, file),
    invalidate: () => [key(participantId)],
    success: 'Details sheet replaced',
    onSuccess,
  });

export const useDeleteMemberSheet = (participantId, { onSuccess } = {}) =>
  useApiMutation({
    mutationFn: () => api.deleteMemberSheet(participantId),
    invalidate: () => [key(participantId)],
    success: 'Details sheet deleted',
    onSuccess,
  });
