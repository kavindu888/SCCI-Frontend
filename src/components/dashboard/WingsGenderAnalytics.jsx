import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Users,
  Award,
  Heart,
  ShieldCheck,
  ArrowRight,
  UserPlus,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useSettings } from '@/hooks/useSettings';
import { registerClubAffiliate } from '@/api/members.api';
import DualToneDonutChart from './DualToneDonutChart';

// P6-9: the 4 clubs from the metrics service (GET /api/dashboard/analytics `clubs`): current enrolments only, the
// Women's Wing female only. No fallback numbers: an empty club shows 0.
const pct = (n, total) => (total > 0 ? Math.round((n / total) * 1000) / 10 : 0);

export default function WingsGenderAnalytics({ analytics }) {
  const kpis = analytics?.kpis;
  const wingsData = (analytics?.clubs ?? []).map((c) => ({
    ...c,
    malePercent: pct(c.male, c.total),
    femalePercent: pct(c.female, c.total),
  }));
  const navigate = useNavigate();
  const [hoveredWingGender, setHoveredWingGender] = useState(null); // { wingCode, gender, count, pct }

  // Dynamically load Youth Age Policy
  const { value: youthSettings } = useSettings('YouthClub');
  const youthMaxAge = youthSettings?.maxAge ?? '…';

  // Filter ONLY the 4 Core Specialized Clubs (Corporate & Association belong to Categories)
  const WING_CLUB_CODES = ['YouthBusinessClub', 'WomensWing', 'LifeMember', 'DifferentlyAbledNetwork'];
  const wings = (wingsData ?? []).filter((w) => WING_CLUB_CODES.includes(w.code));

  // Affiliate Registration Modal State
  const [affiliateModalOpen, setAffiliateModalOpen] = useState(false);
  const [isSubmittingAffiliate, setIsSubmittingAffiliate] = useState(false);
  const [affiliateForm, setAffiliateForm] = useState({
    displayName: '',
    callingName: '',
    mobile: '',
    email: '',
    nic: '',
    gender: 'Male',
    wingType: 'YouthBusinessClub',
    designation: 'Club Affiliate',
    notes: 'Registered as specialized club affiliate participant',
  });

  const handleRegisterAffiliate = async (e) => {
    e.preventDefault();
    if (!affiliateForm.displayName || !affiliateForm.mobile) {
      toast.error('Full Name and Mobile number are required');
      return;
    }
    setIsSubmittingAffiliate(true);
    try {
      const res = await registerClubAffiliate(affiliateForm);
      toast.success(res.message || 'Club affiliate registered successfully');
      setAffiliateModalOpen(false);
      setAffiliateForm({
        displayName: '',
        callingName: '',
        mobile: '',
        email: '',
        nic: '',
        gender: 'Male',
        wingType: 'YouthBusinessClub',
        designation: 'Club Affiliate',
        notes: '',
      });
      if (res.participantId) {
        navigate(`/participants/${res.participantId}`);
      }
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to register club affiliate');
    } finally {
      setIsSubmittingAffiliate(false);
    }
  };

  // Extract Youth Wing and Life Member specifically for the dual-tone charts
  const youthWing = wings.find(
    (w) => w.code === 'YouthBusinessClub' || w.name?.toLowerCase().includes('youth')
  ) ?? { name: 'Youth Business Club', male: 0, female: 0, total: 0, onChamberRoll: 0 };

  const womenWing = wings.find(
    (w) => w.code === 'WomensWing' || w.name?.toLowerCase().includes('women')
  ) ?? { name: "Women's Wing", male: 0, female: 0, total: 0, onChamberRoll: 0 };

  const lifeMemberWing = wings.find(
    (w) => w.code === 'LifeMember' || w.name?.toLowerCase().includes('life')
  ) ?? { name: 'Life Members', male: 0, female: 0, total: 0, onChamberRoll: 0 };

  const diffAbledWing = wings.find(
    (w) => w.code === 'DifferentlyAbledNetwork' || w.name?.toLowerCase().includes('differently')
  ) ?? { name: 'Differently-Abled Network', male: 0, female: 0, total: 0, onChamberRoll: 0 };

  const wingIcons = {
    YouthBusinessClub: Sparkles,
    WomensWing: Award,
    LifeMember: ShieldCheck,
    DifferentlyAbledNetwork: Heart,
  };

  const wingThemes = {
    YouthBusinessClub: {
      badge: `Under-${youthMaxAge} Age Rule`,
      badgeColor: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-sky-300 border-blue-200 dark:border-blue-800',
      iconColor: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-sky-400 border-blue-200 dark:border-blue-800',
      topBorder: 'border-t-2 border-t-blue-600 dark:border-t-blue-500',
      governance: `Open Wing • Auto-archiving at age ${youthMaxAge} to Chamber Alumni`,
    },
    WomensWing: {
      badge: 'Women Entrepreneurship',
      badgeColor: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-800',
      iconColor: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800',
      topBorder: 'border-t-2 border-t-rose-600 dark:border-t-rose-500',
      governance: 'Open Wing • Non-members welcome for business coaching',
    },
    LifeMember: {
      badge: 'Senior Council Standing',
      badgeColor: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800',
      iconColor: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800',
      topBorder: 'border-t-2 border-t-amber-500',
      governance: 'Life members of the chamber',
    },
    DifferentlyAbledNetwork: {
      badge: 'Inclusive Enterprise',
      badgeColor: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
      iconColor: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800',
      topBorder: 'border-t-2 border-t-emerald-500',
      governance: 'Accessible grants, training subsidies & assistive trade tools',
    },
  };

  const heroCards = [
    {
      wingCode: 'YouthBusinessClub',
      title: 'Youth Business Club',
      value: youthWing.total,
      badgeText: `${youthWing.onChamberRoll} on roll (${kpis?.youthPercent ?? 0}%)`,
      badgeStyle: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-sky-300 border-blue-200 dark:border-blue-800',
      subtitle: `Ages ${youthSettings?.minAge ?? '…'} to ${youthMaxAge}`,
      footer: `Open Wing • Auto-archiving at age ${youthMaxAge} to Alumni`,
      icon: Sparkles,
      iconStyle: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-sky-400 border-blue-200 dark:border-blue-800',
      topBorder: 'border-t-2 border-t-blue-600 dark:border-t-blue-500',
    },
    {
      wingCode: 'WomensWing',
      title: "Women's Wing",
      value: womenWing.total,
      badgeText: `${womenWing.onChamberRoll} on roll (${kpis?.womenPercent ?? 0}%)`,
      badgeStyle: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-800',
      subtitle: 'Female participants only',
      footer: 'Open Wing • Business coaching & trade access',
      icon: Award,
      iconStyle: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800',
      topBorder: 'border-t-2 border-t-rose-600 dark:border-t-rose-500',
    },
    {
      wingCode: 'LifeMember',
      title: 'Life Members Wing',
      value: lifeMemberWing.total,
      badgeText: `${lifeMemberWing.onChamberRoll} on roll`,
      badgeStyle: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800',
      subtitle: 'Life members',
      footer: 'Current enrolments (exited members not counted)',
      icon: ShieldCheck,
      iconStyle: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800',
      topBorder: 'border-t-2 border-t-amber-500',
    },
    {
      wingCode: 'DifferentlyAbledNetwork',
      title: 'Differently-Abled Network',
      value: diffAbledWing.total,
      badgeText: `${diffAbledWing.onChamberRoll} on roll`,
      badgeStyle: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
      subtitle: 'Empowered Founders',
      footer: 'Open Wing • Assistive tech & grants subsidies',
      icon: Heart,
      iconStyle: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800',
      topBorder: 'border-t-2 border-t-emerald-500',
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* ── 0. CLUBS HEADER & AFFILIATE ACTION BAR ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#0f1423] p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-sky-400">
            <Sparkles className="h-4 w-4" /> Specialized Wings &amp; Forums (4 Core Clubs)
          </div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
            Chamber Specialized Wings &amp; Non-Member Affiliate Network
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Current club enrolments (members and club affiliates). Exited and deactivated participants are not counted.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setAffiliateModalOpen(true)}
          className="rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2 cursor-pointer shrink-0"
        >
          <UserPlus className="h-4 w-4" /> + Register Club Affiliate (Non-Member)
        </Button>
      </div>

      {/* ── 1. TOP 4 EXECUTIVE WING HERO CARDS ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {heroCards.map((c, idx) => {
          const Icon = c.icon;
          return (
            <div
              key={idx}
              data-testid={`club-card-${c.wingCode}`}
              className={cn(
                'p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white',
                'shadow-sm dark:shadow-xl flex flex-col justify-between transition-all duration-200 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md',
                c.topBorder
              )}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-roboto">
                    {c.title}
                  </span>
                  <div className={cn('h-8 w-8 rounded-xl border flex items-center justify-center shrink-0', c.iconStyle)}>
                    <Icon className="h-4 w-4" />
                  </div>
                </div>

                <div className="flex items-baseline gap-2">
                  <p data-testid="count" className="text-3xl font-extrabold font-roboto tracking-tight text-slate-900 dark:text-white">
                    {c.value}
                  </p>
                  <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', c.badgeStyle)}>
                    {c.badgeText}
                  </span>
                </div>

                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1.5 font-roboto">
                  {c.subtitle}
                </h3>
              </div>

              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 font-medium">
                  {c.footer}
                </p>

                <button
                  type="button"
                  onClick={() => navigate(`/wings/${c.wingCode}`)}
                  className="mt-3 w-full py-1.5 px-3 rounded-lg bg-slate-50 hover:bg-blue-50 dark:bg-slate-800/60 dark:hover:bg-blue-950/40 text-blue-600 dark:text-sky-400 font-bold text-xs flex items-center justify-between border border-slate-200/80 dark:border-slate-700/80 transition-all cursor-pointer group/btn"
                >
                  <span>Explore Directory ({c.value})</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-1" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── 2. DUAL-TONE EXECUTIVE DONUT CHARTS ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <span className="h-4 w-1 rounded-full bg-blue-600 dark:bg-sky-400" />
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2 font-roboto">
                <Users className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                Gender Representation Segregation (Key Wings)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chamber Royal Blue ♂ and Muted Rose ♀ representation segregation
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            Interactive Arcs
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <DualToneDonutChart
            title="Youth Business Club (Gender Split)"
            subtitle={`Entrepreneurs & Future Leaders aged ${youthSettings?.minAge ?? '…'} to ${youthMaxAge}`}
            maleCount={youthWing.male}
            femaleCount={youthWing.female}
            total={youthWing.total}
          />

          <DualToneDonutChart
            title="Life Members Wing (Gender Split)"
            subtitle="Current Life Members Wing enrolments"
            maleCount={lifeMemberWing.male}
            femaleCount={lifeMemberWing.female}
            total={lifeMemberWing.total}
          />
        </div>
      </div>

      {/* ── 3. FULL 6 WINGS ADVANCED MATRIX ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <span className="h-4 w-1 rounded-full bg-blue-600 dark:bg-sky-400" />
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2 font-roboto">
                <Award className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                Club Rosters
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Participation metrics and statutory governance rules
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {wings.map((wing) => {
            const Icon = wingIcons[wing.code] || Users;
            const theme = wingThemes[wing.code] || {
              badge: 'Chamber Wing',
              badgeColor: 'bg-slate-50 text-slate-700 border-slate-200',
              iconColor: 'bg-slate-50 text-slate-600 border-slate-200',
              topBorder: 'border-t-2 border-t-slate-500',
              governance: 'Standard membership participation',
            };

            const isHoveredMale =
              hoveredWingGender?.wingCode === wing.code && hoveredWingGender?.gender === 'male';
            const isHoveredFemale =
              hoveredWingGender?.wingCode === wing.code && hoveredWingGender?.gender === 'female';

            return (
              <div
                key={wing.code}
                data-testid={`roster-card-${wing.code}`}
                className={cn(
                  'p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-xl',
                  'flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md transition-all group relative overflow-hidden',
                  theme.topBorder
                )}
              >
                {/* Interactive Gender Tooltip on progress bar hover */}
                {hoveredWingGender?.wingCode === wing.code && (
                  <div className="absolute top-2 right-4 z-30 pointer-events-none animate-in fade-in duration-150">
                    <div className="px-2.5 py-1 rounded-lg bg-slate-900/95 dark:bg-[#12182b]/95 text-white shadow-xl border border-slate-700 text-center">
                      <p className="text-[10px] font-bold text-sky-300">
                        {hoveredWingGender.gender === 'male' ? 'Male ♂' : 'Female ♀'}: {hoveredWingGender.count} Members ({hoveredWingGender.pct}%)
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${theme.badgeColor}`}>
                        {theme.badge}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 font-roboto mt-1.5">
                        {wing.name}
                      </h4>
                    </div>
                    <div className={`h-8 w-8 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${theme.iconColor}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between mt-2">
                    <p className="text-3xl font-extrabold text-slate-900 dark:text-white font-roboto">
                      {wing.total}
                    </p>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Total Enrolled{wing.notRecorded > 0 ? ` • ${wing.notRecorded} gender not recorded` : ''}
                    </span>
                  </div>

                  {/* Dual-segment Gender Progress Bar */}
                  {wing.total > 0 ? (
                    <div className="mt-4 space-y-1.5">
                      <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex cursor-pointer">
                        {/* Male Segment */}
                        <div
                          style={{ width: `${wing.malePercent}%` }}
                          onMouseEnter={() =>
                            setHoveredWingGender({
                              wingCode: wing.code,
                              gender: 'male',
                              count: wing.male,
                              pct: wing.malePercent,
                            })
                          }
                          onMouseLeave={() => setHoveredWingGender(null)}
                          className={cn(
                            'bg-blue-600 h-full transition-all duration-300',
                            isHoveredMale ? 'brightness-110' : ''
                          )}
                          title={`Male: ${wing.male} (${wing.malePercent}%)`}
                        />
                        {/* Female Segment */}
                        <div
                          style={{ width: `${wing.femalePercent}%` }}
                          onMouseEnter={() =>
                            setHoveredWingGender({
                              wingCode: wing.code,
                              gender: 'female',
                              count: wing.female,
                              pct: wing.femalePercent,
                            })
                          }
                          onMouseLeave={() => setHoveredWingGender(null)}
                          className={cn(
                            'bg-rose-600 h-full transition-all duration-300',
                            isHoveredFemale ? 'brightness-110' : ''
                          )}
                          title={`Female: ${wing.female} (${wing.femalePercent}%)`}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span
                          onMouseEnter={() =>
                            setHoveredWingGender({
                              wingCode: wing.code,
                              gender: 'male',
                              count: wing.male,
                              pct: wing.malePercent,
                            })
                          }
                          onMouseLeave={() => setHoveredWingGender(null)}
                          className={cn(
                            'cursor-pointer transition-colors',
                            isHoveredMale ? 'text-blue-600 dark:text-sky-300 font-bold' : 'text-blue-600 dark:text-sky-400'
                          )}
                        >
                          ♂ {wing.male} ({wing.malePercent}%)
                        </span>
                        <span
                          onMouseEnter={() =>
                            setHoveredWingGender({
                              wingCode: wing.code,
                              gender: 'female',
                              count: wing.female,
                              pct: wing.femalePercent,
                            })
                          }
                          onMouseLeave={() => setHoveredWingGender(null)}
                          className={cn(
                            'cursor-pointer transition-colors',
                            isHoveredFemale ? 'text-rose-600 dark:text-rose-300 font-bold' : 'text-rose-600 dark:text-rose-400'
                          )}
                        >
                          ♀ {wing.female} ({wing.femalePercent}%)
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-center">
                      <span className="text-[11px] text-slate-400 font-medium">
                        No active participants enrolled yet
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-col gap-2">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    {theme.governance}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate(`/wings/${wing.code}`)}
                    className="w-full mt-1 py-1.5 px-3 rounded-lg bg-blue-50/70 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/50 text-blue-700 dark:text-sky-300 font-bold text-xs flex items-center justify-between border border-blue-200 dark:border-blue-900/60 transition-all cursor-pointer group/btn"
                  >
                    <span>View Constituent Members ({wing.total})</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-1" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* REGISTER CLUB AFFILIATE (NON-MEMBER) MODAL */}
      {/* ========================================================================= */}
      {affiliateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-blue-600" />
                  Register Specialized Club Affiliate (Non-Chamber Member)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Allows individuals to enroll in Youth, Women's, or other clubs without full Chamber membership.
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
                  value={affiliateForm.displayName}
                  onChange={(e) => setAffiliateForm({ ...affiliateForm, displayName: e.target.value })}
                  placeholder="e.g. K. D. Kasun Chamara"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Specialized Club / Wing *
                  </label>
                  <select
                    value={affiliateForm.wingType}
                    onChange={(e) => setAffiliateForm({ ...affiliateForm, wingType: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="YouthBusinessClub">Youth Business Club</option>
                    <option value="WomensWing">Women Entrepreneurs' Wing</option>
                    <option value="DifferentlyAbledNetwork">Differently-Abled Network</option>
                    <option value="LifeMember">Life Members Wing</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Affiliate Role
                  </label>
                  <input
                    type="text"
                    value={affiliateForm.designation}
                    onChange={(e) => setAffiliateForm({ ...affiliateForm, designation: e.target.value })}
                    placeholder="e.g. Youth Affiliate / Delegate"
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
                    value={affiliateForm.email}
                    onChange={(e) => setAffiliateForm({ ...affiliateForm, email: e.target.value })}
                    placeholder="affiliate@email.com"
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
                    placeholder="e.g. 199512345678"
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
                  Enrollment Notes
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
