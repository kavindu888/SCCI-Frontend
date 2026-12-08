import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FileText,
  Calendar,
  Building2,
  FileSpreadsheet,
  Layers,
  Factory,
  Users,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import RecentApplicationsWidget from '@/components/dashboard/RecentApplicationsWidget';
import SriLankanCalendarModal from '@/components/dashboard/SriLankanCalendarModal';
import ExecutiveReportDialog from '@/components/dashboard/ExecutiveReportDialog';
import DashboardKpiCards from '@/components/dashboard/DashboardKpiCards';
import AwaitingDecisionCard from '@/components/dashboard/AwaitingDecisionCard';
import ModernExecutiveChartsSection from '@/components/dashboard/ModernExecutiveChartsSection';
import SectorScaleAnalytics from '@/components/dashboard/SectorScaleAnalytics';
import WingsGenderAnalytics from '@/components/dashboard/WingsGenderAnalytics';
import DashboardAlertsWidget from '@/components/dashboard/DashboardAlertsWidget';
import QuickFormTemplatesWidget from '@/components/dashboard/QuickFormTemplatesWidget';
import PurgedAccountsAuditWidget from '@/components/dashboard/PurgedAccountsAuditWidget';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useDashboardAnalytics } from '@/hooks/useDashboard';
import { PERMISSIONS } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { useChamber } from '@/hooks/useChamber';
import ChamberNotConfiguredNotice from '@/components/common/ChamberNotConfiguredNotice';
import { QueryBoundary } from '@/components/dashboard/DashboardStates';
import FolderTabs from '@/components/dashboard/FolderTabs';
import ReportButton from '@/reports/ReportButton';
import { dashboardReport } from '@/reports/definitions/dashboardReport';

