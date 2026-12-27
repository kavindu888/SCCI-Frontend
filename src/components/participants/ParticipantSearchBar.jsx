import { isoToDisplay } from '@/lib/dates';
import { useEffect, useMemo, useState } from 'react';
import { CATEGORY_LABELS } from '@/lib/enums';
import { activationRequest } from '@/lib/lifecycle';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  Power,
  RotateCcw,
  Search,
  SlidersHorizontal,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import ReportButton from '@/reports/ReportButton';
import { applicationsReport } from '@/reports/definitions/applicationsReport';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/common/Common';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useDebounce } from '@/hooks/useDebounce';
import {
  useParticipantList,
  useToggleParticipantStatus,
} from '@/hooks/useParticipants';
import { humanize } from '@/lib/formatters';
import { PERMISSIONS } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { Chip, DistrictChip, WingChip, StatusPill, wingLabel } from '@/components/common/Chip';
import MembershipStandingBadge, { resolveMembershipStanding } from './MembershipStandingBadge';
import UnifiedFilterDrawer, {
  INITIAL_FILTERS,
  countActiveFilters,
} from './UnifiedFilterDrawer';
import { registrationValue } from '@/lib/codes';
import { HistoricalEntryChip } from '@/components/participants/ExistingMemberPanel';
import { LifeMemberChip } from '@/components/common/LifeMemberNo';
import { RatingBadge } from '@/components/ratings/RatingStars';

const PAGE_SIZE = 10;

