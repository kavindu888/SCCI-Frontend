import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRightLeft } from 'lucide-react';
import { listMembershipTransfers } from '@/api/participants.api';
import { Chip } from '@/components/common/Chip';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { formatDate } from '@/lib/formatters';

const useTransfers = (participantId) =>
  useQuery({
    queryKey: ['participants', 'transfers', participantId],
    queryFn: () => listMembershipTransfers(participantId),
    enabled: Boolean(participantId),
  });

/** Header tags: "Transferred" on the new holder, "Transfer history" on the previous one. */
export function TransferTags({ participantId }) {
  const { data } = useTransfers(participantId);
  const rows = data ?? [];
  return (
    <>
      {rows.some((t) => t.toParticipantId === participantId) && (
        <Chip tone="blue" size="md" data-testid="tag-transferred">Transferred</Chip>
      )}
      {rows.some((t) => t.fromParticipantId === participantId) && (
        <Chip tone="grey" size="md" data-testid="tag-transfer-history">Transfer history</Chip>
      )}
    </>
  );
}

export function TransferButton({ participant }) {
  const { isAdmin } = useCurrentUser();
  const member = participant.member;
  if (!isAdmin() || participant.type !== 'Individual' || !participant.isMember || !member || member.status === 'Closed') return null;
  return (
    <Button asChild variant="outline" size="sm" className="h-8 gap-1.5 text-xs font-semibold">
      <Link to={`/participants/${participant.id}/transfer`} data-testid="transfer-membership">
        <ArrowRightLeft className="h-3.5 w-3.5" /> Transfer Membership
      </Link>
    </Button>
  );
}

const Item = ({ label, children }) => (
  <div>
    <dt className="text-[11px] text-slate-500">{label}</dt>
    <dd className="font-medium text-slate-900 dark:text-white">{children}</dd>
  </div>
);

/** Every transfer this person gave or received, with the Board approval and a link to the other person. */
export function TransferHistory({ participantId }) {
  const { data } = useTransfers(participantId);
  if (!data?.length) return null;
  return (
    <section className="glass mb-6 space-y-2 rounded-2xl p-4 text-xs" data-testid="transfer-history">
      <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
        <ArrowRightLeft className="h-4 w-4" /> Membership transfer history
      </h3>
      {data.map((t) => {
        const gave = t.fromParticipantId === participantId;
        return (
          <div key={t.id} className="space-y-2 rounded-xl border border-[color:var(--glass-border)] p-3">
            <p className="font-semibold text-slate-900 dark:text-white">
              {t.membershipNo}
              {t.lifeMemberNo ? ` (${t.lifeMemberNo})` : ''} {gave ? 'transferred to ' : 'received from '}
              <Link className="text-blue-600 underline dark:text-sky-400" to={`/participants/${gave ? t.toParticipantId : t.fromParticipantId}`}>
                {gave ? t.toName : t.fromName}
              </Link>
            </p>
            <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <Item label="Transfer date">{formatDate(t.transferDate)}</Item>
              <Item label="Board meeting">{t.meetingNo} · {formatDate(t.meetingDate)}</Item>
              <Item label="Approved by">{t.approvedBy}</Item>
              <Item label="Recorded by">{t.createdBy || 'Unknown'}</Item>
              <Item label="Reason">{t.reason}</Item>
              {t.businesses && <Item label="Businesses moved">{t.businesses.split('\n').join(', ')}</Item>}
            </dl>
          </div>
        );
      })}
    </section>
  );
}
