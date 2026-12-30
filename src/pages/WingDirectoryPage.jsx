import LifeMemberNo from '@/components/common/LifeMemberNo';
import { useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Sparkles,
  Award,
  ShieldCheck,
  Heart,
  Search,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CreditCard,
  Layers,
  LayoutGrid,
  List,
  Calendar,
  UserPlus,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useParticipantList } from '@/hooks/useParticipants';
import { useSettings } from '@/hooks/useSettings';
import { registerClubAffiliate } from '@/api/members.api';
import { formatDate, humanize } from '@/lib/formatters';
import { chipTone } from '@/components/common/Chip';
import { WING_INFO, wingStanding } from '@/lib/wingInfo';
import ReportButton from '@/reports/ReportButton';
import { makeClubReport } from '@/reports/definitions/clubReport';

const BASE_WING_CONFIGS = {
  YouthBusinessClub: {
    ...WING_INFO.YouthBusinessClub,
    badgeColor: chipTone('blue'),
    iconColor: chipTone('blue'),
    topBorder: 'border-t-4 border-t-blue-600 dark:border-t-blue-500',
    icon: Sparkles,
  },
  WomensWing: {
    ...WING_INFO.WomensWing,
    badgeColor: chipTone('red'),
    iconColor: chipTone('red'),
    topBorder: 'border-t-4 border-t-rose-600 dark:border-t-rose-500',
    icon: Award,
  },
  LifeMember: {
    ...WING_INFO.LifeMember,
    badgeColor: chipTone('amber'),
    iconColor: chipTone('amber'),
    topBorder: 'border-t-4 border-t-amber-500',
    icon: ShieldCheck,
  },
  DifferentlyAbledNetwork: {
    ...WING_INFO.DifferentlyAbledNetwork,
    badgeColor: chipTone('green'),
    iconColor: chipTone('green'),
    topBorder: 'border-t-4 border-t-emerald-500',
    icon: Heart,
  },
};

// R1B: the same rule as the Dashboard (a "current" enrolment), shared with the club reports in src/lib/wingInfo.js.
const standingOf = (enrollment) => wingStanding(enrollment);

