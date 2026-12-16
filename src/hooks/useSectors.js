import { useQuery } from '@tanstack/react-query';
import { listSectors } from '@/api/sectors.api';

export const sectorsKey = ['sectors'];

export function useSectors() {
  return useQuery({ queryKey: sectorsKey, queryFn: listSectors, staleTime: 30_000 });
}

/** The names a form offers: the sectors open to new registrations, plus the value the record already has. */
export function useSectorOptions(current) {
  const { data = [] } = useSectors();
  const names = data.filter((s) => s.isActive).map((s) => s.name);
  return current && !names.some((n) => n.toLowerCase() === current.toLowerCase()) ? [...names, current] : names;
}
