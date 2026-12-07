import { Chip } from '@/components/common/Chip';
import React from 'react';
import {
  Award,
  Briefcase,
  Building2,
  CheckSquare,
  HeartHandshake,
  Plus,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  UsersRound,
  Zap,
} from 'lucide-react';
import { humanize } from '@/lib/formatters';
import { useSettings } from '@/hooks/useSettings';

const CATEGORY_METADATA = {
  IndividualNormal: {
    icon: Briefcase,
    color: 'blue',
    badge: 'General Membership (Standard Enterprise)',
    description: 'Official SCCI Membership Form: Size classification, entrepreneur profile, challenges & services.',
  },
  IndividualWomen: {
    icon: Sparkles,
    color: 'pink',
    badge: "Women Entrepreneurs' Wing (General Membership)",
    description: "Official SCCI WEW Form: Business ownership, employee breakdown, turnover, and specialized women's wing support.",
  },
  Corporate: {
    icon: Building2,
    color: 'indigo',
    badge: 'Corporate / Corporation Membership',
    description: 'Official SCCI Corporate Form: Authorized delegates, Board of Directors, branch network, executive representatives & Chamber benefits.',
  },
  Association: {
    icon: Users,
    color: 'amber',
    badge: 'Trade Association / Society',
    description: 'Official SCCI Association Form: Affiliated enterprises count, gazette ref, liaison officers, and joint policy advocacy.',
  },
  ApprovedAssociation: {
    icon: Award,
    color: 'emerald',
    badge: 'Statutory Approved Association',
    description: 'Official SCCI Statutory Association Form: Ministerial approval ref, gazette notice, AGM compliance, and provincial scope.',
  },
  LifeMember: {
    icon: HeartHandshake,
    color: 'purple',
    badge: 'Life Fellow / Lifetime Member',
    description: 'Official SCCI Life Member Form: Sustained commercial leadership citation, standing years, and endowment tier.',
  },
  YouthBusinessClub: {
    icon: Zap,
    color: 'cyan',
    badge: 'Youth Business Club (< 40 Yrs)',
    description: 'Official SCCI Youth Club Form: Age bracket, qualifications, startup phase, innovation highlights & mentor linkages.',
  },
  DifferentlyAbled: {
    icon: UsersRound,
    color: 'teal',
    badge: "Differently-Abled Entrepreneurs' Network",
    description: 'Official SCCI Network Form: Disability category, assistive support level, business experience & tailored SCCI support.',
  },
};

