import { useSettings } from '@/hooks/useSettings';
import { chamberName, configuredSignatories, isChamberConfigured } from '@/lib/chamber';

/** P5-6: the chamber details and signatories every document header reads. */
export function useChamber() {
  const { value: chamber, isLoading } = useSettings('Chamber');
  const { value: signatorySettings, isLoading: sigLoading } = useSettings('Signatories');
  return {
    chamber,
    name: chamberName(chamber),
    configured: isChamberConfigured(chamber),
    signatorySettings,
    signatories: configuredSignatories(signatorySettings),
    isLoading: isLoading || sigLoading,
  };
}
