import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, AlertTriangle, Building2, CheckCircle2, History, Info, Sparkles, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import { LoadingButton } from '@/components/common/LoadingButton';
import { SelectField, TextField } from '@/components/common/FormFields';
import { useZodForm } from '@/hooks/useZodForm';
import { useEnrollInWing } from '@/hooks/useParticipants';
import { useSettings } from '@/hooks/useSettings';
import { WING_TYPES } from '@/lib/enums';
import { formatDate, formatDuration, omitEmpty, todayDateOnly } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { wingEnrollmentSchema } from '@/schemas/wingEnrollment.schema';
import { Chip, chipTone } from '@/components/common/Chip';
import DatePicker from '@/components/common/DatePicker';

// P4c-3: "Prefer not to say" is always allowed.
const DISABILITY_TYPES = [
  'Physical / mobility',
  'Visual',
  'Hearing',
  'Speech',
  'Intellectual / learning',
  'Psychosocial',
  'Multiple',
  'Other',
  'Prefer not to say',
];

/** Youth age category from the age in years. */
// QA1: the last bracket ends at the Youth Club maximum age from the settings (not a fixed 40).
const youthAgeCategory = (age, maxAge = 40) => (age == null ? '' : age < 25 ? 'Under 25' : age <= 30 ? '25-30' : age <= maxAge ? `31-${maxAge}` : '');

const BUSINESS_SECTORS = [
  'ICT & Digital Services',
  'Gem & Jewellery Lapidary',
  'Agri-Tech & Food Processing',
  'Manufacturing & Industrial',
  'Tourism & Hospitality',
  'Retail & E-Commerce',
  'Renewable Energy & Cleantech',
  'Creative Media & Marketing',
  'Healthcare & Wellness',
  'Transport & Logistics',
  'Other / Custom',
];


const WOMENS_WING_FEMALE_ONLY =
  "The Women Entrepreneurs' Wing is for female members only. Set the gender of this person to Female in their details, or choose another wing.";
const LIFE_BY_REQUEST = 'Life Membership is requested by the member. Open the member\'s profile and use "Life Membership request".';
const EXIT_BEFORE_ENROLLED = 'The exit date cannot be before the enrolled date.';

