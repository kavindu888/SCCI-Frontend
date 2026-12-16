import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSettings, getSettingsHistory, previewSettings, saveSettings } from '@/api/settings.api';

// P5-1: the one way the frontend reads settings. Every number or text that used to be hard-coded comes from here.
export const settingsKey = (section) => ['settings', section];
export const settingsHistoryKey = (section) => ['settings', section, 'history'];

/** { value, version, updatedBy, updatedAt, isLoading, ... } of one settings section. */
export function useSettings(section, options = {}) {
  const query = useQuery({
    queryKey: settingsKey(section),
    queryFn: () => getSettings(section),
    staleTime: 60_000,
    ...options,
  });
  return {
    ...query,
    value: query.data?.value,
    version: query.data?.version,
    updatedBy: query.data?.updatedBy,
    updatedAt: query.data?.updatedAt,
  };
}

/** Saves a whole section. The caller shows the result (one toast per action). */
export function useSaveSettings(section) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => saveSettings(section, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(settingsKey(section), data);
      // A setting drives dashboards, lists and forms: everything on screen is read again from the server (this
      // section's value and change history included), so the change takes effect at once.
      queryClient.invalidateQueries();
    },
  });
}

export function usePreviewSettings(section) {
  return useMutation({ mutationFn: (value) => previewSettings(section, value) });
}

export function useSettingsHistory(section, enabled = true) {
  return useQuery({
    queryKey: settingsHistoryKey(section),
    queryFn: () => getSettingsHistory(section),
    enabled,
  });
}
