import { useMemo } from 'react';
import { useSettings } from '@/hooks/useSettings';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { configuredSignatories } from '@/lib/chamber';

/** Everything a report needs besides its own data: Chamber info, signatories + seal (Admin Settings), who generates it.
 *  The returned object is memoised on the settings data, so it only changes when a setting really changes. */
export function useReportContext() {
  const { value: chamber, isLoading: chamberLoading } = useSettings('Chamber');
  const { value: signatorySettings, isLoading: sigLoading } = useSettings('Signatories');
  const { user } = useCurrentUser();
  const generatedBy = user?.name || user?.fullName || '';
  return useMemo(
    () => ({
      chamber: chamber || {},
      signatories: configuredSignatories(signatorySettings),
      sealImage: signatorySettings?.seal || '',
      generatedBy,
      isLoading: chamberLoading || sigLoading,
    }),
    [chamber, signatorySettings, generatedBy, chamberLoading, sigLoading],
  );
}
