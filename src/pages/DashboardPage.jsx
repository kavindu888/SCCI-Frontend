import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  FilePlus2,
  FileText,
  Search,
  UserPlus,
  Calendar,
  Building2,
  FileSpreadsheet,
  Layers,
  Factory,
  Users,
  AlertTriangle,
  ArrowRight,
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

// ─── Primary Operations Hub (Clean Flat Cards) ───────────────────────
function OperationTile({ to, icon: Icon, title, description, badgeText }) {
  return (
    <Link
      to={to}
      className={cn(
        'group flex flex-col justify-between p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0f1423]',
        'hover:border-slate-300 dark:hover:border-slate-700 shadow-xs dark:shadow-xl hover:shadow-md transition-all duration-200'
      )}
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50/80 dark:bg-blue-950/40 text-blue-600 dark:text-sky-400 group-hover:scale-105 transition-transform duration-200">
            <Icon className="h-5 w-5" />
          </div>
          <span className="text-[11px] font-bold text-slate-400 group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-colors uppercase font-roboto tracking-wider">
            {badgeText}
          </span>
        </div>
        <h3 className="text-sm font-bold font-roboto text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-colors">
          {title}
        </h3>
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-roboto leading-relaxed">
          {description}
        </p>
      </div>

      <div className="mt-4 pt-3 flex items-center justify-between text-xs font-bold text-blue-600 dark:text-sky-400 font-roboto group-hover:translate-x-0.5 transition-transform border-t border-slate-100 dark:border-slate-800/40">
        <span>Proceed to Operation</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </div>
    </Link>
  );
}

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
    <div className="space-y-6">
      <ChamberNotConfiguredNotice needSignatories className="print:hidden" />
      {/* 1. Official Governance Header & Top Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1 print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300">
              <Building2 className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
              {chamberDisplayName}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Enterprise Dashboard Active
            </span>
          </div>

          <h1 className="text-2xl md:text-3xl font-extrabold font-roboto tracking-tight text-slate-900 dark:text-white">
            Welcome, <span className="text-blue-600 dark:text-sky-400">{user?.name ?? 'Administrative Officer'}</span>
          </h1>
          <p className="mt-1 text-xs md:text-sm text-slate-500 dark:text-slate-400 font-roboto">
            Enterprise Membership &amp; Secretariat Governance Portal &bull; Role:{' '}
            <strong className="font-semibold text-slate-700 dark:text-slate-200">
              {user?.role ?? 'Executive Officer'}
            </strong>
          </p>
        </div>

        {/* Right side actions: Calendar & One-Click Executive Exports */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setCalendarOpen(true)}
            className="flex items-center gap-2.5 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-800 px-3 py-2 rounded-xl text-left cursor-pointer shadow-xs transition-colors"
            title="Click to view Sri Lankan Statutory Holiday Calendar"
          >
            <Calendar className="h-4 w-4 text-blue-600 dark:text-sky-400" />
            <div className="text-left">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                {currentDate}
              </p>
              <span className="text-[10px] text-blue-600 dark:text-sky-400 font-bold block">
                • Holidays
              </span>
            </div>
          </button>

          <Button
            type="button"
            size="sm"
            onClick={() => setExecutiveReportOpen(true)}
            className="gap-1.5 text-xs font-semibold h-9 bg-slate-900 hover:bg-slate-800 text-white dark:bg-blue-600 dark:hover:bg-blue-700 shadow-xs cursor-pointer border border-transparent transition-colors"
            title="Generate comprehensive date-range executive audit report across all 4 pillars (PDF & Word)"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Date-Range Audit Report (PDF / Word)</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-9 w-9 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            title="Refresh analytics data"
          >
            <RefreshCw className={cn('h-4 w-4', isFetching ? 'animate-spin' : '')} />
          </Button>
        </div>
      </div>

      <SriLankanCalendarModal open={calendarOpen} onOpenChange={setCalendarOpen} />

      {/* 2. Smart Tag-Based Navigation Bar */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-slate-200/70 dark:bg-slate-900/80 border border-slate-300/80 dark:border-slate-800 overflow-x-auto print:hidden shadow-2xs">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`dashboard-tab-${tab.id}`}
              onClick={() => handleTabChange(tab.id)}
              className={cn(
                'px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-200 whitespace-nowrap cursor-pointer flex items-center gap-2',
                isActive
                  ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-sky-400 shadow-sm border border-slate-300/80 dark:border-slate-700/80 font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-800/40'
              )}
            >
              <Icon className={cn('h-3.5 w-3.5 shrink-0', isActive ? 'text-blue-600 dark:text-sky-400' : 'text-slate-400')} />
              <span>{tab.label}</span>
              {tab.badge > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-500 text-white shadow-xs">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 3. Tab Contents */}

      {/* TAB 1: 📌 Overview & KPIs */}
      {activeTab === 'overview' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Top 4 Core KPI Cards */}
          <QueryBoundary query={analyticsQuery} rows={2}>
            {(a) => <DashboardKpiCards kpis={a.kpis} />}
          </QueryBoundary>

          {/* Applications waiting for the Committee or the Board, linked to the Applications list */}
          {can(PERMISSIONS.Participant.Search) && <AwaitingDecisionCard />}

          {/* Futuristic Executive Wave & Neon Donut Suite (matching reference visual style) */}
          <QueryBoundary query={analyticsQuery} rows={3}>
            {(a) => <ModernExecutiveChartsSection analytics={a} />}
          </QueryBoundary>

          {/* Primary Operations Hub */}
          <div>
            <div className="flex items-center gap-2.5 mb-3.5 px-1">
              <span className="h-4 w-1 rounded-full bg-blue-600 dark:bg-sky-400" />
              <div>
                <h2 className="text-sm font-bold font-roboto text-slate-900 dark:text-white uppercase tracking-wider">
                  Primary Administrative Procedures
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Direct access to intake wizards, directory search, and application filings
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {can(PERMISSIONS.Participant.Register) && (
                <OperationTile
                  to="/intake/new"
                  icon={UserPlus}
                  title="New Intake Wizard"
                  description="Register an individual or corporate applicant through the guided end-to-end intake workflow."
                  badgeText="Registration"
                />
              )}

              {can(PERMISSIONS.Participant.Search) && (
                <OperationTile
                  to="/participants"
                  icon={Search}
                  title="Search Directory"
                  description="Search enterprise registry records by NIC number, business registration, or participant name."
                  badgeText="Directory"
                />
              )}

              {can(PERMISSIONS.Application.Create) && (
                <OperationTile
                  to="/applications/new"
                  icon={FilePlus2}
                  title="New Application"
                  description="Draft, verify, and file a new membership category application for a verified participant."
                  badgeText="Application"
                />
              )}
            </div>
          </div>

          {/* Actionable Applications Register */}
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

      {/* Official Comprehensive Executive Report Dialog (Word / Print / PDF) */}
      <ExecutiveReportDialog
        open={executiveReportOpen}
        onOpenChange={setExecutiveReportOpen}
        user={user}
      />
    </div>
  );
}
