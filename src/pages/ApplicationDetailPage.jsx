import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Award, ExternalLink, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ApplicationWizard from '@/components/applications/ApplicationWizard';
import { ApplicationStatusBadge, DetailSkeleton, ErrorState, PageHeader } from '@/components/common/Common';
import { useApplication, useDeleteDraftApplication } from '@/hooks/useMembershipApplications';
import { useParticipant } from '@/hooks/useParticipants';
import { rememberApplication } from '@/lib/recentApplications';
import { humanize, getApplicationTrackingId } from '@/lib/formatters';
import { participantCrumb } from '@/lib/breadcrumbs';
import { useTrailParent } from '@/components/layout/BreadcrumbTrail';

export default function ApplicationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: application, isLoading, isError, refetch } = useApplication(id);
  const { data: participant } = useParticipant(application?.participantId);
  // "back" from here goes to THIS application's participant, however the user arrived
  useTrailParent(application ? participantCrumb(application.participantId) : null);

  const deleteMutation = useDeleteDraftApplication(id, {
    onSuccess: () => {
      navigate(participant ? `/participants/${participant.id}` : '/participants');
    },
  });

  const handleDeleteDraft = () => {
    if (window.confirm('Are you sure you want to permanently delete this draft application? This cannot be undone.')) {
      deleteMutation.mutate();
    }
  };

  // remembered so the dashboard's "recent applications" widget can offer it
  useEffect(() => {
    if (application && participant) {
      rememberApplication({
        id: application.id,
        participantId: participant.id,
        participantName: participant.displayName,
        category: application.categoryApplied,
      });
    }
  }, [application, participant]);

  if (isLoading) return <DetailSkeleton />;
  if (isError || !application) return <ErrorState message="Application not found or could not be loaded." onRetry={() => refetch()} />;

  const memberId = application.resultingMemberId || participant?.member?.id;
  const tracking = getApplicationTrackingId(application);

  return (
    <div>
      <PageHeader
        title={`${humanize(application.categoryApplied)} application`}
        description={
          <div className="flex items-center gap-3 flex-wrap">
            <Link className="underline text-blue-600 dark:text-sky-400 font-medium" to={`/participants/${application.participantId}`}>
              View participant: {participant?.displayName || 'Participant profile'}
            </Link>
            <span className="text-slate-400">&bull;</span>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-bold tracking-wider ${
                tracking.type === 'member'
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                  : 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/30'
              }`}
              title={
                tracking.type === 'member'
                  ? 'Official Permanent SCCI Member ID'
                  : 'Official Application Request Tracking Reference (Replaces with Member ID upon Governance Approval)'
              }
            >
              {tracking.label}: {tracking.id}
            </span>
          </div>
        }
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <ApplicationStatusBadge status={application.status} />
            {application.status === 'Draft' && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleDeleteDraft}
                disabled={deleteMutation.isPending}
                className="gap-1.5 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Draft Application</span>
              </Button>
            )}
            {memberId && (
              <Button asChild size="sm" className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-xs">
                <Link to={`/members/${memberId}`}>
                  <Award className="h-4 w-4" />
                  <span>View Membership Record</span>
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </Link>
              </Button>
            )}
          </div>
        }
      />
      <ApplicationWizard application={application} />
    </div>
  );
}
