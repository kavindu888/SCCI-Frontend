import { useEffect, useState } from 'react';
import { activationRequest } from '@/lib/lifecycle';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Power,
  RotateCcw,
  Search,
  Sparkles,
  SlidersHorizontal,
  UserPlus,
  Users,
  X,
  FileSpreadsheet,
  Printer,
  Loader2,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/common/Common';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useDebounce } from '@/hooks/useDebounce';
import {
  useParticipantList,
  useToggleParticipantStatus,
} from '@/hooks/useParticipants';
import { listParticipants } from '@/api/participants.api';
import { humanize, formatDate } from '@/lib/formatters';
import { PERMISSIONS } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import ParticipantAvatar from './ParticipantAvatar';
import MembershipStandingBadge, { resolveMembershipStanding } from './MembershipStandingBadge';
import UnifiedFilterDrawer, {
  INITIAL_FILTERS,
  countActiveFilters,
} from './UnifiedFilterDrawer';
import { registrationValue } from '@/lib/codes';
import { HistoricalEntryChip } from '@/components/participants/ExistingMemberPanel';

const PAGE_SIZE = 10;

const mapParticipantToExcelRow = (p, idx) => {
  const standing = resolveMembershipStanding(p);
  const ind = p.individualProfile;
  const businesses = p.businessProfiles || [];
  const primaryBusiness = businesses[0];
  const wings = (p.wingEnrollments || []).map((w) => w.wingType).filter(Boolean);

  const nicOrReg = ind?.nic || registrationValue(p.identifier) || '';
  const gender = ind?.gender || '—';
  const dob = ind?.dateOfBirth ? formatDate(ind.dateOfBirth) : '';
  const memberNo = p.member?.membershipNo ? `#${p.member.membershipNo}` : '—';
  const memberCategory = p.member?.category || '—';

  const businessNames = businesses.map((b) => b.businessName).filter(Boolean).join(', ') || primaryBusiness?.businessName || '—';
  const brNumbers = businesses.map((b) => b.businessRegistrationNo).filter(Boolean).join(', ') || '—';
  const sectors = businesses.map((b) => b.sectorGroup || b.sector).filter(Boolean).join(', ') || primaryBusiness?.sectorGroup || '—';
  const scale = primaryBusiness?.sizeCategory || '—';
  const employees = primaryBusiness?.employeeCount != null ? primaryBusiness.employeeCount : '—';

  return {
    '#': idx + 1,
    'Display Name': p.displayName || '',
    'SCCI Code': p.scciCode || '',
    'NIC / Registration No': p.identifier || '',
    'Entity Type': humanize(p.type),
    'Membership Standing': standing.label,
    'Membership Number': memberNo,
    'Category / Tier': memberCategory,
    'Account Status': p.isActive === false ? 'Deactivated' : 'Active',
    'NIC / Reg No': nicOrReg,
    'Gender': gender,
    'Date of Birth': dob,
    'Contact Mobile': p.mobile || '',
    'WhatsApp / Viber': p.whatsappOrViber || '',
    'Email Address': p.email || '',
    'Registered Address': p.address || '',
    'District': p.district || '',
    'DS Division': primaryBusiness?.dsDivision || '',
    'GN Division': primaryBusiness?.gnDivision || '',
    'Specialized Wings / Clubs': wings.join(', ') || 'General Roll',
    'Registered Business Name': businessNames,
    'BR Number': brNumbers,
    'Economic Sector': sectors,
    'Enterprise Scale': scale,
    'Employee Headcount': employees,
    'Registered Date': p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-GB') : '',
  };
};

