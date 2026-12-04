import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import { FormDialog } from '@/components/common/FormDialog';
import { useApplication } from '@/hooks/useMembershipApplications';
import { applicationStatusLabel } from '@/lib/formatters';
import { isApprovalActionable, nextApprovalStage } from '@/lib/quickActions';
import { DecisionForm } from './ApplicationWorkflow';

// "Record approval" opened straight from a row (participant's Applications tab, dashboard widget). It loads the
// application LIVE, works out which stage is next, and reuses the same DecisionForm. If the application is no
// longer actionable by the time the dialog opens (someone else recorded it), it says so instead of offering a form.
function Body({ applicationId, onSuccess }) {
  const { data: application, isLoading } = useApplication(applicationId);
  if (isLoading || !application) return <Skeleton className="h-40 w-full" />;
  if (!isApprovalActionable(application)) {
    return (
      <p className="text-sm text-muted-foreground">
        No approval decision is waiting on this application (status: {applicationStatusLabel(application.status)}).
      </p>
    );
  }
  const stage = nextApprovalStage(application);
  return (
    <div className="space-y-3">
      <DecisionForm application={application} stage={stage} onDone={onSuccess} />
      <p className="text-xs text-muted-foreground">
        Need the full picture?{' '}
        <Link className="underline" to={`/applications/${application.id}`}>
          Open the application
        </Link>
      </p>
    </div>
  );
}

export default function QuickApprovalDialog({ applicationId, applicantName, open, onOpenChange }) {
  return (
    <FormDialog title="Record approval decision" description={applicantName} open={open} onOpenChange={onOpenChange}>
      {(close) => <Body applicationId={applicationId} onSuccess={close} />}
    </FormDialog>
  );
}
