import { useQuery } from '@tanstack/react-query';
import client from '@/api/client';

// Optional modules B–H (Features:Modules:* on the API). Off until the API says otherwise.
export function useFeatures() {
  return useQuery({
    queryKey: ['features'],
    queryFn: () => client.get('/features').then((res) => res.data),
    staleTime: 5 * 60 * 1000,
  });
}

export function useModuleEnabled(module) {
  const { data } = useFeatures();
  return data?.modules?.[module] === true;
}
