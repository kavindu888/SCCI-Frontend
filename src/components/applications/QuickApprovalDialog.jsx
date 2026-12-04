import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import { FormDialog } from '@/components/common/FormDialog';
import { useApplication } from '@/hooks/useMembershipApplications';
import { humanize } from '@/lib/formatters';
import { isApprovalActionable, nextApprovalStage } from '@/lib/quickActions';
import ApprovalStepForm from './ApprovalStepForm';

// "Record approval" opened straight from a row (participant's Applications tab, dashboard widget). It loads the
// application LIVE, works out which stage is next, and reuses the same ApprovalStepForm. If the application is no
// longer actionable by the time the dialog opens (someone else recorded it), it says so instead of offering a form.
function Body({ applicationId, onSuccess }) {
  const { data: application, isLoading } = useApplication(applicationId);
  if (isLoading || !application) return <Skeleton className="h-40 w-full" />;
  if (!isApprovalActionable(application)) {
    return (
      <p className="text-sm text-muted-foreground">
        No approval decision is waiting on this application (status: {humanize(application.status)}).
      </p>
    );
  }
  const stage = nextApprovalStage(application);
  return (
    <div className="space-y-3">
      <h3 className="font-medium">{humanize(stage)}</h3>
      <ApprovalStepForm applicationId={application.id} stepType={stage} onSuccess={onSuccess} />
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