// ─── Multi-Select Checkbox Group Helper ──────────────────────────────────────
function CheckboxGroup({ label, options, selected = [], onChange, columns = 3 }) {
  const toggle = (opt) => {
    if (selected.includes(opt)) {
      onChange(selected.filter((item) => item !== opt));
    } else {
      onChange([...selected, opt]);
    }
  };

  const gridCols =
    columns === 2 ? 'sm:grid-cols-2' : columns === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
        {label}
      </label>
      <div className={`grid gap-2 ${gridCols}`}>
        {options.map((opt) => {
          const isChecked = selected.includes(opt);
          return (
            <button
              type="button"
              key={opt}
              onClick={() => toggle(opt)}
              className={`flex items-center gap-2 rounded-lg border p-2 text-left text-xs transition-all cursor-pointer ${
                isChecked
                  ? 'border-blue-600 bg-blue-50/80 text-blue-900 font-medium dark:border-sky-500 dark:bg-sky-950/40 dark:text-sky-200'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                  isChecked
                    ? 'border-blue-600 bg-blue-600 text-white dark:border-sky-500 dark:bg-sky-500'
                    : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800'
                }`}
              >
                {isChecked && <CheckSquare className="h-3 w-3" />}
              </div>
              <span className="truncate">{opt}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Main Dynamic Component ──────────────────────────────────────────────────
export default function CategorySpecificFormFields({ category, values = {}, onChange }) {
  // R1B (D10): the wording of the youth age limit follows the Youth Club setting; the stored values stay as they are.
  const { value: youthSettings } = useSettings('YouthClub');
  const youthMax = youthSettings?.maxAge ?? 40;
  if (!category) return null;

  const meta = CATEGORY_METADATA[category];
  const Icon = meta?.icon || Briefcase;

  const handleFieldChange = (key, val) => {
    onChange({
      ...values,
      [key]: val,
    });
  };

  // Helper for Directors array (Corporate)
  const directors = values.boardOfDirectors || [
    { name: '', designation: '', contact: '', email: '' },
  ];
  const updateDirector = (index, field, val) => {
    const updated = [...directors];
    updated[index] = { ...updated[index], [field]: val };
    handleFieldChange('boardOfDirectors', updated);
  };
  const addDirector = () => {
    handleFieldChange('boardOfDirectors', [
      ...directors,
      { name: '', designation: '', contact: '', email: '' },
    ]);
  };
  const removeDirector = (index) => {
    if (directors.length <= 1) return;
    const updated = directors.filter((_, i) => i !== index);
    handleFieldChange('boardOfDirectors', updated);
  };

  return (
    <div className="space-y-5 rounded-xl border border-blue-500/20 bg-blue-50/40 dark:bg-blue-950/20 p-4 sm:p-5 transition-all">
      {/* Category Official Header */}
      <div className="flex items-start gap-3.5 border-b border-blue-200/60 dark:border-blue-900/40 pb-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs dark:bg-sky-500">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-sky-300">
              {meta?.badge ?? humanize(category)}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 font-roboto">
            {meta?.description}
          </p>
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* 1. INDIVIDUAL NORMAL (Official Section 05, 07, 08, 11)                   */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {category === 'IndividualNormal' && (
        <div className="space-y-4">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Entrepreneur Profile Category
              </label>
              <select
                value={values.entrepreneurCategory ?? 'Normal / General Entrepreneur'}
                onChange={(e) => handleFieldChange('entrepreneurCategory', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Normal / General Entrepreneur">Normal / General Entrepreneur</option>
                <option value="Youth Entrepreneur (Below 40 Years)">{`Youth Entrepreneur (Below ${youthMax} Years)`}</option>
                <option value="Women Entrepreneur">Women Entrepreneur</option>
                <option value="Senior Entrepreneur">Senior Entrepreneur</option>
                <option value="Family Business">Family Business</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Years in Business
              </label>
              <select
                value={values.yearsInBusiness ?? '1–5 years'}
                onChange={(e) => handleFieldChange('yearsInBusiness', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Less than 1 year">Less than 1 year</option>
                <option value="1–5 years">1–5 years</option>
                <option value="5–10 years">5–10 years</option>
                <option value="More than 10 years">More than 10 years</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Annual Turnover Bracket
              </label>
              <select
                value={values.annualTurnoverBracket ?? 'Rs. 10 – 50 Million'}
                onChange={(e) => handleFieldChange('annualTurnoverBracket', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Below Rs. 1 Million">Below Rs. 1 Million</option>
                <option value="Rs. 1 – 10 Million">Rs. 1 – 10 Million</option>
                <option value="Rs. 10 – 50 Million">Rs. 10 – 50 Million</option>
                <option value="Rs. 50 – 250 Million">Rs. 50 – 250 Million</option>
                <option value="Above Rs. 250 Million">Above Rs. 250 Million</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Preferred Communication Language
              </label>
              <select
                value={values.preferredLanguage ?? 'Sinhala'}
                onChange={(e) => handleFieldChange('preferredLanguage', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Sinhala">Sinhala</option>
                <option value="Tamil">Tamil</option>
                <option value="English">English</option>
              </select>
            </div>
          </div>

          {/* Employee Breakdown (Section 05) */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 p-3">
            <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
              Number of Employees Breakdown
            </h4>
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
              <div>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">Permanent Male</span>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={values.permMaleEmployees ?? ''}
                  onChange={(e) => handleFieldChange('permMaleEmployees', e.target.value ? Number(e.target.value) : '')}
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">Permanent Female</span>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={values.permFemaleEmployees ?? ''}
                  onChange={(e) => handleFieldChange('permFemaleEmployees', e.target.value ? Number(e.target.value) : '')}
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">Temporary Male</span>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={values.tempMaleEmployees ?? ''}
                  onChange={(e) => handleFieldChange('tempMaleEmployees', e.target.value ? Number(e.target.value) : '')}
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">Temporary Female</span>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={values.tempFemaleEmployees ?? ''}
                  onChange={(e) => handleFieldChange('tempFemaleEmployees', e.target.value ? Number(e.target.value) : '')}
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Current Business Challenges (Section 08) - Optional */}
          <CheckboxGroup
            label="Current Business Challenges (Optional)"
            options={[
              'Marketing',
              'Finance',
              'Technology',
              'Human Resources',
              'Export Development',
              'Productivity Improvement',
              'Digital Transformation',
              'Quality Certification',
              'Business Expansion',
            ]}
            selected={values.businessChallenges || []}
            onChange={(items) => handleFieldChange('businessChallenges', items)}
          />

          {/* Services Interested from SCCI (Section 08) */}
          <CheckboxGroup
            label="Services Interested from SCCI"
            options={[
              'Business Consultancy',
              'Training Programmes',
              'Market Linkages',
              'Buyer Meetings',
              'Export Support',
              'Business Diagnostics',
              'Mentoring',
              'Job Bank Services',
              'Networking Events',
              'Policy Advocacy',
            ]}
            selected={values.servicesInterested || []}
            onChange={(items) => handleFieldChange('servicesInterested', items)}
          />

          {/* Chamber Activities Interest (Section 11) */}
          <CheckboxGroup
            label="Interested in Chamber Activities"
            columns={4}
            options={['Committees', 'Sector Associations', 'Business Forums', 'Mentoring Activities']}
            selected={values.chamberActivitiesInterested || []}
            onChange={(items) => handleFieldChange('chamberActivitiesInterested', items)}
          />
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* 2. INDIVIDUAL WOMEN (Official WEW Form Section 02, 03, 04, 05)           */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {category === 'IndividualWomen' && (
        <div className="space-y-4">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Business Ownership Structure
              </label>
              <select
                value={values.businessOwnership ?? 'Sole Owner'}
                onChange={(e) => handleFieldChange('businessOwnership', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Sole Owner">Sole Owner</option>
                <option value="Partnership">Partnership</option>
                <option value="Company">Company</option>
                <option value="Family Business">Family Business</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Years in Business
              </label>
              <select
                value={values.yearsInBusiness ?? '1–5 Years'}
                onChange={(e) => handleFieldChange('yearsInBusiness', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Below 1 Year">Below 1 Year</option>
                <option value="1–5 Years">1–5 Years</option>
                <option value="5–10 Years">5–10 Years</option>
                <option value="Above 10 Years">Above 10 Years</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Annual Turnover
              </label>
              <select
                value={values.annualTurnover ?? 'Rs. 1–10 Million'}
                onChange={(e) => handleFieldChange('annualTurnover', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Below Rs. 1 Million">Below Rs. 1 Million</option>
                <option value="Rs. 1–10 Million">Rs. 1–10 Million</option>
                <option value="Rs. 10–50 Million">Rs. 10–50 Million</option>
                <option value="Above Rs. 50 Million">Above Rs. 50 Million</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Main Products / Services
              </label>
              <input
                type="text"
                placeholder="e.g. Handmade Crafts, Spices, Herbal Tea"
                value={values.mainProductsOrServices ?? ''}
                onChange={(e) => handleFieldChange('mainProductsOrServices', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Support Required from WEW (Section 05) */}
          <CheckboxGroup
            label="Support Required from Women Entrepreneurs' Wing"
            options={[
              'Business Training',
              'Digital Marketing',
              'Financial Management',
              'Branding & Packaging',
              'Market Linkages',
              'Export Development',
              'Mentoring',
              'Access to Finance',
              'Networking Opportunities',
            ]}
            selected={values.supportRequiredWEW || []}
            onChange={(items) => handleFieldChange('supportRequiredWEW', items)}
          />
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* 3. YOUTH BUSINESS CLUB (Official Youth Form Section 01, 02, 03, 04)      */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {category === 'YouthBusinessClub' && (
        <div className="space-y-4">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Age Category
              </label>
              <select
                value={values.ageCategory ?? '25–30 Years'}
                onChange={(e) => handleFieldChange('ageCategory', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Below 25 Years">Below 25 Years</option>
                <option value="25–30 Years">25–30 Years</option>
                <option value="31–40 Years">{`31–${youthMax} Years`}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Educational Qualification
              </label>
              <select
                value={values.educationalQualification ?? 'Degree'}
                onChange={(e) => handleFieldChange('educationalQualification', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="O/L">O/L</option>
                <option value="A/L">A/L</option>
                <option value="Diploma">Diploma</option>
                <option value="Degree">Degree</option>
                <option value="Professional Qualification">Professional Qualification</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Business Type
              </label>
              <select
                value={values.businessType ?? 'Startup'}
                onChange={(e) => handleFieldChange('businessType', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Startup">Startup</option>
                <option value="Existing Business">Existing Business</option>
                <option value="Family Business">Family Business</option>
                <option value="Innovation-Based Business">Innovation-Based Business</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Current Entrepreneurial Status
              </label>
              <select
                value={values.currentStatus ?? 'Full-Time Entrepreneur'}
                onChange={(e) => handleFieldChange('currentStatus', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Student Entrepreneur">Student Entrepreneur</option>
                <option value="Full-Time Entrepreneur">Full-Time Entrepreneur</option>
                <option value="Part-Time Entrepreneur">Part-Time Entrepreneur</option>
                <option value="Seeking Business Opportunity">Seeking Business Opportunity</option>
              </select>
            </div>
          </div>

          {/* Business Development Requirements (Section 04) */}
          <CheckboxGroup
            label="Business Development Requirements"
            options={[
              'Startup Guidance',
              'Business Plan Development',
              'Mentoring',
              'Innovation Support',
              'Investor Linkages',
              'Export Opportunities',
              'Leadership Development',
              'Networking Events',
            ]}
            selected={values.businessRequirementsYouth || []}
            onChange={(items) => handleFieldChange('businessRequirementsYouth', items)}
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Primary Business Challenge / Problem Statement
            </label>
            <input
              type="text"
              placeholder="e.g. Access to seed capital and angel investors for agri-drone software"
              value={values.businessChallenge ?? ''}
              onChange={(e) => handleFieldChange('businessChallenge', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* 4. DIFFERENTLY-ABLED NETWORK (Official Network Form Section 02, 04, 05)   */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {category === 'DifferentlyAbled' && (
        <div className="space-y-4">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Type of Disability (Voluntary Planning)
              </label>
              <select
                value={values.disabilityType ?? 'Physical Disability'}
                onChange={(e) => handleFieldChange('disabilityType', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Physical Disability">Physical Disability</option>
                <option value="Visual Impairment">Visual Impairment</option>
                <option value="Hearing Impairment">Hearing Impairment</option>
                <option value="Speech Impairment">Speech Impairment</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Level of Support Required
              </label>
              <select
                value={values.levelOfSupportRequired ?? 'Mobility Support'}
                onChange={(e) => handleFieldChange('levelOfSupportRequired', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Mobility Support">Mobility Support</option>
                <option value="Communication Support">Communication Support</option>
                <option value="Technology Support">Technology Support</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Business Experience
              </label>
              <select
                value={values.businessExperience ?? '1–5 Years'}
                onChange={(e) => handleFieldChange('businessExperience', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Below 1 Year">Below 1 Year</option>
                <option value="1–5 Years">1–5 Years</option>
                <option value="Above 5 Years">Above 5 Years</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Number of Employees
              </label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 3"
                value={values.differentlyAbledEmployees ?? ''}
                onChange={(e) => handleFieldChange('differentlyAbledEmployees', e.target.value ? Number(e.target.value) : '')}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Required Support from SCCI (Section 05) */}
          <CheckboxGroup
            label="Required Support from SCCI"
            options={[
              'Entrepreneurship Training',
              'Business Registration Support',
              'Market Access',
              'Product Development',
              'Financial Support Linkages',
              'Digital Skills',
              'Equipment Support',
              'Mentoring',
              'Networking',
            ]}
            selected={values.requiredSupportDiffAbled || []}
            onChange={(items) => handleFieldChange('requiredSupportDiffAbled', items)}
          />
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* 5. CORPORATE (Official Corporate Form Section 01, 04, 06, 07, 08, 09)    */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {category === 'Corporate' && (
        <div className="space-y-4">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Type of Organisation
              </label>
              <select
                value={values.typeOfOrganisation ?? 'Private Limited Company'}
                onChange={(e) => handleFieldChange('typeOfOrganisation', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Private Limited Company">Private Limited Company</option>
                <option value="Public Limited Company">Public Limited Company</option>
                <option value="Government Institution">Government Institution</option>
                <option value="State-Owned Enterprise">State-Owned Enterprise</option>
                <option value="Cooperative Society">Cooperative Society</option>
                <option value="Trade Association">Trade Association</option>
                <option value="Non-Governmental Organisation">Non-Governmental Organisation</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Corporate Scale Annual Turnover
              </label>
              <select
                value={values.corporateTurnover ?? 'Rs. 50 – 250 Million'}
                onChange={(e) => handleFieldChange('corporateTurnover', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Below Rs. 50 Million">Below Rs. 50 Million</option>
                <option value="Rs. 50 – 250 Million">Rs. 50 – 250 Million</option>
                <option value="Rs. 250 – 1,000 Million">Rs. 250 – 1,000 Million</option>
                <option value="Above Rs. 1 Billion">Above Rs. 1 Billion</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Major Markets
              </label>
              <select
                value={values.majorMarkets ?? 'Regional Market'}
                onChange={(e) => handleFieldChange('majorMarkets', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Local Market">Local Market</option>
                <option value="Regional Market">Regional Market</option>
                <option value="Export Market">Export Market</option>
                <option value="Local & Export">Local & Export</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Export Countries (if applicable)
              </label>
              <input
                type="text"
                placeholder="e.g. Germany, UAE, Japan, USA"
                value={values.exportCountries ?? ''}
                onChange={(e) => handleFieldChange('exportCountries', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Corporate Branch Network & Executive Representatives */}
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Branch Details & Operating Locations
              </label>
              <textarea
                rows={2}
                placeholder="List branch offices, factories, retail outlets (e.g. Head Office - Ratnapura, Branch - Pelmadulla, Factory - Kuruwita)"
                value={values.branchDetails ?? ''}
                onChange={(e) => handleFieldChange('branchDetails', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Executive Representatives / Key Management
              </label>
              <textarea
                rows={2}
                placeholder="Managing Director, CEO, CFO, Resident Directors and official executive designations"
                value={values.executiveRepresentatives ?? ''}
                onChange={(e) => handleFieldChange('executiveRepresentatives', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Nominated Representatives for SCCI Activities */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 p-3.5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              <UserCheck className="h-4 w-4 text-blue-600 dark:text-sky-400" />
              Nominated Representatives for SCCI Activities (Section 09)
            </div>
            <div className="grid gap-3 sm:grid-cols-2 border-t border-slate-200 dark:border-slate-800 pt-2.5">
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-blue-700 dark:text-sky-400">
                  Primary Representative
                </span>
                <input
                  type="text"
                  placeholder="Primary Rep Full Name *"
                  value={values.primaryRepName ?? ''}
                  onChange={(e) => handleFieldChange('primaryRepName', e.target.value)}
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  placeholder="Primary Rep Designation *"
                  value={values.primaryRepDesignation ?? ''}
                  onChange={(e) => handleFieldChange('primaryRepDesignation', e.target.value)}
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="email"
                    placeholder="Official Email"
                    value={values.primaryRepEmail ?? ''}
                    onChange={(e) => handleFieldChange('primaryRepEmail', e.target.value)}
                    className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    placeholder="Mobile Number"
                    value={values.primaryRepMobile ?? ''}
                    onChange={(e) => handleFieldChange('primaryRepMobile', e.target.value)}
                    className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Alternate Representative
                </span>
                <input
                  type="text"
                  placeholder="Alternate Rep Full Name"
                  value={values.alternateRepName ?? ''}
                  onChange={(e) => handleFieldChange('alternateRepName', e.target.value)}
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  placeholder="Alternate Rep Designation"
                  value={values.alternateRepDesignation ?? ''}
                  onChange={(e) => handleFieldChange('alternateRepDesignation', e.target.value)}
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="email"
                    placeholder="Alternate Email"
                    value={values.alternateRepEmail ?? ''}
                    onChange={(e) => handleFieldChange('alternateRepEmail', e.target.value)}
                    className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    placeholder="Alternate Mobile"
                    value={values.alternateRepMobile ?? ''}
                    onChange={(e) => handleFieldChange('alternateRepMobile', e.target.value)}
                    className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Board of Directors / Management Details Table (Section 04) */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Board of Directors / Management Details
              </span>
              <button
                type="button"
                onClick={addDirector}
                className="inline-flex items-center gap-1 rounded bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-sky-300 px-2 py-1 text-[11px] font-semibold hover:bg-blue-100 transition-colors cursor-pointer"
              >
                <Plus className="h-3 w-3" /> Add Director
              </button>
            </div>
            <div className="space-y-2">
              {directors.map((dir, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Director Name"
                    value={dir.name}
                    onChange={(e) => updateDirector(idx, 'name', e.target.value)}
                    className="flex-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    placeholder="Designation"
                    value={dir.designation}
                    onChange={(e) => updateDirector(idx, 'designation', e.target.value)}
                    className="w-32 sm:w-40 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    placeholder="Contact No"
                    value={dir.contact}
                    onChange={(e) => updateDirector(idx, 'contact', e.target.value)}
                    className="w-28 sm:w-36 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                  />
                  {directors.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeDirector(idx)}
                      className="p-1.5 text-rose-500 hover:text-rose-700 transition-colors"
                      title="Remove row"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Expected Benefits from SCCI Membership (Section 08) */}
          <CheckboxGroup
            label="Expected Benefits from SCCI Membership"
            options={[
              'Business Networking',
              'Policy Advocacy',
              'Trade Promotion',
              'Buyer–Seller Meetings',
              'Export Development Support',
              'Investment Opportunities',
              'Business Consultancy',
              'Training & Capacity Development',
              'Research & Market Information',
              'Government / Institutional Coordination',
              'Corporate Social Responsibility (CSR) Activities',
            ]}
            selected={values.corporateBenefits || []}
            onChange={(items) => handleFieldChange('corporateBenefits', items)}
          />
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* 6. ASSOCIATION & APPROVED ASSOCIATION                                    */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {(category === 'Association' || category === 'ApprovedAssociation') && (
        <div className="space-y-4">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Affiliated Member Enterprises Count <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                placeholder="e.g. 85"
                value={values.memberCount ?? ''}
                onChange={(e) => handleFieldChange('memberCount', e.target.value ? Number(e.target.value) : '')}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Association Constitution / Gazette Ref No <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. ASSOC-REG-2024-SP or Gazette No."
                value={values.gazetteRegistrationNo ?? ''}
                onChange={(e) => handleFieldChange('gazetteRegistrationNo', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Designated Chamber Liaison Officer
              </label>
              <input
                type="text"
                placeholder="e.g. H.M. Bandara - General Secretary"
                value={values.liaisonOfficer ?? ''}
                onChange={(e) => handleFieldChange('liaisonOfficer', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Last Annual General Meeting (AGM) Date
              </label>
              <input
                type="date"
                value={values.lastAgmDate ?? ''}
                onChange={(e) => handleFieldChange('lastAgmDate', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <CheckboxGroup
            label="Chamber Advocacy Priorities for Association"
            options={[
              'Raw Material Customs & Tax Rationalization',
              'Inter-Provincial Transport Logistics',
              'Provincial Council Licensing Streamlining',
              'Export Trade Facilitation & SCCI Endorsements',
              'Access to Low-Interest Sector Credit Facilities',
              'Joint Industry Trade Fairs & Conventions',
            ]}
            selected={values.associationAdvocacy || []}
            onChange={(items) => handleFieldChange('associationAdvocacy', items)}
          />
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* 7. LIFE MEMBER                                                           */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {category === 'LifeMember' && (
        <div className="space-y-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Distinguished Commercial & Civic Citation <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={2}
              placeholder="Summary of sustained contribution to regional commerce, industry leadership, or chamber patronship."
              value={values.citation ?? ''}
              onChange={(e) => handleFieldChange('citation', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
            />
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Years of Active Commercial Standing
              </label>
              <input
                type="number"
                min="1"
                placeholder="e.g. 25"
                value={values.standingYears ?? ''}
                onChange={(e) => handleFieldChange('standingYears', e.target.value ? Number(e.target.value) : '')}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Lifetime Contribution Endowment Tier
              </label>
              <select
                value={values.endowmentTier ?? 'Standard Life Member'}
                onChange={(e) => handleFieldChange('endowmentTier', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Standard Life Member">Standard Life Member (LKR 100,000)</option>
                <option value="Patron Life Fellow">Patron Life Fellow (LKR 250,000)</option>
                <option value="Honorary Fellow">Honorary Fellow (Council Citation)</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Display component for rendered Category Data on Application View ────────
export function CategoryDataDisplay({ category, data }) {
  if (!category || !data || Object.keys(data).length === 0) return null;

  const meta = CATEGORY_METADATA[category];
  const Icon = meta?.icon || Briefcase;

  return (
    <div className="rounded-xl border border-blue-500/20 bg-blue-50/30 dark:bg-blue-950/20 p-4 sm:p-5 transition-all space-y-3.5">
      <div className="flex items-center gap-2.5 pb-2.5 border-b border-blue-200/50 dark:border-blue-900/40">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white dark:bg-sky-500">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-sky-300">
            {meta?.badge ?? humanize(category)} Details
          </h4>
        </div>
      </div>

      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
        {Object.entries(data).map(([key, value]) => {
          if (value == null || value === '' || (Array.isArray(value) && value.length === 0)) return null;

          // Render boardOfDirectors as mini list
          if (key === 'boardOfDirectors' && Array.isArray(value)) {
            return (
              <div key={key} className="sm:col-span-2 lg:col-span-3 space-y-1 pt-1 border-t border-slate-200/60 dark:border-slate-800/60">
                <dt className="text-slate-500 dark:text-slate-400 font-semibold font-roboto">
                  Board of Directors / Management
                </dt>
                <dd className="grid gap-2 sm:grid-cols-2 pt-1">
                  {value.map((d, i) => (
                    <div
                      key={i}
                      className="rounded border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 p-2 text-[11px]"
                    >
                      <span className="font-bold text-slate-800 dark:text-slate-200">{d.name || `Director #${i + 1}`}</span>
                      <span className="block text-slate-500 dark:text-slate-400">{d.designation || 'Director'}</span>
                      {d.contact && <span className="block text-slate-600 dark:text-slate-300">Tel: {d.contact}</span>}
                    </div>
                  ))}
                </dd>
              </div>
            );
          }

          // Render arrays as badges / pills
          if (Array.isArray(value)) {
            return (
              <div key={key} className="sm:col-span-2 lg:col-span-3 space-y-1">
                <dt className="text-slate-500 dark:text-slate-400 font-semibold font-roboto">{humanize(key)}</dt>
                <dd className="flex flex-wrap gap-1.5 pt-0.5">
                  {value.map((item, i) => (
                    <Chip key={i} tone="blue">
                      {item}
                    </Chip>
                  ))}
                </dd>
              </div>
            );
          }

          return (
            <div key={key} className="space-y-0.5">
              <dt className="text-slate-500 dark:text-slate-400 font-medium font-roboto">{humanize(key)}</dt>
              <dd className="text-slate-900 dark:text-white font-semibold font-roboto">{String(value)}</dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
