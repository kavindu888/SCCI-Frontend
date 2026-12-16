import { useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as geoApi from '@/api/geo.api';

export const DEFAULT_DISTRICT = 'Ratnapura';
const GEO_KEY = ['geo'];

const eq = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

// The whole tree is one small call (about 330 DS divisions); it is cached for the session and refreshed after an add / rename.
export function useGeoTree() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: GEO_KEY, queryFn: geoApi.getGeoTree, staleTime: 5 * 60 * 1000 });
  const districts = useMemo(() => query.data?.districts ?? [], [query.data]);

  return useMemo(() => {
    const district = (name) => districts.find((d) => eq(d.name, name));
    const dsList = (districtName) => district(districtName)?.dsDivisions ?? [];
    const ds = (districtName, dsName) => dsList(districtName).find((s) => eq(s.name, dsName));
    return {
      isLoading: query.isLoading,
      districts,
      districtNames: districts.map((d) => d.name),
      dsNames: (districtName) => dsList(districtName).map((s) => s.name),
      gnNames: (districtName, dsName) => (ds(districtName, dsName)?.gnDivisions ?? []).map((g) => g.name),
      dsList,
      gnList: (districtName, dsName) => ds(districtName, dsName)?.gnDivisions ?? [],
      hasDs: (districtName, dsName) => !!ds(districtName, dsName),
      refresh: () => queryClient.invalidateQueries({ queryKey: GEO_KEY }),
    };
  }, [districts, query.isLoading, queryClient]);
}
