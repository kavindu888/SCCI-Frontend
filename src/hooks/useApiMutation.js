import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { apiErrorMessage } from '@/api/client';

// Shared shape for every mutation hook: run the API call, toast the outcome, invalidate the given
// query keys, then hand control back to the caller's onSuccess (navigation etc. lives in pages).
//   invalidate: (data, variables) => array of queryKeys
//   success:    string | (data, variables) => string
//   onError:    (error) => true when the caller showed the error itself (no toast)
export function useApiMutation({ mutationFn, invalidate, success, onSuccess, onError }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: async (data, variables) => {
      const keys = invalidate ? invalidate(data, variables) : [];
      await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      const message = typeof success === 'function' ? success(data, variables) : success;
      if (message) toast.success(message);
      onSuccess?.(data, variables);
    },
    onError: (error, variables) => {
      if (onError?.(error, variables) === true) return;
      toast.error(apiErrorMessage(error));
    },
  });
}