// ─── Main Dashboard Page ───────────────────────────────────────────────────────
export default function DashboardPage() {
  const { user, can } = useCurrentUser();
  const { name: chamberDisplayName } = useChamber(); // P5-6
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'overview');
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [executiveReportOpen, setExecutiveReportOpen] = useState(false);

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && ['overview', 'sectors', 'wings', 'alerts', 'templates'].includes(tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchParams(tabId === 'overview' ? {} : { tab: tabId });
  };

  // P6: one query for every tab (GET /api/dashboard/analytics, the metrics service). Each tab shows loading, an error
  // with Retry, or its content: never a silent blank.
  const analyticsQuery = useDashboardAnalytics();
  const { data: analytics, refetch, isFetching } = analyticsQuery;

  const currentDate = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const tabs = [
    { id: 'overview', label: 'Overview & KPIs', icon: Layers },
    { id: 'sectors', label: 'Sectors & Enterprise Scale', icon: Factory },
    { id: 'wings', label: 'Wings & Gender Split', icon: Users },
    {
      id: 'alerts',
      label: 'Alerts & Renewals',
      icon: AlertTriangle,
      badge: (analytics?.alerts?.expiring?.length ?? 0) + (analytics?.alerts?.ageOut?.length ?? 0),
    },
    { id: 'templates', label: 'Official Blank Templates', icon: FileSpreadsheet },
  ];

  return (
    <div className="space-y-4">
      <ChamberNotConfiguredNotice needSignatories className="print:hidden" />
      {/* P7a-3: hero banner behind the header and the folder tab strip; the tab content sits in the joined panel. */}
      <div className="print:hidden">
        <div className="dash-hero" data-testid="dashboard-hero">
          <div className="relative flex flex-col lg:flex-row lg:items-start justify-between gap-5 px-5 sm:px-8 pt-6 sm:pt-8 pb-8 min-h-[180px]">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider glass-strong text-slate-700 dark:text-slate-200">
                <Building2 className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#1BA3C6]" />
                {chamberDisplayName}
              </span>
              <h1 className="mt-3 text-2xl md:text-[32px] leading-tight font-extrabold tracking-tight text-slate-900 dark:text-white">
                Welcome, <span className="text-brand-gradient">{user?.name ?? 'Administrative Officer'}</span>
              </h1>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                Enterprise Membership &amp; Secretariat Governance Portal &bull; Role:{' '}
                <strong className="font-semibold text-slate-800 dark:text-white">{user?.role ?? 'Executive Officer'}</strong>
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setCalendarOpen(true)}
                data-testid="dashboard-date"
                className="glass-strong flex items-center gap-2.5 px-3.5 h-11 rounded-xl text-left cursor-pointer hover:border-[#2563EB]/40 transition-colors"
                title="Click to view Sri Lankan Statutory Holiday Calendar"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                  <Calendar className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-xs font-semibold text-slate-900 dark:text-white leading-tight">{currentDate}</span>
                  <span className="block text-[10px] font-bold text-[#2563EB] dark:text-[#1BA3C6]">Public holidays</span>
                </span>
              </button>

              <Button
                type="button"
                onClick={() => setExecutiveReportOpen(true)}
                className="gap-1.5 h-11 px-4 rounded-xl text-xs font-semibold bg-primary text-white cursor-pointer"
                title="Generate comprehensive date-range executive audit report across all 4 pillars (PDF & Word)"
              >
                <FileText className="h-4 w-4" />
                <span>Date-Range Audit Report (PDF / Word)</span>
              </Button>

              <ReportButton
                report={dashboardReport}
                label="Dashboard report"
                testId="dashboard-report-button"
                variant="outline"
                size="default"
                className="glass-strong h-11 px-4 rounded-xl text-xs font-semibold"
              />

              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                aria-label="Refresh analytics data"
                className="glass-strong flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 dark:text-slate-200 hover:text-[#2563EB] cursor-pointer disabled:opacity-60"
                title="Refresh analytics data"
              >
                <RefreshCw className={cn('h-4 w-4', isFetching ? 'animate-spin' : '')} />
              </button>
            </div>
          </div>

          <FolderTabs tabs={tabs} activeId={activeTab} onChange={handleTabChange} className="px-3 sm:px-6" />
        </div>
      </div>

      <SriLankanCalendarModal open={calendarOpen} onOpenChange={setCalendarOpen} />

      <div className="folder-panel p-4 sm:p-6 print:border-0 print:shadow-none print:bg-transparent">
      {/* 3. Tab Contents */}

      {/* TAB 1: 📌 Overview & KPIs */}
      {activeTab === 'overview' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Top 4 Core KPI Cards */}
          <QueryBoundary query={analyticsQuery} rows={2}>
            {(a) => <DashboardKpiCards kpis={a.kpis} />}
          </QueryBoundary>

          {/* Futuristic Executive Wave & Neon Donut Suite (matching reference visual style) */}
          <QueryBoundary query={analyticsQuery} rows={3}>
            {(a) => <ModernExecutiveChartsSection analytics={a} />}
          </QueryBoundary>

          {/* Applications waiting for the Committee or the Board (stage counts + the table), linked to the list */}
          {can(PERMISSIONS.Participant.Search) && <AwaitingDecisionCard />}
          <RecentApplicationsWidget />

          {/* Purged Participant Accounts & Deletion Audit Trail */}
          <PurgedAccountsAuditWidget />
        </div>
      )}

      {/* TAB 2: Sectors & Enterprise Scale */}
      {activeTab === 'sectors' && (
        <div className="animate-in fade-in duration-300">
          <QueryBoundary query={analyticsQuery} rows={4}>
            {(a) => <SectorScaleAnalytics analytics={a} />}
          </QueryBoundary>
        </div>
      )}

      {/* TAB 3: 👥 Wings & Gender Split */}
      {activeTab === 'wings' && (
        <div className="animate-in fade-in duration-300">
          <QueryBoundary query={analyticsQuery} rows={4}>
            {(a) => <WingsGenderAnalytics analytics={a} />}
          </QueryBoundary>
        </div>
      )}

      {/* TAB 4: ⚠️ Alerts & Renewals */}
      {activeTab === 'alerts' && (
        <div className="animate-in fade-in duration-300">
          <QueryBoundary query={analyticsQuery} rows={4}>
            {(a) => <DashboardAlertsWidget analytics={a} />}
          </QueryBoundary>
        </div>
      )}

      {/* TAB 5: 📄 Official Blank Templates */}
      {activeTab === 'templates' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <QuickFormTemplatesWidget />
        </div>
      )}

      </div>

      {/* Official Comprehensive Executive Report Dialog (Word / Print / PDF) */}
      <ExecutiveReportDialog
        open={executiveReportOpen}
        onOpenChange={setExecutiveReportOpen}
        user={user}
      />
    </div>
  );
}