function ParticipantRow({ participant: p, onSelect, onActivated }) {
  const queryClient = useQueryClient();
  const wingCount = p.wingEnrollments?.length ?? 0;
  const toggleStatus = useToggleParticipantStatus(p.id, {
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['participants'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'analytics'] });
      onActivated?.(p);
    },
  });

  const standing = resolveMembershipStanding(p);

  return (
    <li className="flex items-center justify-between gap-3 p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
      <ParticipantAvatar participant={p} size="sm" testId="row-avatar" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-semibold text-slate-900 dark:text-white drop-shadow-xs truncate">
            {p.displayName}
          </p>
          {wingCount > 1 ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
              <Sparkles className="h-3 w-3" /> Multi-Wing ({wingCount})
            </span>
          ) : wingCount === 1 ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800">
              {humanize(p.wingEnrollments[0].wingType)}
            </span>
          ) : null}
          <HistoricalEntryChip participant={p} />
          {p.district && (
            <span className="inline-flex items-center text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              📍 {p.district}
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          <span className={cn(
            'font-semibold',
            standing.key === 'active_member' && 'text-emerald-600 dark:text-emerald-400',
            standing.key === 'renewal_overdue' && 'text-amber-600 dark:text-amber-400 font-bold',
            standing.key === 'club_affiliate' && 'text-cyan-600 dark:text-cyan-400',
            standing.key === 'application_pending' && 'text-yellow-600 dark:text-yellow-400 font-semibold',
            standing.key === 'directory_contact' && 'text-slate-600 dark:text-slate-400'
          )}>
            {standing.subText}
          </span> &bull; {p.scciCode || '—'} &bull; {registrationValue(p.identifier)}
          {p.mobile ? ` • ${p.mobile}` : ''}
          {p.email ? ` • ${p.email}` : ''}
        </p>
      </div>
      <div className="flex items-center gap-2.5 shrink-0">
        <MembershipStandingBadge participant={p} size="sm" />

        {p.isActive === false && (
          <span className="text-xs px-2.5 py-0.5 rounded-full border font-medium border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300">
            Deactivated
          </span>
        )}

        {p.isActive === false && (
          <Button
            size="sm"
            variant="outline"
            className="text-xs h-7 gap-1 border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 cursor-pointer"
            disabled={toggleStatus.isPending}
            onClick={() => {
              const request = activationRequest(p);
              if (request) toggleStatus.mutate(request);
            }}
          >
            <Power className="h-3 w-3" />
            Activate
          </Button>
        )}

        {onSelect ? (
          <Button size="sm" onClick={() => onSelect(p)}>
            Select
          </Button>
        ) : (
          <Button size="sm" variant="outline" asChild>
            <Link to={`/participants/${p.id}`}>Open</Link>
          </Button>
        )}
      </div>
    </li>
  );
}

const APPLICATION_STAGE_LABELS = {
  Draft: 'Pending eligibility',
  UnderReview: 'Awaiting Committee',
  CommitteeApproved: 'Awaiting Board',
  NeedsMoreInformation: 'Pending further information',
};

