import { ErrorState, PageHeader, TableSkeleton } from '@/components/common/Common';
import ArrearsReportTable from '@/components/members/ArrearsReportTable';
import { useArrears } from '@/hooks/useMembers';

export default function ArrearsReportPage() {
  const { data, isLoading, isError, refetch } = useArrears();

  return (
    <div>
      <PageHeader title="Arrears report" description="Members with outstanding payments, highest balance first." />
      {isLoading && <TableSkeleton rows={5} cols={4} />}
      {isError && <ErrorState message="Could not load the arrears report." onRetry={() => refetch()} />}
      {data && <ArrearsReportTable rows={data} />}
    </div>
  );
}
