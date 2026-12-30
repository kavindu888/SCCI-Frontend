import { useParams } from 'react-router-dom';
import { DetailSkeleton, ErrorState, PageHeader } from '@/components/common/Common';
import CloseReopenControls from '@/components/members/CloseReopenControls';
import MemberProfileCard from '@/components/members/MemberProfileCard';
import PaymentHistoryTable from '@/components/members/PaymentHistoryTable';
import { useMember } from '@/hooks/useMembers';
import { participantCrumb } from '@/lib/breadcrumbs';
import { useTrailParent } from '@/components/layout/BreadcrumbTrail';
import { AccountBlacklistBanner } from '@/components/ratings/Blacklist';

export default function MemberDetailPage() {
  const { id } = useParams();
  const { data: member, isLoading, isError, refetch } = useMember(id);
  // "back" from here goes to this member's participant, however the user arrived
  useTrailParent(member ? participantCrumb(member.participantId) : null);

  if (isLoading) return <DetailSkeleton />;
  if (isError || !member) return <ErrorState message="Member not found or could not be loaded." onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <AccountBlacklistBanner participantId={member.participantId} />
      <PageHeader
        title={member.participant?.displayName ?? member.membershipNo}
        description="Membership record"
        actions={<CloseReopenControls member={member} />}
      />
      <MemberProfileCard member={member} />
      <PaymentHistoryTable member={member} />
    </div>
  );
}