// P7d-1: the coloured type text on line 2 of a row (logo palette).
const TYPE_TEXT = {
  active_member: 'text-[#1f7a33] dark:text-[#6fd38a]',
  renewal_overdue: 'text-[#8a6410] dark:text-[#f0c766]',
  club_affiliate: 'text-[#0e7390] dark:text-[#5fd0ea]',
  application_pending: 'text-[#8a6410] dark:text-[#f0c766]',
  directory_contact: 'text-slate-600 dark:text-slate-300',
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
    <li
      data-type={p.type}
      className="flex flex-col items-start gap-2.5 px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between lg:gap-4 hover:bg-[#2563EB]/[0.04] dark:hover:bg-white/[0.04] transition-colors"
    >
      <div className="w-full min-w-0 lg:w-auto lg:flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-bold text-slate-900 dark:text-white" style={{ fontFamily: 'var(--font-heading)' }}>
            {p.displayName}
          </p>
          {p.ratingWarning === 'Blacklisted' && <RatingBadge value={p.ratingWarning} />}
          {(p.ratingWarning === 'Red' || p.ratingWarning === 'Orange') && (
            <span data-testid="list-rating-warning" data-colour={p.ratingWarning} className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Rated <RatingBadge value={p.ratingWarning} />
            </span>
          )}
          {wingCount > 1 ? (
            <Chip tone="blue" icon="lifeMember">Multi-Wing ({wingCount})</Chip>
          ) : wingCount === 1 ? (
            <WingChip wing={p.wingEnrollments[0].wingType}>{wingLabel(p.wingEnrollments[0].wingType)}</WingChip>
          ) : null}
          <HistoricalEntryChip participant={p} />
          <LifeMemberChip number={p.member?.lifeMemberNo} />
          {p.district && <DistrictChip>{p.district}</DistrictChip>}
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          <span className={cn('font-semibold', TYPE_TEXT[standing.key])}>
            {standing.subText}
          </span> &bull; {p.scciCode || '—'} &bull; {registrationValue(p.identifier)}
          {p.mobile ? ` • ${p.mobile}` : ''}
          {p.email ? ` • ${p.email}` : ''}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0 lg:flex-nowrap">
        <MembershipStandingBadge participant={p} size="sm" />

        {p.isActive === false && (
          <StatusPill kind="deactivated">Deactivated</StatusPill>
        )}

        {p.isActive === false && (
          <Button
            size="sm"
            variant="outline"
            className="text-xs h-7 gap-1 border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 cursor-pointer"
            disabled={toggleStatus.isPending}
            onClick={async () => {
              const request = await activationRequest(p);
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
          <Button size="sm" variant="outline" asChild className="h-9 rounded-lg px-4 font-bold">
            <Link to={`/participants/${p.id}`}>Open</Link>
          </Button>
        )}
      </div>
    </li>
  );
}

const APPLICATION_STAGE_LABELS = {
  Draft: 'Draft',
  EligibilityReview: 'Pending eligibility',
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
  const [sort, setSort] = useState(''); // '' = by name; lifeMemberNo | lifeMemberNoDesc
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
      [key]: key === 'status' ? pageStatus : key === 'registeredFrom' || key === 'registeredTo' ? '' : 'All',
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
      category: filters.category,
      registeredFrom: filters.registeredFrom,
      registeredTo: filters.registeredTo,
      sort: sort || undefined,
    },
    { enabled: allowed }
  );

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // R1-C: what the Print / Export dialog needs: the same query as this list (tab, search, filters) and a readable summary of it.
  const reportPageData = useMemo(() => {
    const labelled = [
      ['Type', filters.type],
      ['Standing', filters.memberStatus],
      ['Wing', filters.wing],
      ['Business sector', filters.businessCategory],
      ['Category', filters.category],
      ['Scale', filters.businessScale],
      ['Gender', filters.gender],
      ['District', filters.district],
      ['DS division', filters.dsDivision],
      ['GN division', filters.gnDivision],
      ['Registered from', filters.registeredFrom],
      ['Registered to', filters.registeredTo],
      ['Application status', applicationStatus],
      ['Roll sector', rollSector],
      ['Roll scale', rollScale],
    ];
    const summary = labelled.filter(([, v]) => v && v !== 'All').map(([k, v]) => `${k}: ${humanize(v)}`);
    if (debouncedSearch) summary.unshift(`Search: "${debouncedSearch}"`);
    return {
      tab: filters.status === 'inactive' ? 'inactive' : 'active',
      total,
      filterSummary: summary,
      query: {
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
        category: filters.category,
        registeredFrom: filters.registeredFrom,
        registeredTo: filters.registeredTo,
        sort: sort || undefined,
      },
    };
  }, [filters, debouncedSearch, applicationStatus, rollSector, rollScale, total, sort]);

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
      <div className="glass rounded-2xl p-3 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1 sm:min-w-[260px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
          <Input
            aria-label="Search by Name, NIC, or business registration number"
            placeholder="Search by Name, NIC, Member No, Life Member No, or Business Name... (Esc to clear)"
            className="pl-9 pr-20 h-10"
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
            <option value="LifeMember">⭐ Life Members</option>
            <option value="RenewalOverdue">🟠 Renewal Overdue</option>
            <option value="Affiliate">🔵 Club Affiliates</option>
            <option value="Pending">🟡 Applications In Review</option>
            <option value="Directory">⚪ Directory Contacts</option>
          </select>
        </div>

        <div className="shrink-0">
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500 shadow-xs cursor-pointer"
            aria-label="Sort accounts"
          >
            <option value="">Sort: Name</option>
            <option value="lifeMemberNo">Sort: Life Member No (first)</option>
            <option value="lifeMemberNoDesc">Sort: Life Member No (latest)</option>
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
              ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#1B3E9C] dark:text-[#93b4ff]'
              : ''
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

        {/* R1-C: one Print / Export button: our dialog with a live preview (never the browser screen print) */}
        <div className="flex items-center gap-1.5 shrink-0 print:hidden">
          <ReportButton report={applicationsReport} pageData={reportPageData} label="Print / Export" testId="applications-report-button" className="h-10 px-3.5 text-xs font-semibold rounded-xl" />
        </div>
      </div>

      {/* Active Filter Chips Bar */}
      {hasFilters && (
        <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 text-xs">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
            Active Filters:
          </span>

          {debouncedSearch && (
            <Chip tone="blue" size="md">
              Keyword: "{debouncedSearch}"
              <button
                type="button"
                onClick={() => setText('')}
                className="hover:text-blue-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </Chip>
          )}

          {(rollSector || rollScale) && (
            <Chip tone="amber" size="md" data-testid="roll-cell-chip">
              Chamber roll: {[rollSector, rollScale].filter(Boolean).join(' / ')}
              <button
                type="button"
                onClick={clearRollCell}
                aria-label="Remove sector and scale filter"
                className="hover:text-amber-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </Chip>
          )}

          {applicationStatus && (
            <Chip tone="amber" size="md" data-testid="application-stage-chip">
              Application: {APPLICATION_STAGE_LABELS[applicationStatus]}
              <button
                type="button"
                onClick={clearApplicationStatus}
                aria-label="Remove application stage filter"
                className="hover:text-amber-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </Chip>
          )}

          {filters.type !== 'All' && (
            <Chip tone="blue" size="md">
              Entity: {humanize(filters.type)}
              <button
                type="button"
                onClick={() => handleRemoveFilter('type')}
                aria-label="Remove type filter"
                className="hover:text-blue-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </Chip>
          )}

          {filters.memberStatus !== 'All' && (
            <Chip tone="green" size="md">
              Standing: {
                filters.memberStatus === 'Member' ? 'Active Members' :
                filters.memberStatus === 'LifeMember' ? 'Life Members' :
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
            </Chip>
          )}



          {filters.wing !== 'All' && (
            <Chip tone="blue" size="md">
              Wing: {humanize(filters.wing)}
              <button
                type="button"
                onClick={() => handleRemoveFilter('wing')}
                aria-label="Remove wing filter"
                className="hover:text-purple-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </Chip>
          )}

          {filters.businessCategory !== 'All' && (
            <Chip tone="blue" size="md">
              Sector: {filters.businessCategory}
              <button
                type="button"
                onClick={() => handleRemoveFilter('businessCategory')}
                aria-label="Remove businessCategory filter"
                className="hover:text-indigo-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </Chip>
          )}

          {filters.category && filters.category !== 'All' && (
            <Chip tone="cyan" size="md" data-testid="category-chip">
              Category: {CATEGORY_LABELS[filters.category] ?? filters.category}
              <button type="button" onClick={() => handleRemoveFilter('category')} aria-label="Remove category filter" className="cursor-pointer">
                <X className="h-3 w-3" />
              </button>
            </Chip>
          )}

          {(filters.registeredFrom || filters.registeredTo) && (
            <Chip tone="cyan" size="md" data-testid="date-chip">
              Registered: {isoToDisplay(filters.registeredFrom) || '…'} to {isoToDisplay(filters.registeredTo) || '…'}
              <button
                type="button"
                onClick={() => {
                  handleRemoveFilter('registeredFrom');
                  handleRemoveFilter('registeredTo');
                }}
                aria-label="Remove registration date filter"
                className="cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </Chip>
          )}

          {filters.businessScale !== 'All' && (
            <Chip tone="blue" size="md">
              Scale: {filters.businessScale}
              <button
                type="button"
                onClick={() => handleRemoveFilter('businessScale')}
                aria-label="Remove businessScale filter"
                className="hover:text-indigo-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </Chip>
          )}

          {filters.gender !== 'All' && (
            <Chip tone="cyan" size="md">
              Gender: {filters.gender}
              <button
                type="button"
                onClick={() => handleRemoveFilter('gender')}
                aria-label="Remove gender filter"
                className="hover:text-cyan-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </Chip>
          )}

          {filters.district !== 'All' && (
            <Chip tone="amber" size="md">
              District: {filters.district}
              <button
                type="button"
                onClick={() => handleRemoveFilter('district')}
                aria-label="Remove district filter"
                className="hover:text-amber-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </Chip>
          )}

          {filters.dsDivision !== 'All' && (
            <Chip tone="amber" size="md">
              DS: {filters.dsDivision}
              <button
                type="button"
                onClick={() => handleRemoveFilter('dsDivision')}
                aria-label="Remove dsDivision filter"
                className="hover:text-amber-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </Chip>
          )}

          {filters.gnDivision !== 'All' && (
            <Chip tone="amber" size="md">
              GN: {filters.gnDivision}
              <button
                type="button"
                onClick={() => handleRemoveFilter('gnDivision')}
                aria-label="Remove gnDivision filter"
                className="hover:text-amber-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </Chip>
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
        <div className="glass overflow-hidden rounded-2xl">
          <ul
            className="divide-y divide-[color:var(--glass-border)]"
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
          <div className="flex items-center justify-between border-t border-[color:var(--glass-border)] px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
            <span>
              {pages <= 1
                ? `Showing ${total} of ${total}`
                : `Showing ${Math.min((page - 1) * PAGE_SIZE + 1, total)}–${Math.min(page * PAGE_SIZE, total)} of ${total}`}
            </span>

            <div className={cn('flex items-center gap-2', pages <= 1 && 'hidden')}>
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
