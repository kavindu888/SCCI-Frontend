import { useQuery } from '@tanstack/react-query';
import { classifyScale } from '@/api/scale.api';

const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) || Number(v) < 0 ? null : Number(v));

/** The size the saved rules give for these numbers (the same engine that stores it). */
export function useCalculatedScale(turnoverMillions, employees) {
  const staff = num(employees);
  const input = { turnoverMillions: num(turnoverMillions), employees: staff == null ? null : Math.trunc(staff) };
  const hasInput = input.turnoverMillions != null || input.employees != null;
  const { data } = useQuery({
    queryKey: ['scale', 'classify', input],
    queryFn: () => classifyScale(input),
    enabled: hasInput,
    staleTime: 30_000,
  });
  return { tier: hasInput ? data?.tier ?? null : null, explanation: hasInput ? data?.explanation ?? '' : '' };
}