export default function WingDirectoryPage() {
  const { wingType } = useParams();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [genderFilter, setGenderFilter] = useState('ALL'); // 'ALL' | 'Male' | 'Female'
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'ALUMNI'
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'

  // Non-member affiliate registration modal
  const [affiliateModalOpen, setAffiliateModalOpen] = useState(false);
  const [isSubmittingAffiliate, setIsSubmittingAffiliate] = useState(false);
  const [affiliateForm, setAffiliateForm] = useState({
    displayName: '',
    callingName: '',
    mobile: '',
    email: '',
    nic: '',
    gender: 'Male',
    wingType: wingType || 'YouthBusinessClub',
    designation: 'Club Affiliate Delegate',
    notes: 'Registered as specialized club affiliate non-member',
  });

  // Dynamically load Youth Age Policy from Admin Settings
  const { value: youthSettings } = useSettings('YouthClub');
  const youthMaxAge = youthSettings?.maxAge ?? '…';

  // Construct dynamic wing configuration reflecting real-time policy rules
  const config = useMemo(() => {
    const base = BASE_WING_CONFIGS[wingType] || {
      name: humanize(wingType) || 'Specialized Wing Forum',
      subtitle: 'Chamber Specialized Network Directory',
      badge: 'Specialized Forum',
      badgeColor: chipTone('blue'),
      iconColor: chipTone('blue'),
      topBorder: 'border-t-4 border-t-purple-600',
      icon: Layers,
      governance: 'Standard Chamber Constitution rules and specialized forum oversight.',
      defaultFee: 'Club Membership Fee Applies',
    };

    if (wingType === 'YouthBusinessClub') {
      return {
        ...base,
        subtitle: `Under-${youthMaxAge} Entrepreneurs, Innovators & Next-Gen Successors`,
        badge: `Under-${youthMaxAge} Age Rule`,
        governance: `Open Wing Forum • Auto-archiving at age ${youthMaxAge} to Chamber Alumni • Annual Youth Club Subscription Fee applies.`,
      };
    }
    return base;
  }, [wingType, youthMaxAge]);

  const Icon = config.icon;

  // R1-G: the Print / Export dialog for this club; it honours this page's search and filters.
  const clubReport = useMemo(() => makeClubReport({ defaultClubs: [wingType] }), [wingType]);
  const clubReportPageData = useMemo(
    () => ({ search: searchTerm.trim(), gender: genderFilter, status: statusFilter }),
    [searchTerm, genderFilter, statusFilter],
  );

  // Query participants enrolled in this wing
  const { data, isLoading, refetch } = useParticipantList({
    wing: wingType,
    pageSize: 1000,
    status: 'active', // deactivated participants are not part of the wing roll (same rule as the dashboard)
  });

  const participants = data?.items || [];

  // Filter participants
  const filteredParticipants = useMemo(() => {
    return participants.filter((p) => {
      // 1. Search term match
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const nameMatch = (p.displayName || '').toLowerCase().includes(query);
        const idMatch = `${p.scciCode || ''} ${p.identifier || ''}`.toLowerCase().includes(query);
        const nicMatch = (p.individualProfile?.nic || '').toLowerCase().includes(query);
        const busMatch = (p.businessProfiles || []).some((b) =>
          (b.businessName || b.tradingName || '').toLowerCase().includes(query)
        );
        const numberMatch = `${p.member?.membershipNo || ''} ${p.member?.lifeMemberNo || ''}`.toLowerCase().includes(query);
        if (!nameMatch && !idMatch && !nicMatch && !busMatch && !numberMatch) return false;
      }

      // 2. Gender match
      if (genderFilter !== 'ALL') {
        const pGender = p.individualProfile?.gender;
        if (pGender !== genderFilter) return false;
      }

      // 3. Status match (Active vs Alumni in this wing)
      const enrollment = (p.wingEnrollments || []).find((w) => w.wingType === wingType);
      if (statusFilter === 'ACTIVE') {
        if (standingOf(enrollment) !== 'current') return false;
      } else if (statusFilter === 'ALUMNI') {
        if (standingOf(enrollment) !== 'alumni') return false;
      }

      return true;
    });
  }, [participants, searchTerm, genderFilter, statusFilter, wingType]);

  // Summary counts
  const standings = participants.map((p) => standingOf((p.wingEnrollments || []).find((w) => w.wingType === wingType)));
  const alumniCount = standings.filter((s) => s === 'alumni').length;
  const exitedCount = standings.filter((s) => s === 'exited').length;
  const totalCount = standings.filter((s) => s === 'current').length; // equals the Dashboard club card
  const maleCount = participants.filter((p) => p.individualProfile?.gender === 'Male').length;
  const femaleCount = participants.filter((p) => p.individualProfile?.gender === 'Female').length;

  const handleRegisterAffiliate = async (e) => {
    e.preventDefault();
    if (!affiliateForm.displayName || !affiliateForm.mobile) {
      toast.error('Full Name and Mobile number are required');
      return;
    }
    setIsSubmittingAffiliate(true);
    try {
      const res = await registerClubAffiliate({
        ...affiliateForm,
        wingType: wingType || affiliateForm.wingType,
      });
      toast.success(res.message || 'Club affiliate registered successfully');
      setAffiliateModalOpen(false);
      setAffiliateForm({
        displayName: '',
        callingName: '',
        mobile: '',
        email: '',
        nic: '',
        gender: 'Male',
        wingType: wingType || 'YouthBusinessClub',
        designation: 'Club Affiliate Delegate',
        notes: '',
      });
      refetch();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to register club affiliate');
    } finally {
      setIsSubmittingAffiliate(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* ── Top Header Navigation & Action Bar ── */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-800">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/?tab=wings')}
          className="w-fit gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard (Wings Tab)</span>
        </Button>

        <div className="flex flex-wrap items-center gap-3">
          <ReportButton
            report={clubReport}
            pageData={clubReportPageData}
            label="Print / Export"
            testId="club-report-button"
            className="rounded-xl text-xs font-bold"
          />

          <Button
            type="button"
            onClick={() => {
              setAffiliateForm((prev) => ({
                ...prev,
                wingType: wingType || 'YouthBusinessClub',
                designation: `${config.name} Affiliate Delegate`,
              }));
              setAffiliateModalOpen(true);
            }}
            className="rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <UserPlus className="h-4 w-4" /> Register Non-Member Club Affiliate
          </Button>

          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 hidden sm:inline">
            SCCI Directory Category:
          </span>
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${config.badgeColor}`}>
            {config.badge}
          </span>
        </div>
      </div>

      {/* ── Wing Banner Card ── */}
      <div
        className={`p-6 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden ${config.topBorder}`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className={`h-14 w-14 rounded-2xl border flex items-center justify-center shrink-0 ${config.iconColor}`}>
              <Icon className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white font-roboto">
                  {config.name}
                </h1>
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {totalCount} Enrolled Member{totalCount === 1 ? '' : 's'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
                {config.subtitle}
              </p>
              <div className="mt-3 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300 max-w-3xl">
                <strong className="text-slate-900 dark:text-white">Constitutional Rule &amp; Governance: </strong>
                {config.governance}
              </div>
            </div>
          </div>

          {/* Quick Stats Column */}
          <div className="flex md:flex-col gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800 md:pl-6 text-xs">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Gender Split</span>
              <span className="font-bold text-blue-600 dark:text-sky-400">♂ {maleCount} Male</span> &bull;{' '}
              <span className="font-bold text-rose-600 dark:text-rose-400">♀ {femaleCount} Female</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Standing</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {totalCount} Active
              </span>
              {alumniCount > 0 && (
                <span className="text-amber-600 dark:text-amber-400 font-bold ml-1.5">
                  &bull; {alumniCount} Alumni
                </span>
              )}
              {exitedCount > 0 && (
                <span className="text-slate-500 dark:text-slate-400 font-bold ml-1.5">
                  &bull; {exitedCount} Exited
                </span>
              )}
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Club Fee Standing</span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">{config.defaultFee}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Filters & Search Controls ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-2 flex-1 max-w-md relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search member by name, NIC, SCCI ID, enterprise..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Gender Filter */}
          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 px-2.5 py-2"
          >
            <option value="ALL">All Genders</option>
            <option value="Male">Male ♂</option>
            <option value="Female">Female ♀</option>
          </select>

          {/* Standing Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 px-2.5 py-2"
          >
            <option value="ALL">All Standing</option>
            <option value="ACTIVE">Active Members</option>
            <option value="ALUMNI">Alumni Only</option>
          </select>

          {/* View Toggle */}
          <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-2 text-xs transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-2 text-xs transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
              title="Table View"
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ── Content View (Grid / Table) ── */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1423] space-y-3 animate-pulse"
            >
              <div className="h-5 w-24 bg-slate-200 dark:bg-slate-800 rounded"></div>
              <div className="h-4 w-40 bg-slate-200 dark:bg-slate-800 rounded"></div>
              <div className="h-3 w-32 bg-slate-100 dark:bg-slate-800/60 rounded"></div>
            </div>
          ))}
        </div>
      ) : filteredParticipants.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-8 space-y-3">
          <Icon className="h-10 w-10 text-slate-400 mx-auto" />
          <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm">
            No Members Found Matching Criteria
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Try adjusting your search query, gender filter, or register a new non-member affiliate delegate.
          </p>
          <div className="pt-2">
            <Button
              type="button"
              onClick={() => setAffiliateModalOpen(true)}
              className="rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
            >
              <UserPlus className="h-4 w-4 mr-1.5" /> Register Non-Member Affiliate Now
            </Button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredParticipants.map((p) => {
            const enrollment = (p.wingEnrollments || []).find((w) => w.wingType === wingType);
            const isAlumni = enrollment?.isAlumni;
            const exited = standingOf(enrollment) === 'exited';
            const primaryBiz = (p.businessProfiles || []).find((b) => b.isPrimary) || (p.businessProfiles || [])[0];

            return (
              <div
                key={p.id}
                className="p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                      {p.isMember ? 'Chamber Member' : 'Club Affiliate'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        isAlumni
                          ? chipTone('amber')
                          : exited
                            ? chipTone('grey')
                            : chipTone('green')
                      }`}
                    >
                      {isAlumni ? 'Alumni Forum' : exited ? 'Exited' : (p.isMember ? 'Active Member' : 'Active Affiliate')}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
                      {p.displayName ? p.displayName.charAt(0).toUpperCase() : 'M'}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                        {p.displayName}
                      </h4>
                      <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                        ID: {p.scciCode || '—'} {p.individualProfile?.nic ? `• NIC: ${p.individualProfile.nic}` : ''}
                      </p>
                      {p.member?.lifeMemberNo && (
                        <p className="text-[11px] mt-0.5"><LifeMemberNo number={p.member.lifeMemberNo} memberNo={p.member.membershipNo} /></p>
                      )}
                    </div>
                  </div>

                  {primaryBiz && (
                    <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs flex items-center gap-2 text-slate-700 dark:text-slate-300">
                      <Briefcase className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                      <span className="truncate font-medium">{primaryBiz.businessName || primaryBiz.tradingName}</span>
                      {primaryBiz.sector && (
                        <span className="text-[10px] text-slate-400 shrink-0">({primaryBiz.sector})</span>
                      )}
                    </div>
                  )}

                  <div className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <span>Enrolled: {enrollment?.enrolledDate ? formatDate(enrollment.enrolledDate) : 'Recently'}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CreditCard className="h-3.5 w-3.5 text-emerald-600" />
                      <span className="font-medium text-emerald-600 dark:text-emerald-400">Club Fee: Paid / Active</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">{p.mobile || '—'}</span>
                  <Link
                    to={`/participants/${p.id}`}
                    className="text-xs font-bold text-blue-600 dark:text-sky-400 hover:text-blue-700 flex items-center gap-1"
                  >
                    <span>View Profile</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ── Table View ── */
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1423] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-semibold">
                <tr>
                  <th className="px-4 py-3">Member / Participant</th>
                  <th className="px-3 py-3">System ID</th>
                  <th className="px-3 py-3">NIC / Document</th>
                  <th className="px-3 py-3">Primary Enterprise</th>
                  <th className="px-3 py-3">Contact</th>
                  <th className="px-3 py-3">Standing</th>
                  <th className="px-3 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {filteredParticipants.map((p) => {
                  const enrollment = (p.wingEnrollments || []).find((w) => w.wingType === wingType);
                  const primaryBiz = (p.businessProfiles || []).find((b) => b.isPrimary) || (p.businessProfiles || [])[0];

                  return (
                    <tr
                      key={p.id}
                      onClick={() => navigate(`/participants/${p.id}`)}
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900 dark:text-white">{p.displayName}</div>
                        <div className="text-[10px] text-slate-400">{p.isMember ? 'Full Member' : 'Club Affiliate'}</div>
                        {p.member?.lifeMemberNo && (
                          <div className="text-[10px]"><LifeMemberNo number={p.member.lifeMemberNo} memberNo={p.member.membershipNo} /></div>
                        )}
                      </td>
                      <td className="px-3 py-3 font-mono font-semibold text-slate-800 dark:text-slate-200">
                        {p.scciCode || '—'}
                      </td>
                      <td className="px-3 py-3 font-mono">{p.individualProfile?.nic || '—'}</td>
                      <td className="px-3 py-3">
                        {primaryBiz ? (
                          <div>
                            <div className="font-medium text-slate-800 dark:text-slate-200">
                              {primaryBiz.businessName || primaryBiz.tradingName}
                            </div>
                            <div className="text-[10px] text-slate-400">{primaryBiz.sector || 'Sector'}</div>
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <div>{p.mobile || '—'}</div>
                        <div className="text-[10px] text-slate-400">{p.district || 'Ratnapura'}</div>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            enrollment?.isAlumni
                              ? chipTone('amber')
                              : standingOf(enrollment) === 'exited'
                                ? chipTone('grey')
                                : chipTone('green')
                          }`}
                        >
                          {enrollment?.isAlumni ? 'Alumni' : standingOf(enrollment) === 'exited' ? 'Exited' : 'Active'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/participants/${p.id}`);
                          }}
                          className="h-7 text-xs font-semibold text-blue-600 dark:text-sky-400 hover:text-blue-700"
                        >
                          Profile &rarr;
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* REGISTER NON-MEMBER CLUB AFFILIATE MODAL */}
      {/* ========================================================================= */}
      {affiliateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-blue-600" />
                  Register {config.name} Affiliate (Non-Chamber Member)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Save non-member individual details and enroll directly into {config.name}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAffiliateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleRegisterAffiliate} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Full Name / Display Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={affiliateForm.displayName}
                  onChange={(e) => setAffiliateForm({ ...affiliateForm, displayName: e.target.value })}
                  placeholder="e.g. Ruwantha Dhanushka Perera"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Enrolling Club / Wing
                  </label>
                  <select
                    value={affiliateForm.wingType}
                    onChange={(e) => setAffiliateForm({ ...affiliateForm, wingType: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="YouthBusinessClub">Youth Business Club</option>
                    <option value="WomensWing">Women Entrepreneurs' Wing</option>
                    <option value="DifferentlyAbledNetwork">Differently-Abled Network</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Affiliate Role / Title
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={affiliateForm.designation}
                    onChange={(e) => setAffiliateForm({ ...affiliateForm, designation: e.target.value })}
                    placeholder="e.g. Youth Affiliate Delegate"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Mobile Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={affiliateForm.mobile}
                    onChange={(e) => setAffiliateForm({ ...affiliateForm, mobile: e.target.value })}
                    placeholder="+94 77 123 4567"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    maxLength={200}
                    value={affiliateForm.email}
                    onChange={(e) => setAffiliateForm({ ...affiliateForm, email: e.target.value })}
                    placeholder="affiliate@domain.lk"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    National ID (NIC)
                  </label>
                  <input
                    type="text"
                    value={affiliateForm.nic}
                    onChange={(e) => setAffiliateForm({ ...affiliateForm, nic: e.target.value })}
                    placeholder="e.g. 199912345678"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Gender
                  </label>
                  <select
                    value={affiliateForm.gender}
                    onChange={(e) => setAffiliateForm({ ...affiliateForm, gender: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Affiliate Roster Notes
                </label>
                <input
                  type="text"
                  value={affiliateForm.notes}
                  onChange={(e) => setAffiliateForm({ ...affiliateForm, notes: e.target.value })}
                  placeholder="Special forum background or coaching intake"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAffiliateModalOpen(false)}
                  className="rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </Button>
                <LoadingButton
                  type="submit"
                  loading={isSubmittingAffiliate}
                  size="sm"
                  className="rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  Register &amp; Enroll Affiliate
                </LoadingButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
