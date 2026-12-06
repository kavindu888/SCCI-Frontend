import { getApplicationTrackingId } from '@/lib/formatters';
import { chipTone } from '@/components/common/Chip';

/**
 * P6: the number of a membership application. Before Board approval (Draft, Under review, Pending further information,
 * Committee approved) and when Not approved: the request number SCCI-A-YYYY-NNNN. After Board approval: the member
 * number SCCI-M-YYYY-NNNN generated at that approval.
 */
export default function ApplicationNumberBadge({ application, size = 'sm' }) {
  const tracking = getApplicationTrackingId(application);
  const isMember = tracking.type === 'member';
  return (
    <span
      data-testid="application-number"
      data-number-type={tracking.type}
      className={`inline-flex items-center rounded font-mono font-bold tracking-wider ${
        size === 'md' ? 'px-2 py-0.5 text-xs' : 'px-1.5 py-0.5 text-[10px]'
      } ${
        isMember
          ? ('border ' + chipTone('green'))
          : ('border ' + chipTone('blue'))
      }`}
      title={
        isMember
          ? `Member number, generated at Board approval${tracking.requestNo ? ` (request ${tracking.requestNo})` : ''}`
          : 'Request number. The member number is generated only at Board approval.'
      }
    >
      {tracking.label}: <span data-testid="application-number-value" className="ml-1">{tracking.id}</span>
    </span>
  );
}
