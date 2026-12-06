import { useQuery } from '@tanstack/react-query';
import * as familyApi from '@/api/family.api';
import { useApiMutation } from './useApiMutation';

export const useLinks = (participantId) =>
  useQuery({ queryKey: ['participant', participantId, 'links'], queryFn: () => familyApi.getLinks(participantId), enabled: Boolean(participantId) });

export const useHandovers = (participantId) =>
  useQuery({ queryKey: ['participant', participantId, 'handovers'], queryFn: () => familyApi.getHandovers(participantId), enabled: Boolean(participantId) });

// The other participant's profile shows the link too, so every participant's links / history are refreshed.
const refresh = () => [['participant'], ['participants']];

export const useAddLink = (participantId, options) =>
  useApiMutation({ mutationFn: (p) => familyApi.addLink(participantId, p), invalidate: refresh, success: 'Family link added.', ...options });
export const useRemoveLink = (participantId, options) =>
  useApiMutation({ mutationFn: ({ linkId, reason }) => familyApi.removeLink(participantId, linkId, reason), invalidate: refresh, success: 'Family link removed.', ...options });
export const useAddHandover = (participantId, options) =>
  useApiMutation({ mutationFn: ({ businessId, ...p }) => familyApi.addHandover(participantId, businessId, p), invalidate: refresh, success: 'Handover recorded.', ...options });
export const useRemoveHandover = (participantId, options) =>
  useApiMutation({ mutationFn: ({ handoverId, reason }) => familyApi.removeHandover(participantId, handoverId, reason), invalidate: refresh, success: 'Handover record removed.', ...options });
