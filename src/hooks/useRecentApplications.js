import { useQuery } from '@tanstack/react-query';
import * as applicationsApi from '@/api/membershipApplications.api';

// Open applications waiting for review or a Committee/Board decision, LIVE from the API (never sample data).
// Invalidated on every workflow mutation. An empty list means nothing is waiting.
export const useRecentApplications = ({ enabled = true } = {}) =>
  useQuery({
    queryKey: ['recent-applications'],
    enabled,
    queryFn: async () => {
      const pending = await applicationsApi.list({ status: 'pending' });
      return (Array.isArray(pending) ? pending : [])
        .filter((app) => app.status !== 'Draft')
        .map((app) => ({
          recent: {
            id: app.id,
            displayName: app.participant?.displayName || 'Unnamed applicant',
            category: app.categoryApplied,
          },
          application: app,
        }));
    },
  });