export default function WingEnrollmentForm({
  participantId,
  participant = null,
  initialWingType = '',
  initialWingData = null,
  initialEnrollment = null,
  lockWing = false,
  onSuccess,
}) {
  // P5-1: limits from the YouthClub and Membership settings (no numbers in the code).
  const { value: youthSettings } = useSettings('YouthClub');
  const { value: membershipSettings } = useSettings('Membership');
  const policy = useMemo(
    () => ({
      youthMinAge: youthSettings?.minAge,
      youthMaxAge: youthSettings?.maxAge,
      lifeMemberMinYears: membershipSettings?.lifeMemberMinYears,
    }),
    [youthSettings, membershipSettings],
  );
  // P5-4: the age-out wording follows the YouthClub settings.
  const agedOut = youthSettings?.maxAge != null ? `Aged Out (Over ${youthSettings.maxAge})` : 'Aged Out';

  const [extraData, setExtraData] = useState(() => ({
    businessSector: initialWingData?.businessSector || '',
    customBusinessSector: '',
    startupStage: initialWingData?.startupStage || '',
    entrepreneurshipFocus: initialWingData?.entrepreneurshipFocus || '',
    historicalActiveYears: initialWingData?.historicalActiveYears || '',
    historicalChamberJoinDate: initialWingData?.historicalChamberJoinDate || '',
    isAlumniRecord: Boolean(initialEnrollment?.isAlumni || initialWingData?.isAlumniRecord),
    exitDate: initialEnrollment?.exitDate || initialWingData?.exitDate || '',
    exitReason: initialEnrollment?.exitReason || initialWingData?.exitReason || '',
    historicalCitation: initialWingData?.historicalCitation || '',
    ...(initialWingData || {}),
  }));

  const form = useZodForm(wingEnrollmentSchema, {
    wingType: initialWingType || '',
    enrolledDate: initialEnrollment?.enrolledDate || todayDateOnly(),
    disabilityType: initialEnrollment?.disabilityType || '',
    isAlumni: Boolean(initialEnrollment?.isAlumni),
    exitDate: initialEnrollment?.exitDate || '',
    exitReason: initialEnrollment?.exitReason || '',
  });

  const mutation = useEnrollInWing(participantId, { onSuccess });
  const wingType = form.watch('wingType');

  // BR-022: disabilityType belongs to the Differently Abled Network only
  const needsDisability = wingType === 'DifferentlyAbledNetwork';
  useEffect(() => {
    if (!needsDisability) {
      form.setValue('disabilityType', '');
    }
  }, [needsDisability, form]);

  const handleExtraChange = (key, val) => {
    setExtraData((prev) => ({ ...prev, [key]: val }));
  };

  // ─── Age calculations for Youth Business Club ─────────────────────────────
  const youthAgeInfo = useMemo(() => {
    if (wingType !== 'YouthBusinessClub') return null;
    const dobString = participant?.individualProfile?.dateOfBirth;
    if (!dobString) return null;

    const dob = new Date(dobString);
    if (isNaN(dob.getTime())) return null;

    const diffMs = Date.now() - dob.getTime();
    const age = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 365.25));
    const exceedsMax = age > policy.youthMaxAge;
    const belowMin = age < policy.youthMinAge;

    return { age, exceedsMax, belowMin };
  }, [wingType, participant, policy]);

  // ─── Duration calculation for Life Member Wing (Supports Legacy / Historical Verification) ─
  const lifeMemberDurationInfo = useMemo(() => {
    if (wingType !== 'LifeMember') return null;
    const minYears = policy.lifeMemberMinYears;

    // 1. Check system membership record
    const isActuallyMember = Boolean(
      participant?.isMember || (participant?.member && participant.member?.status === 'Active')
    );
    const joinDateStr = participant?.member?.joinDate || (isActuallyMember ? participant?.createdAt : null);
    let systemYears = 0;
    let systemMonths = 0;

    if (isActuallyMember && joinDateStr) {
      const joinDate = new Date(joinDateStr);
      if (!isNaN(joinDate.getTime())) {
        const diffMonths = Math.max(0, (Date.now() - joinDate.getTime()) / (1000 * 60 * 60 * 24 * 30.4375));
        systemYears = Math.floor(diffMonths / 12);
        systemMonths = Math.floor(diffMonths % 12);
      }
    }

    // 2. Check historical/legacy membership inputs
    let legacyYears = 0;
    if (extraData.historicalActiveYears) {
      legacyYears = Number(extraData.historicalActiveYears) || 0;
    } else if (extraData.historicalChamberJoinDate) {
      const hDate = new Date(extraData.historicalChamberJoinDate);
      if (!isNaN(hDate.getTime())) {
        const diffYears = Math.max(0, (Date.now() - hDate.getTime()) / (1000 * 60 * 60 * 24 * 365.25));
        legacyYears = Math.floor(diffYears);
      }
    }

    const effectiveYears = Math.max(systemYears, legacyYears);
    const meetsRequirement = effectiveYears >= minYears;
    const isLegacyVerified = legacyYears >= minYears && systemYears < minYears;

    return {
      isMember: isActuallyMember || isLegacyVerified,
      activeYears: effectiveYears,
      activeMonths: systemMonths,
      meetsRequirement,
      isLegacyVerified,
      systemYears,
      legacyYears,
    };
  }, [wingType, participant, policy, extraData.historicalActiveYears, extraData.historicalChamberJoinDate]);

  // ─── Chamber Membership Duration Calculation ───────────────────────────
  const chamberDurationInfo = useMemo(() => {
    const isActuallyMember = Boolean(
      participant?.isMember || (participant?.member && participant.member?.status === 'Active')
    );
    const joinDateStr = participant?.member?.joinDate || (isActuallyMember ? participant?.createdAt : null);

    if (isActuallyMember && joinDateStr) {
      const duration = formatDuration(joinDateStr);
      return {
        isMember: true,
        joinDateStr,
        duration: duration || 'Joined recently',
        membershipNo: participant?.member?.membershipNo || 'Active Member',
      };
    }

    return {
      isMember: false,
      registeredDateStr: participant?.createdAt,
      duration: 'Non-Member Participant',
    };
  }, [participant]);

  // ─── Gender check for Women Entrepreneurs' Wing ───────────────────────────
  // P4c-6: the Women Entrepreneurs' Wing is for female members only (the API refuses it too).
  const womensWingBlocked =
    wingType === 'WomensWing' &&
    participant?.type === 'Individual' &&
    participant?.individualProfile?.gender !== 'Female';
  const enrolledDate = form.watch('enrolledDate');
  const exitBeforeEnrolled =
    wingType === 'YouthBusinessClub' && extraData.isAlumniRecord && extraData.exitDate && enrolledDate &&
    extraData.exitDate < enrolledDate;

  // P6b-1: for an existing (paper-file) member, age / years checks are information only (the API agrees).
  const historical = participant?.entryMode === 'Historical';
  // Life Membership is requested and granted on the member's profile; only a paper-file record or an existing
  // enrolment is edited here (the API agrees).
  const lifeMemberBlocked =
    !historical && wingType === 'LifeMember' && !(participant?.wingEnrollments || []).some((w) => w.wingType === 'LifeMember');

  const submit = (values) => {
    if (womensWingBlocked) {
      toast.error(WOMENS_WING_FEMALE_ONLY);
      return;
    }
    if (exitBeforeEnrolled) {
      toast.error(EXIT_BEFORE_ENROLLED);
      return;
    }
    if (lifeMemberBlocked) {
      toast.error(LIFE_BY_REQUEST);
      return;
    }
    const payload = omitEmpty(values);
    if (!needsDisability) delete payload.disabilityType;

    // Attach wingData strictly scoped to the active wingType
    const cleanedWingData = {};

    if (wingType === 'WomensWing') {
      if (extraData.enterpriseFocus && String(extraData.enterpriseFocus).trim()) {
        cleanedWingData.enterpriseFocus = String(extraData.enterpriseFocus).trim();
      }
      if (extraData.overallEmployees) {
        cleanedWingData.overallEmployees = Number(extraData.overallEmployees);
        cleanedWingData.femaleEmployees = Number(extraData.overallEmployees);
      }
    } else if (wingType === 'YouthBusinessClub') {
      const finalSector =
        extraData.businessSector === 'Other / Custom' && extraData.customBusinessSector?.trim()
          ? extraData.customBusinessSector.trim()
          : extraData.businessSector;
      if (finalSector && finalSector.trim()) {
        cleanedWingData.businessSector = finalSector.trim();
        cleanedWingData.innovationSector = finalSector.trim();
      }
      if (extraData.startupStage && extraData.startupStage.trim()) {
        cleanedWingData.startupStage = extraData.startupStage.trim();
      }
      if (extraData.entrepreneurshipFocus && extraData.entrepreneurshipFocus.trim()) {
        cleanedWingData.entrepreneurshipFocus = extraData.entrepreneurshipFocus.trim();
      }
      const ageCategory = extraData.ageCategory || youthAgeCategory(youthAgeInfo?.age, policy.youthMaxAge ?? 40);
      if (ageCategory) cleanedWingData.ageCategory = ageCategory;
      for (const key of ['youthBusinessType', 'youthStatus', 'educationLevel']) {
        if (extraData[key]) cleanedWingData[key] = extraData[key];
      }
      if (initialWingData?.parentLinkage) {
        cleanedWingData.parentLinkage = initialWingData.parentLinkage;
      }
      if (extraData.isAlumniRecord) {
        payload.isAlumni = true;
        payload.exitDate = extraData.exitDate || null;
        payload.exitReason = extraData.exitReason || agedOut;
        cleanedWingData.isAlumniRecord = true;
        cleanedWingData.exitDate = extraData.exitDate || null;
        cleanedWingData.exitReason = extraData.exitReason || agedOut;
        if (extraData.historicalCitation && extraData.historicalCitation.trim()) {
          cleanedWingData.historicalCitation = extraData.historicalCitation.trim();
        }
      } else {
        payload.isAlumni = false;
        payload.exitDate = null;
        payload.exitReason = null;
      }
    } else if (wingType === 'DifferentlyAbledNetwork') {
      if (extraData.supportLevel) cleanedWingData.supportLevel = extraData.supportLevel;
      if (extraData.accessibilityNeeds && String(extraData.accessibilityNeeds).trim()) {
        cleanedWingData.accessibilityNeeds = String(extraData.accessibilityNeeds).trim();
      }
      if (extraData.assistiveEquipment && String(extraData.assistiveEquipment).trim()) {
        cleanedWingData.assistiveEquipment = String(extraData.assistiveEquipment).trim();
      }
    } else if (wingType === 'LifeMember') {
      if (extraData.yearsInBusiness) {
        cleanedWingData.yearsInBusiness = Number(extraData.yearsInBusiness);
      }
      if (extraData.chamberContributions && String(extraData.chamberContributions).trim()) {
        cleanedWingData.chamberContributions = String(extraData.chamberContributions).trim();
      }
      if (extraData.historicalActiveYears) {
        cleanedWingData.historicalActiveYears = Number(extraData.historicalActiveYears);
      }
      if (extraData.historicalChamberJoinDate) {
        cleanedWingData.historicalChamberJoinDate = extraData.historicalChamberJoinDate;
      }
    }

    // Preserve existing wing fee data if previously recorded
    if (initialWingData?.wingFeeAmount !== undefined && initialWingData?.wingFeeAmount !== null && initialWingData?.wingFeeAmount !== '') {
      cleanedWingData.wingFeeAmount = Number(initialWingData.wingFeeAmount);
      cleanedWingData.wingFeeStatus = initialWingData.wingFeeStatus || 'Paid';
      cleanedWingData.wingFeeReceiptNo = initialWingData.wingFeeReceiptNo || '';
      if (initialWingData.wingFeePaymentDate) cleanedWingData.wingFeePaymentDate = initialWingData.wingFeePaymentDate;
    }

    if (Object.keys(cleanedWingData).length > 0) {
      payload.wingData = cleanedWingData;
    }

    mutation.mutate(payload);
  };

  return (
    <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate>
      {!lockWing ? (
        <SelectField form={form} name="wingType" label="Wing Category" options={WING_TYPES} required />
      ) : (
        <div className="text-sm font-semibold text-blue-600 dark:text-cyan-400 pb-1">
          Enrolling in: <span className="text-slate-900 dark:text-white font-semibold">{wingType}</span>
        </div>
      )}

      {/* Chamber Membership Duration & Standing Badge */}
      <div
        className={cn(
          'flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl border text-xs',
          chamberDurationInfo.isMember
            ? 'border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20'
            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50'
        )}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={cn(
              'h-8 w-8 rounded-lg flex items-center justify-center font-bold shrink-0',
              chamberDurationInfo.isMember
                ? chipTone('green')
                : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
            )}
          >
            <Building2 className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-slate-900 dark:text-white">Chamber Membership Standing:</span>
              <span
                className={cn(
                  'font-bold',
                  chamberDurationInfo.isMember ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'
                )}
              >
                {chamberDurationInfo.duration}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {chamberDurationInfo.isMember
                ? `Active Chamber Member since ${formatDate(chamberDurationInfo.joinDateStr)} • Member #${chamberDurationInfo.membershipNo}`
                : `Registered on ${formatDate(chamberDurationInfo.registeredDateStr)} • No active Chamber membership subscription recorded`}
            </p>
          </div>
        </div>
        <span
          className={cn(
            'text-[10px] font-bold px-2 py-0.5 rounded-full border self-start sm:self-auto shrink-0',
            chamberDurationInfo.isMember
              ? chipTone('green')
              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700'
          )}
        >
          {chamberDurationInfo.isMember ? 'Active Chamber Member' : 'Non-Member Entrepreneur'}
        </span>
      </div>

      {/* Open Wing Notice / Status */}
      {['YouthBusinessClub', 'WomensWing', 'DifferentlyAbledNetwork'].includes(wingType) && (
        <div className="flex items-center justify-between p-2.5 rounded-lg border border-blue-200 dark:border-blue-900/40 bg-blue-50/40 dark:bg-blue-950/20 text-xs">
          <div className="flex items-center gap-2">
            <Chip tone="blue">
              Open Wing Policy
            </Chip>
            <span className="text-slate-600 dark:text-slate-400">
              Eligible for both <strong>Active Members</strong> and <strong>Non-Members</strong>.
            </span>
          </div>
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
            Enrolling as: {participant?.isMember ? 'Active Member' : 'Non-Member Entrepreneur'}
          </span>
        </div>
      )}

      <TextField form={form} name="enrolledDate" label="Enrolment Date" type="date" />

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* 1. WOMEN ENTREPRENEURS' WING                                             */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {wingType === 'WomensWing' && (
        <div className="space-y-4 rounded-xl border border-pink-500/30 bg-pink-500/5 p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-pink-500 dark:text-pink-400">
            Women Entrepreneurs' Wing Focus
          </div>

          {/* Gender eligibility note */}
          {womensWingBlocked && (
            <div
              role="alert"
              data-testid="womens-wing-blocked"
              className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300"
            >
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-red-500" />
              <span>{WOMENS_WING_FEMALE_ONLY}</span>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Primary Enterprise Focus
              </label>
              <input
                type="text"
                placeholder="e.g. Agri-processing, Textiles, Tech"
                value={extraData.enterpriseFocus || ''}
                onChange={(e) => handleExtraChange('enterpriseFocus', e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Renamed to Overall Employee Count as specified */}
            <div>
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Overall Employee Count <span className="text-slate-400 font-normal">(Total Enterprise Workforce)</span>
              </label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 15"
                value={extraData.overallEmployees || ''}
                onChange={(e) => handleExtraChange('overallEmployees', e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* 2. YOUTH BUSINESS CLUB                                                   */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {wingType === 'YouthBusinessClub' && (
        <div className="space-y-4 rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
              Youth Business Club Track
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Eligible Range: {policy.youthMinAge}–{policy.youthMaxAge} Yrs (Configurable)
            </span>
          </div>

          {/* Track Switcher: Active Youth Track vs Historical / Alumni Track */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Enrolment Track / Record Type:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  handleExtraChange('isAlumniRecord', false);
                  handleExtraChange('exitDate', '');
                  handleExtraChange('exitReason', '');
                }}
                className={cn(
                  'flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer',
                  !extraData.isAlumniRecord
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <Zap className="h-4 w-4 shrink-0" />
                <span>Active Youth Member ({youthSettings ? `${youthSettings.minAge} to ${youthSettings.maxAge}` : '…'})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleExtraChange('isAlumniRecord', true);
                  if (!extraData.exitReason) handleExtraChange('exitReason', agedOut);
                }}
                className={cn(
                  'flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer',
                  extraData.isAlumniRecord
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>Historical / Alumni Member (Past Youth Club)</span>
              </button>
            </div>
          </div>

          {/* Historical Alumni Banner vs Age Alert */}
          {extraData.isAlumniRecord ? (
            <div className="flex items-start gap-2 rounded-xl border border-purple-500/40 bg-purple-500/10 p-3 text-xs text-purple-900 dark:text-purple-200">
              <Sparkles className="h-4 w-4 shrink-0 mt-0.5 text-purple-600 dark:text-purple-400" />
              <div>
                <strong className="font-semibold">Historical Youth Club Record (Alumni):</strong>{' '}
                <span>
                  Recording historical membership for member who was active in the Youth Business Club in the past. Will be recorded with full historical standing and recognized as an Alumnus.
                </span>
              </div>
            </div>
          ) : (
            youthAgeInfo?.exceedsMax && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <div>
                  <strong className="font-semibold">Age Limit Notice:</strong> Applicant is currently{' '}
                  <span className="underline font-bold">{youthAgeInfo.age} years old</span>, exceeding the active threshold of{' '}
                  {policy.youthMaxAge} years. If recording past membership, switch to the <strong>Historical / Alumni Member</strong> option above.
                </div>
              </div>
            )
          )}

          {/* Historical Details (Graduation / Exit Date & Reason) if Alumni */}
          {extraData.isAlumniRecord && (
            <div className="p-3.5 rounded-xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/50 dark:bg-purple-950/20 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-900 dark:text-purple-300 uppercase tracking-wider">
                  Historical Youth Club Tenure &amp; Exit Record
                </span>
                <Chip tone="blue">
                  Alumni Entry
                </Chip>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Graduation / Exit Date
                  </label>
                  <DatePicker
                    aria-label="Graduation / Exit Date"
                    min={enrolledDate || undefined}
                    value={extraData.exitDate || ''}
                    onChange={(e) => handleExtraChange('exitDate', e.target.value)}
                    className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                  />
                  {exitBeforeEnrolled && (
                    <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">{EXIT_BEFORE_ENROLLED}</p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Exit / Transition Reason
                  </label>
                  <select
                    value={extraData.exitReason || agedOut}
                    onChange={(e) => handleExtraChange('exitReason', e.target.value)}
                    className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                  >
                    <option value={agedOut}>{agedOut}</option>
                    <option value="Graduated to Senior Chamber">Graduated to Senior Chamber</option>
                    <option value="Business Expansion / Transition">Business Expansion / Transition</option>
                    <option value="Completed Youth Term">Completed Youth Term</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Historical Leadership / Citation / Roles (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Past Youth Forum President, Committee Member, Tech Lead"
                  value={extraData.historicalCitation || ''}
                  onChange={(e) => handleExtraChange('historicalCitation', e.target.value)}
                  className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>
          )}

          {youthAgeInfo?.belowMin && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
              <div>
                <strong>Age Limit Notice:</strong> Applicant is {youthAgeInfo.age} years old, below the minimum age of {policy.youthMinAge} years.
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Business Sector (Optional)
              </label>
              <select
                value={extraData.businessSector || ''}
                onChange={(e) => handleExtraChange('businessSector', e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="">-- Select Sector (Optional) --</option>
                {BUSINESS_SECTORS.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Startup Stage (Optional)</label>
              <select
                value={extraData.startupStage || ''}
                onChange={(e) => handleExtraChange('startupStage', e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="">-- Select Stage (Optional) --</option>
                <option value="Idea">Ideation / Pre-Revenue</option>
                <option value="Early">Early Stage / Seed Funded</option>
                <option value="Growth">Growth / Scaling Enterprise</option>
              </select>
            </div>
          </div>

          {/* Custom Sector Input if 'Other / Custom' chosen */}
          {extraData.businessSector === 'Other / Custom' && (
            <div>
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Specify Custom Business Sector
              </label>
              <input
                type="text"
                placeholder="e.g. Bio-Tech, Micro-Robotics"
                value={extraData.customBusinessSector || ''}
                onChange={(e) => handleExtraChange('customBusinessSector', e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none"
                required
              />
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Youth Entrepreneurship Focus / Innovation Objective (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Family Business Modernization, Tech Adoption, Export Scaling"
              value={extraData.entrepreneurshipFocus || ''}
              onChange={(e) => handleExtraChange('entrepreneurshipFocus', e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* P4c-3: youth age category, business type, status and education */}
          <div className="grid gap-3 sm:grid-cols-2" data-testid="youth-profile">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Age category
              <select data-testid="youth-age-category"
                value={extraData.ageCategory || youthAgeCategory(youthAgeInfo?.age, policy.youthMaxAge ?? 40)}
                onChange={(e) => handleExtraChange('ageCategory', e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
              >
                  <option value="">Select...</option>
                  <option value="Under 25">Under 25</option>
                  <option value="25-30">25-30</option>
                  {(policy.youthMaxAge ?? 40) >= 31 && <option value={`31-${policy.youthMaxAge ?? 40}`}>{`31-${policy.youthMaxAge ?? 40}`}</option>}
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Business type
              <select
                value={extraData.youthBusinessType || ''}
                onChange={(e) => handleExtraChange('youthBusinessType', e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
              >
                  <option value="">Select...</option>
                  <option value="Startup">Startup</option>
                  <option value="Existing">Existing</option>
                  <option value="Family">Family</option>
                  <option value="Innovation">Innovation</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Current status
              <select
                value={extraData.youthStatus || ''}
                onChange={(e) => handleExtraChange('youthStatus', e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
              >
                  <option value="">Select...</option>
                  <option value="Running a business">Running a business</option>
                  <option value="Student">Student</option>
                  <option value="Employed">Employed</option>
                  <option value="Seeking Business Opportunity">Seeking Business Opportunity</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Education level
              <select
                value={extraData.educationLevel || ''}
                onChange={(e) => handleExtraChange('educationLevel', e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
              >
                  <option value="">Select...</option>
                  <option value="G.C.E. O/L">G.C.E. O/L</option>
                  <option value="G.C.E. A/L">G.C.E. A/L</option>
                  <option value="Diploma / Vocational">Diploma / Vocational</option>
                  <option value="Degree">Degree</option>
                  <option value="Postgraduate">Postgraduate</option>
                  <option value="Other">Other</option>
              </select>
            </label>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* 3. LIFE MEMBER WING                                                      */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {lifeMemberBlocked && (
        <p data-testid="life-by-request" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
          {LIFE_BY_REQUEST}
        </p>
      )}

      {wingType === 'LifeMember' && !lifeMemberBlocked && (
        <div className="space-y-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Life Member Special Distinction
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Rule: Minimum {policy.lifeMemberMinYears} Years Active Standing (Configurable)
            </span>
          </div>

          {/* Historical / Legacy Chamber Standing Verification (for existing/old members) */}
          <div className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/20 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                <span className="font-bold text-xs text-slate-900 dark:text-white uppercase tracking-wider">
                  Chamber Historical Membership Standing (Legacy Data Entry)
                </span>
              </div>
              <Chip tone="blue">
                Old Member Verification
              </Chip>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
              If enrolling an existing/older Chamber member whose historical records precede this ERP system, enter their historical Chamber Join Date or years of active Chamber membership to satisfy the Life Member tenure requirement.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Historical Chamber Join Date
                </label>
                <DatePicker
                  value={extraData.historicalChamberJoinDate || ''}
                  onChange={(e) => {
                    handleExtraChange('historicalChamberJoinDate', e.target.value);
                    if (e.target.value) {
                      const hDate = new Date(e.target.value);
                      if (!isNaN(hDate.getTime())) {
                        const years = Math.max(0, Math.floor((Date.now() - hDate.getTime()) / (1000 * 60 * 60 * 24 * 365.25)));
                        handleExtraChange('historicalActiveYears', years);
                      }
                    }
                  }}
                  className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Years of Active Standing in Chamber
                </label>
                <input
                  type="number"
                  min="1"
                  placeholder="e.g. 5, 10, 15"
                  value={extraData.historicalActiveYears || ''}
                  onChange={(e) => handleExtraChange('historicalActiveYears', e.target.value)}
                  className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Membership duration status banner */}
          {lifeMemberDurationInfo && lifeMemberDurationInfo.meetsRequirement ? (
            <div className="flex items-center gap-2 p-3 rounded-xl border border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-950/20 text-xs text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <div>
                <strong className="font-bold">Life Member Tenure Verified:</strong>{' '}
                <span>
                  Recorded Chamber Standing: <strong>{lifeMemberDurationInfo.activeYears} Year(s)</strong> (Exceeds min {policy.lifeMemberMinYears} years requirement).
                </span>
                {lifeMemberDurationInfo.isLegacyVerified && (
                  <span className="block text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold mt-0.5">
                    ✓ Verified via Historical Chamber Records (Legacy Member Entry).
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div>
                <strong className="font-bold">Chamber Requirement:</strong> Life Membership strictly requires at least{' '}
                <span className="font-bold underline">{policy.lifeMemberMinYears} years</span> of active Chamber membership.
                <span className="block mt-1">
                  Please enter the historical Chamber Join Date or years of active standing above to verify legacy membership.
                </span>
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Years in Business / Commercial Standing
              </label>
              <input
                type="number"
                min="1"
                placeholder="e.g. 25"
                value={extraData.yearsInBusiness || ''}
                onChange={(e) => handleExtraChange('yearsInBusiness', e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Chamber Contributions & Patron Citation
              </label>
              <input
                type="text"
                placeholder="e.g. Past Director, Advisory Council"
                value={extraData.chamberContributions || ''}
                onChange={(e) => handleExtraChange('chamberContributions', e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* 4. DIFFERENTLY ABLED NETWORK                                             */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {needsDisability && (
        <div className="space-y-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-amber-500 dark:text-amber-400">
            Special Accommodations & Disability Verification (BR-022)
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField form={form} name="disabilityType" label="Disability type" options={DISABILITY_TYPES} required />
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Support level needed
              <select data-testid="support-level"
                value={extraData.supportLevel || ''}
                onChange={(e) => handleExtraChange('supportLevel', e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
              >
                  <option value="">Select...</option>
                  <option value="None">None</option>
                  <option value="Low">Low</option>
                  <option value="Moderate">Moderate</option>
                  <option value="High">High</option>
                  <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Accessibility Accommodations
              </label>
              <input
                type="text"
                placeholder="e.g. Wheelchair ramp, sign language"
                value={extraData.accessibilityNeeds || ''}
                onChange={(e) => handleExtraChange('accessibilityNeeds', e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Assistive Equipment Used
              </label>
              <input
                type="text"
                placeholder="e.g. Screen reader, mobility aid"
                value={extraData.assistiveEquipment || ''}
                onChange={(e) => handleExtraChange('assistiveEquipment', e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-end pt-2">
        <LoadingButton
          type="submit"
          loading={mutation.isPending}
          disabled={
            womensWingBlocked ||
            Boolean(exitBeforeEnrolled) ||
            Boolean(lifeMemberBlocked)
          }
        >
          Enrol in Wing
        </LoadingButton>
      </div>
    </form>
  );
}
