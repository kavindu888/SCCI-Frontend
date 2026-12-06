import toast from 'react-hot-toast';
import { apiErrorMessage } from '@/api/client';

// P6b-4: a duplicate NIC / BR number is refused by the API with the record that already has it. Show the message
// with a link to that record. Returns true when the error was a duplicate (so the default toast is skipped).
export function duplicateToast(error) {
  const e = error?.response?.data?.error;
  if (!e?.existingId) return false;
  toast.error(
    () => (
      <span data-testid="duplicate-toast">
        {apiErrorMessage(error)}{' '}
        <a href={`/participants/${e.existingId}`} className="font-semibold underline" data-testid="duplicate-link">
          Open existing record
        </a>
      </span>
    ),
    { id: `duplicate-${e.existingId}`, duration: 10000 },
  );
  return true;
}
