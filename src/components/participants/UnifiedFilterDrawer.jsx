import { useEffect, useState } from 'react';
import {
  X,
  RotateCcw,
  Check,
  Layers,
  UserCheck,
  Building2,
  MapPin,
  Briefcase,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { GEOGRAPHY_DATA } from '@/lib/geographyData';
import { cn } from '@/lib/utils';
import { CATEGORY_LABELS } from '@/lib/enums';

export const INITIAL_FILTERS = {
  type: 'All', // 'All' | 'Individual' | 'Organisation' | 'Association'
  gender: 'All', // 'All' | 'Male' | 'Female'
  wing: 'All', // 'All' | 'WomensWing' | 'YouthBusinessClub' | 'DifferentlyAbledNetwork' | 'LifeMember' | 'multi'
  businessCategory: 'All', // 'All' | 'Manufacturing' | 'Service' | 'Trading'
  businessScale: 'All', // 'All' | 'Micro' | 'Small' | 'Medium' | 'Large' | 'Extra Large' | 'Not enough data'
  district: 'All', // 'All' | 'Ratnapura' | 'Kegalle'
  dsDivision: 'All',
  gnDivision: 'All',
  status: 'active', // 'active' | 'inactive' | 'All'
  memberStatus: 'All', // 'All' | 'Member' | 'NonMember'
  category: 'All', // P8-2: membership category value
  registeredFrom: '', // P8-2: registration date range
  registeredTo: '',
};

export function countActiveFilters(filters) {
  let count = 0;
  if (filters.type && filters.type !== 'All') count++;
  if (filters.gender && filters.gender !== 'All') count++;
  if (filters.wing && filters.wing !== 'All') count++;
  if (filters.businessCategory && filters.businessCategory !== 'All') count++;
  if (filters.businessScale && filters.businessScale !== 'All') count++;
  if (filters.district && filters.district !== 'All') count++;
  if (filters.dsDivision && filters.dsDivision !== 'All') count++;
  if (filters.gnDivision && filters.gnDivision !== 'All') count++;
  if (filters.memberStatus && filters.memberStatus !== 'All') count++;
  if (filters.category && filters.category !== 'All') count++;
  if (filters.registeredFrom) count++;
  if (filters.registeredTo) count++;
  return count;
}

export default function UnifiedFilterDrawer({
  isOpen,
  onClose,
  appliedFilters,
  onApply,
}) {
  const [draft, setDraft] = useState(appliedFilters || INITIAL_FILTERS);

  // Sync draft when drawer opens or appliedFilters changes
  useEffect(() => {
    if (isOpen) {
      setDraft(appliedFilters || INITIAL_FILTERS);
    }
  }, [isOpen, appliedFilters]);

  // Derived DS Divisions based on selected District
  const availableDsDivisions =
    draft.district && draft.district !== 'All' && GEOGRAPHY_DATA[draft.district]
      ? Object.keys(GEOGRAPHY_DATA[draft.district].dsDivisions || {})
      : [
          ...Object.keys(GEOGRAPHY_DATA.Ratnapura?.dsDivisions || {}),
          ...Object.keys(GEOGRAPHY_DATA.Kegalle?.dsDivisions || {}),
        ];

  // Derived GN Divisions based on selected DS Division
  const availableGnDivisions = (() => {
    if (!draft.dsDivision || draft.dsDivision === 'All') return [];
    if (
      draft.district &&
      draft.district !== 'All' &&
      GEOGRAPHY_DATA[draft.district]?.dsDivisions[draft.dsDivision]
    ) {
      return GEOGRAPHY_DATA[draft.district].dsDivisions[draft.dsDivision];
    }
    return (
      GEOGRAPHY_DATA.Ratnapura?.dsDivisions[draft.dsDivision] ||
      GEOGRAPHY_DATA.Kegalle?.dsDivisions[draft.dsDivision] ||
      []
    );
  })();

  const handleChange = (field, value) => {
    setDraft((prev) => {
      const updated = { ...prev, [field]: value };
      // Cascade resets
      if (field === 'district') {
        updated.dsDivision = 'All';
        updated.gnDivision = 'All';
      } else if (field === 'dsDivision') {
        updated.gnDivision = 'All';
      }
      return updated;
    });
  };

  const handleReset = () => {
    setDraft(INITIAL_FILTERS);
  };

  const handleApply = () => {
    onApply(draft);
    onClose();
  };

  const draftActiveCount = countActiveFilters(draft);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity duration-300 animate-in fade-in"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-lg glass-strong rounded-l-2xl flex flex-col animate-in slide-in-from-right duration-300">
          {/* Header */}
          <div className="p-5 border-b border-[color:var(--glass-border)] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#2563EB] text-white">
                <SlidersHorizontal className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  Directory Filters
                  {draftActiveCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-600 text-white shadow-xs">
                      {draftActiveCount} active
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Refine participants across multiple dimensions
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Drawer Body - Filter Sections Matrix */}
          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            {/* 1. Entity Type */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                Entity Classification
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'All', label: 'All Entities' },
                  { id: 'Individual', label: 'General Members (Individual)' },
                  { id: 'Organisation', label: 'Corporate / Corporations' },
                  { id: 'Association', label: 'Trade Associations' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleChange('type', item.id)}
                    className={cn(
                      'p-2.5 rounded-xl text-left border text-xs font-semibold transition-all cursor-pointer',
                      draft.type === item.id
                        ? 'border-blue-600 bg-blue-50/70 text-blue-700 dark:bg-blue-950/40 dark:text-sky-300 dark:border-blue-500 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span>{item.label}</span>
                      {draft.type === item.id && <Check className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400 shrink-0" />}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Membership Status & Account State */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                Membership &amp; Account Status
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'All', label: 'All Statuses' },
                  { id: 'Member', label: 'Active Members' },
                  { id: 'RenewalOverdue', label: 'Renewal Overdue' },
                  { id: 'Affiliate', label: 'Club Affiliates' },
                  { id: 'Pending', label: 'Applications In Review' },
                  { id: 'Directory', label: 'Directory Contacts' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleChange('memberStatus', m.id)}
                    className={cn(
                      'py-2 px-2.5 text-center rounded-xl border text-xs font-semibold transition-all cursor-pointer',
                      draft.memberStatus === m.id
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-500 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleChange('status', 'active')}
                  className={cn(
                    'py-2 px-2.5 text-center rounded-xl border text-xs font-semibold transition-all cursor-pointer',
                    draft.status === 'active'
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-sky-300 dark:border-blue-500 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  )}
                >
                  🟢 Active Accounts
                </button>
                <button
                  type="button"
                  onClick={() => handleChange('status', 'inactive')}
                  className={cn(
                    'py-2 px-2.5 text-center rounded-xl border text-xs font-semibold transition-all cursor-pointer',
                    draft.status === 'inactive'
                      ? 'border-rose-600 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-500 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  )}
                >
                  🔴 Inactive / Deactivated
                </button>
              </div>
            </div>

            {/* 3. Special Wings */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                Chamber Wings &amp; Clubs
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'All', label: 'All Chamber Wings' },
                  { id: 'WomensWing', label: "Women's Wing" },
                  { id: 'YouthBusinessClub', label: 'Youth Business Club' },
                  { id: 'DifferentlyAbledNetwork', label: 'Differently-Abled Network' },
                  { id: 'LifeMember', label: 'Life Member Wing' },
                  { id: 'multi', label: 'Multi-Wing Enrolled' },
                ].map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => handleChange('wing', w.id)}
                    className={cn(
                      'p-2.5 rounded-xl text-left border text-xs font-semibold transition-all cursor-pointer',
                      draft.wing === w.id
                        ? 'border-purple-600 bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-500 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span>{w.label}</span>
                      {draft.wing === w.id && <Check className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400 shrink-0" />}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Business Category & Scale Matrix */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                Business Sector &amp; Enterprise Scale
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['All', 'Manufacturing', 'Service', 'Trading'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleChange('businessCategory', cat)}
                    className={cn(
                      'py-2 px-2 text-center rounded-xl border text-xs font-semibold transition-all cursor-pointer',
                      draft.businessCategory === cat
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-500 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    )}
                  >
                    {cat === 'All' ? 'All Sectors' : cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                {['All', 'Micro', 'Small', 'Medium', 'Large', 'Extra Large', 'Not enough data'].map((scale) => (
                  <button
                    key={scale}
                    type="button"
                    onClick={() => handleChange('businessScale', scale)}
                    className={cn(
                      'py-2 px-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer flex items-center justify-between',
                      draft.businessScale === scale
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-500 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    )}
                  >
                    <span>{scale === 'All' ? 'All Scales' : scale === 'Not enough data' ? scale : `${scale} Scale`}</span>
                    {draft.businessScale === scale && <Check className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />}
                  </button>
                ))}
              </div>
            </div>

            {/* 5. Gender (For Individual Members) */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                Gender (Individuals)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'All', label: 'All' },
                  { id: 'Male', label: 'Male' },
                  { id: 'Female', label: 'Female' },
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleChange('gender', g.id)}
                    className={cn(
                      'py-2 px-2.5 text-center rounded-xl border text-xs font-semibold transition-all cursor-pointer',
                      draft.gender === g.id
                        ? 'border-cyan-600 bg-cyan-50 text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-500 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    )}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {/* P8-2: membership category and registration date range */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                Category &amp; Registration Date
              </label>
              <select
                aria-label="Membership category"
                data-testid="filter-category"
                value={draft.category}
                onChange={(e) => handleChange('category', e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="All">All categories</option>
                {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] font-medium text-slate-500">
                  From
                  <input
                    type="date"
                    aria-label="Registered from"
                    data-testid="filter-date-from"
                    value={draft.registeredFrom}
                    onChange={(e) => handleChange('registeredFrom', e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
                  />
                </label>
                <label className="text-[11px] font-medium text-slate-500">
                  To
                  <input
                    type="date"
                    aria-label="Registered to"
                    data-testid="filter-date-to"
                    value={draft.registeredTo}
                    onChange={(e) => handleChange('registeredTo', e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
                  />
                </label>
              </div>
            </div>

            {/* 6. Geographic Cascading Filters */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                Geography (Province &bull; District &bull; DS &bull; GN)
              </label>
              <div className="space-y-2">
                {/* District Select */}
                <div>
                  <label className="text-[11px] font-medium text-slate-500 mb-1 block">District</label>
                  <select
                    value={draft.district}
                    onChange={(e) => handleChange('district', e.target.value)}
                    aria-label="District"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="All">All Districts</option>
                    <option value="Ratnapura">Ratnapura District</option>
                    <option value="Kegalle">Kegalle District</option>
                  </select>
                </div>

                {/* DS Division Select */}
                <div>
                  <label className="text-[11px] font-medium text-slate-500 mb-1 block">DS Division</label>
                  <select
                    value={draft.dsDivision}
                    onChange={(e) => handleChange('dsDivision', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="All">All DS Divisions</option>
                    {availableDsDivisions.map((ds) => (
                      <option key={ds} value={ds}>
                        {ds}
                      </option>
                    ))}
                  </select>
                </div>

                {/* GN Division Select */}
                {availableGnDivisions.length > 0 && (
                  <div>
                    <label className="text-[11px] font-medium text-slate-500 mb-1 block">
                      GN Division (Grama Niladhari Vasama)
                    </label>
                    <select
                      value={draft.gnDivision}
                      onChange={(e) => handleChange('gnDivision', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                    >
                      <option value="All">All GN Divisions</option>
                      {availableGnDivisions.map((gn) => (
                        <option key={gn} value={gn}>
                          {gn}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset All
            </Button>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleApply}
                className="gap-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                Apply Filters {draftActiveCount > 0 ? `(${draftActiveCount})` : ''}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