export default function ParticipantSearchBar({ onSelect }) {
  const { can } = useCurrentUser();
  const allowed = can(PERMISSIONS.Participant.Search);
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFromUrl = searchParams.get('status');
  // The menu entry decides the list: Active Accounts or Deactivated Accounts. Clearing filters keeps it.
  const pageStatus = statusFromUrl === 'inactive' ? 'inactive' : 'active';
  // Dashboard "Awaiting decision" links: applicants in one review stage (P4b-12).
  const stageParam = searchParams.get('applicationStatus');
  const applicationStatus = APPLICATION_STAGE_LABELS[stageParam] ? stageParam : undefined;
  // P6-8: Dashboard sector x scale cell (the same chamber-roll businesses the Dashboard counts).
  const rollSector = searchParams.get('rollSector') || undefined;
  const rollScale = searchParams.get('rollScale') || undefined;

  const [text, setText] = useState('');
  const debouncedSearch = useDebounce(text.trim(), 300);
  const [page, setPage] = useState(1);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);

  const [filters, setFilters] = useState(() => ({
    ...INITIAL_FILTERS,
    status: statusFromUrl === 'inactive' ? 'inactive' : 'active',
  }));

  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      status: statusFromUrl === 'inactive' ? 'inactive' : 'active',
    }));
    setPage(1);
  }, [statusFromUrl]);

  // The activated account leaves this list (the query is refreshed); the user stays on the tab they were working in.
  const handleAccountActivated = () => {};

  // The tab owns the account status: choosing a status in the drawer switches the tab.
  const showTab = (status) => {
    const next = new URLSearchParams(searchParams);
    if (status === 'inactive') next.set('status', 'inactive');
    else next.delete('status');
    setSearchParams(next);
  };

  const activeFilterCount = countActiveFilters(filters);
  const hasFilters = activeFilterCount > 0 || Boolean(debouncedSearch) || Boolean(applicationStatus) || Boolean(rollSector || rollScale);

  const clearApplicationStatus = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('applicationStatus');
    setSearchParams(next);
    setPage(1);
  };

  const clearRollCell = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('rollSector');
    next.delete('rollScale');
    setSearchParams(next);
    setPage(1);
  };

  const handleApplyFilters = (newFilters) => {
    const status = newFilters.status === 'inactive' ? 'inactive' : 'active';
    setFilters({ ...newFilters, status });
    setPage(1);
    if (!onSelect && status !== pageStatus) showTab(status);
  };

  const handleRemoveFilter = (key) => {
    setFilters((prev) => ({
      ...prev,
      [key]: key === 'status' ? pageStatus : 'All',
      ...(key === 'district' ? { dsDivision: 'All', gnDivision: 'All' } : {}),
      ...(key === 'dsDivision' ? { gnDivision: 'All' } : {}),
    }));
    setPage(1);
  };

  const handleResetAll = () => {
    setFilters({ ...INITIAL_FILTERS, status: pageStatus });
    setText('');
    setPage(1);
    if (applicationStatus) clearApplicationStatus();
    if (rollSector || rollScale) clearRollCell();
  };

  const { data, isLoading, isError, isPlaceholderData, refetch } = useParticipantList(
    {
      page,
      pageSize: PAGE_SIZE,
      search: debouncedSearch || undefined,
      type: filters.type,
      wing: filters.wing,
      status: filters.status,
      gender: filters.gender,
      businessCategory: filters.businessCategory,
      businessScale: filters.businessScale,
      district: filters.district,
      dsDivision: filters.dsDivision,
      gnDivision: filters.gnDivision,
      memberStatus: filters.memberStatus,
      applicationStatus,
      rollSector,
      rollScale,
    },
    { enabled: allowed }
  );

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const handleExportExcel = async (scope = 'filtered') => {
    try {
      setIsExportingExcel(true);
      toast.loading('Preparing full Excel report with all participant details...', { id: 'excel-export' });

      let queryParams = { page: 1, pageSize: 5000 };

      if (scope === 'active') {
        queryParams.status = 'active';
      } else if (scope === 'inactive') {
        queryParams.status = 'inactive';
      } else if (scope === 'all') {
        queryParams.status = 'All';
      } else {
        // scope === 'filtered'
        queryParams = {
          page: 1,
          pageSize: 5000,
          search: debouncedSearch || undefined,
          type: filters.type,
          wing: filters.wing,
          status: filters.status,
          gender: filters.gender,
          businessCategory: filters.businessCategory,
          businessScale: filters.businessScale,
          district: filters.district,
          dsDivision: filters.dsDivision,
          gnDivision: filters.gnDivision,
          memberStatus: filters.memberStatus,
          applicationStatus,
          rollSector,
          rollScale,
        };
      }

      const res = await listParticipants(queryParams);
      const records = res?.items ?? [];

      if (records.length === 0) {
        toast.error('No participant records found to export.', { id: 'excel-export' });
        return;
      }

      const rows = records.map(mapParticipantToExcelRow);

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(rows);

      // Auto-fit column widths
      const colWidths = Object.keys(rows[0] || {}).map((key) => {
        const maxLen = Math.max(
          key.length,
          ...rows.map((r) => String(r[key] || '').length)
        );
        return { wch: Math.min(Math.max(maxLen + 2, 10), 45) };
      });
      ws['!cols'] = colWidths;

      const sheetName =
        scope === 'active'
          ? 'Active Accounts'
          : scope === 'inactive'
          ? 'Deactivated Accounts'
          : scope === 'all'
          ? 'Master Chamber Roster'
          : 'Filtered Accounts';

      XLSX.utils.book_append_sheet(wb, ws, sheetName);

      const fileTag =
        scope === 'active'
          ? 'Active_Accounts'
          : scope === 'inactive'
          ? 'Deactivated_Accounts'
          : scope === 'all'
          ? 'Complete_Master_Roster'
          : `Filtered_Accounts_${filters.status || 'Active'}`;

      const dateStr = new Date().toISOString().split('T')[0];
      XLSX.writeFile(wb, `SCCI_${fileTag}_${dateStr}.xlsx`);

      toast.success(`Successfully exported ${records.length} accounts to Excel!`, { id: 'excel-export' });
    } catch (err) {
      console.error('Excel Export Error:', err);
      toast.error('Failed to export Excel: ' + (err.message || 'Server error'), { id: 'excel-export' });
    } finally {
      setIsExportingExcel(false);
    }
  };

  if (!allowed) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400">
        You do not have permission to browse the participant list.
      </p>
    );
  }

  return (
    <div className="space-y-4" data-testid="participant-directory">
      {/* Top Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
          <Input
            aria-label="Search by Name, NIC, or business registration number"
            placeholder="Search by Name, NIC, Member No, or Business Name... (Esc to clear)"
            className="pl-9 pr-20 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setPage(1);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setText('');
            }}
          />
          {text ? (
            <button
              type="button"
              onClick={() => {
                setText('');
                setPage(1);
              }}
              className="absolute right-3 top-2 px-1.5 py-0.5 text-[11px] rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 transition-colors cursor-pointer"
            >
              Clear
            </button>
          ) : null}
        </div>

        {/* Membership Standing Filter Select */}
        <div className="shrink-0">
          <select
            value={filters.memberStatus || 'All'}
            onChange={(e) => {
              setFilters((prev) => ({ ...prev, memberStatus: e.target.value }));
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500 shadow-xs cursor-pointer"
            title="Filter by Membership Standing & Status"
            aria-label="Membership standing"
          >
            <option value="All">Standing: All Accounts</option>
            <option value="Member">🟢 Active Members</option>
            <option value="RenewalOverdue">🟠 Renewal Overdue</option>
            <option value="Affiliate">🔵 Club Affiliates</option>
            <option value="Pending">🟡 Applications In Review</option>
            <option value="Directory">⚪ Directory Contacts</option>
          </select>
        </div>

        {/* Unified Filters Trigger Button */}
        <Button
          type="button"
          variant="outline"
          onClick={() => setIsFilterDrawerOpen(true)}
          className={cn(
            'gap-2 font-semibold h-10 px-4 transition-all cursor-pointer shrink-0',
            activeFilterCount > 0
              ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-sky-300 dark:border-blue-600 shadow-xs'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50'
          )}
        >
          <SlidersHorizontal className="h-4 w-4 text-blue-600 dark:text-sky-400" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="ml-1 px-2 py-0.2 rounded-full text-[11px] font-bold bg-blue-600 text-white shadow-xs">
              {activeFilterCount}
            </span>
          )}
        </Button>

        {/* Print & Quick-Access Excel Export Dropdown */}
        <div className="flex items-center gap-1.5 shrink-0 print:hidden">
          <Button
            type="button"
            variant="outline"
            onClick={handlePrint}
            className="h-10 px-3 gap-1.5 text-xs font-semibold cursor-pointer border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 shadow-xs"
            title="Print accounts list"
          >
            <Printer className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
            <span className="hidden md:inline">Print</span>
          </Button>

          <DropdownMenu>
            <div className="inline-flex rounded-xl shadow-xs">
              <Button
                type="button"
                onClick={() => handleExportExcel('filtered')}
                disabled={isExportingExcel}
                className="h-10 px-3.5 rounded-r-none gap-1.5 text-xs font-semibold cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white border-r border-emerald-700"
                title="Export current filtered view to Excel (All matching records)"
              >
                {isExportingExcel ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline font-bold">Export Excel</span>
              </Button>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  disabled={isExportingExcel}
                  className="h-10 px-2 rounded-l-none bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                  title="Quick-Access Excel Export Options"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
            </div>
            <DropdownMenuContent align="end" className="w-68 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl rounded-xl">
              <div className="px-2.5 py-1.5 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Quick-Access Excel Roster Exports
              </div>
              <DropdownMenuItem
                onClick={() => handleExportExcel('filtered')}
                className="gap-2.5 text-xs font-semibold py-2 cursor-pointer focus:bg-emerald-50 dark:focus:bg-emerald-950/40 text-slate-800 dark:text-slate-200"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div>
                  <div className="font-bold">Export Current Filtered List</div>
                  <div className="text-[10px] text-slate-500 font-normal">Matching current search &amp; filters ({total} accounts)</div>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleExportExcel('active')}
                className="gap-2.5 text-xs font-semibold py-2 cursor-pointer focus:bg-emerald-50 dark:focus:bg-emerald-950/40 text-slate-800 dark:text-slate-200"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                <div>
                  <div className="font-bold text-emerald-700 dark:text-emerald-400">Export All Active Accounts</div>
                  <div className="text-[10px] text-slate-500 font-normal">Full roster of active chamber participants</div>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleExportExcel('inactive')}
                className="gap-2.5 text-xs font-semibold py-2 cursor-pointer focus:bg-rose-50 dark:focus:bg-rose-950/40 text-slate-800 dark:text-slate-200"
              >
                <span className="h-2 w-2 rounded-full bg-rose-500 shrink-0" />
                <div>
                  <div className="font-bold text-rose-700 dark:text-rose-400">Export Deactivated Accounts</div>
                  <div className="text-[10px] text-slate-500 font-normal">All deactivated &amp; dormant chamber accounts</div>
                </div>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-1 bg-slate-200 dark:bg-slate-800" />
              <DropdownMenuItem
                onClick={() => handleExportExcel('all')}
                className="gap-2.5 text-xs font-semibold py-2 cursor-pointer focus:bg-blue-50 dark:focus:bg-blue-950/40 text-slate-800 dark:text-slate-200"
              >
                <Users className="h-4 w-4 text-blue-600 dark:text-sky-400 shrink-0" />
                <div>
                  <div className="font-bold text-blue-700 dark:text-sky-400">Export Master Chamber Roster</div>
                  <div className="text-[10px] text-slate-500 font-normal">Combined Active + Deactivated directory</div>
                </div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Active Filter Chips Bar */}
      {hasFilters && (
        <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 text-xs">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
            Active Filters:
          </span>

          {debouncedSearch && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-100/70 text-blue-800 dark:bg-blue-950 dark:text-blue-200 font-medium border border-blue-200 dark:border-blue-800">
              Keyword: "{debouncedSearch}"
              <button
                type="button"
                onClick={() => setText('')}
                className="hover:text-blue-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}

          {(rollSector || rollScale) && (
            <span
              data-testid="roll-cell-chip"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100/70 text-amber-900 dark:bg-amber-950 dark:text-amber-200 font-medium border border-amber-200 dark:border-amber-800"
            >
              Chamber roll: {[rollSector, rollScale].filter(Boolean).join(' / ')}
              <button
                type="button"
                onClick={clearRollCell}
                aria-label="Remove sector and scale filter"
                className="hover:text-amber-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}

          {applicationStatus && (
            <span
              data-testid="application-stage-chip"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100/70 text-amber-900 dark:bg-amber-950 dark:text-amber-200 font-medium border border-amber-200 dark:border-amber-800"
            >
              Application: {APPLICATION_STAGE_LABELS[applicationStatus]}
              <button
                type="button"
                onClick={clearApplicationStatus}
                aria-label="Remove application stage filter"
                className="hover:text-amber-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}

          {filters.type !== 'All' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-100/70 text-blue-800 dark:bg-blue-950 dark:text-blue-200 font-medium border border-blue-200 dark:border-blue-800">
              Entity: {humanize(filters.type)}
              <button
                type="button"
                onClick={() => handleRemoveFilter('type')}
                aria-label="Remove type filter"
                className="hover:text-blue-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}

          {filters.memberStatus !== 'All' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100/70 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 font-medium border border-emerald-200 dark:border-emerald-800">
              Standing: {
                filters.memberStatus === 'Member' ? 'Active Members' :
                filters.memberStatus === 'RenewalOverdue' ? 'Renewal Overdue' :
                filters.memberStatus === 'Affiliate' ? 'Club Affiliates' :
                filters.memberStatus === 'Pending' ? 'Applications In Review' :
                filters.memberStatus === 'Directory' ? 'Directory Contacts' :
                filters.memberStatus === 'NonMember' ? 'Non-Members' :
                filters.memberStatus
              }
              <button
                type="button"
                onClick={() => handleRemoveFilter('memberStatus')}
                aria-label="Remove memberStatus filter"
                className="hover:text-emerald-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}



          {filters.wing !== 'All' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-100/70 text-purple-800 dark:bg-purple-950 dark:text-purple-200 font-medium border border-purple-200 dark:border-purple-800">
              Wing: {humanize(filters.wing)}
              <button
                type="button"
                onClick={() => handleRemoveFilter('wing')}
                aria-label="Remove wing filter"
                className="hover:text-purple-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}

          {filters.businessCategory !== 'All' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-100/70 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200 font-medium border border-indigo-200 dark:border-indigo-800">
              Sector: {filters.businessCategory}
              <button
                type="button"
                onClick={() => handleRemoveFilter('businessCategory')}
                aria-label="Remove businessCategory filter"
                className="hover:text-indigo-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}

          {filters.businessScale !== 'All' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-100/70 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200 font-medium border border-indigo-200 dark:border-indigo-800">
              Scale: {filters.businessScale}
              <button
                type="button"
                onClick={() => handleRemoveFilter('businessScale')}
                aria-label="Remove businessScale filter"
                className="hover:text-indigo-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}

          {filters.gender !== 'All' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-100/70 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200 font-medium border border-cyan-200 dark:border-cyan-800">
              Gender: {filters.gender}
              <button
                type="button"
                onClick={() => handleRemoveFilter('gender')}
                aria-label="Remove gender filter"
                className="hover:text-cyan-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}

          {filters.district !== 'All' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100/70 text-amber-800 dark:bg-amber-950 dark:text-amber-200 font-medium border border-amber-200 dark:border-amber-800">
              District: {filters.district}
              <button
                type="button"
                onClick={() => handleRemoveFilter('district')}
                aria-label="Remove district filter"
                className="hover:text-amber-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}

          {filters.dsDivision !== 'All' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100/70 text-amber-800 dark:bg-amber-950 dark:text-amber-200 font-medium border border-amber-200 dark:border-amber-800">
              DS: {filters.dsDivision}
              <button
                type="button"
                onClick={() => handleRemoveFilter('dsDivision')}
                aria-label="Remove dsDivision filter"
                className="hover:text-amber-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}

          {filters.gnDivision !== 'All' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100/70 text-amber-800 dark:bg-amber-950 dark:text-amber-200 font-medium border border-amber-200 dark:border-amber-800">
              GN: {filters.gnDivision}
              <button
                type="button"
                onClick={() => handleRemoveFilter('gnDivision')}
                aria-label="Remove gnDivision filter"
                className="hover:text-amber-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}

          <button
            type="button"
            onClick={handleResetAll}
            className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Clear all
          </button>
        </div>
      )}

      {/* Unified Filter Drawer Component */}
      <UnifiedFilterDrawer
        isOpen={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        appliedFilters={filters}
        onApply={handleApplyFilters}
      />

      {/* Directory Content List */}
      {isLoading ? (
        <TableSkeleton rows={4} cols={3} />
      ) : isError ? (
        <ErrorState message="Could not load the participant list." onRetry={() => refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Users}
          title={
            hasFilters
              ? `No ${pageStatus === 'inactive' ? 'deactivated' : 'active'} accounts match your search`
              : pageStatus === 'inactive'
                ? 'No deactivated accounts'
                : 'No active accounts yet'
          }
          description={
            hasFilters
              ? 'Check the spelling, or clear the search and filters to see every account on this tab.'
              : pageStatus === 'inactive'
                ? 'Accounts you deactivate appear here, and can be activated again at any time.'
                : 'Register a participant to start a membership application.'
          }
        >
          {hasFilters && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetAll}
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset All Filters
            </Button>
          )}
          {pageStatus === 'inactive' ? (
            !onSelect && (
              <Button size="sm" variant="outline" type="button" onClick={() => showTab('active')}>
                View active accounts
              </Button>
            )
          ) : (
            <Button size="sm" asChild className="gap-1.5">
              <Link to="/intake/new">
                <UserPlus className="h-4 w-4" />
                Register New Participant
              </Link>
            </Button>
          )}
        </EmptyState>
      ) : (
        <div className="space-y-3">
          <ul
            className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-xs overflow-hidden"
            data-testid="participant-results-list"
          >
            {items.map((p) => (
              <ParticipantRow
                key={p.id}
                participant={p}
                onSelect={onSelect}
                onActivated={handleAccountActivated}
              />
            ))}
          </ul>

          {/* Pagination Controls */}
          <div className="flex items-center justify-between px-1 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Showing {Math.min((page - 1) * PAGE_SIZE + 1, total)}–
              {Math.min(page * PAGE_SIZE, total)} of {total} participant(s)
            </span>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || isPlaceholderData}
                className="h-8 w-8 p-0"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Page {page} of {pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= pages || isPlaceholderData}
                className="h-8 w-8 p-0"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
