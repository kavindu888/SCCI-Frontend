import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, ChevronDown, ChevronUp, CreditCard, Edit3, ExternalLink, Heart, Sparkles, Trash2, UserCheck, Users, X, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LoadingButton } from '@/components/common/LoadingButton';
import WingEnrollmentForm from './WingEnrollmentForm';
import { formatDate, formatDuration, humanize } from '@/lib/formatters';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useDeleteWingEnrollment, useEnrollInWing } from '@/hooks/useParticipants';
import { PERMISSIONS } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { useSettings } from '@/hooks/useSettings';

const WING_DEFINITIONS = [
  {
    id: 'WomensWing',
    name: "Women Entrepreneurs' Wing",
    shortName: 'Women Wing',
    isOpenWing: true,
    icon: Sparkles,
    themeColor: 'bg-pink-50 dark:bg-pink-950/40 border-pink-200 dark:border-pink-800 text-pink-600 dark:text-pink-400',
    badgeVariant: 'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/40 dark:text-pink-400 dark:border-pink-800',
    description: 'Empowering female business owners with specialized mentoring, peer networking, and market access.',
  },
  {
    id: 'YouthBusinessClub',
    name: 'Youth Business Club',
    shortName: 'Youth Club',
    isOpenWing: true,
    icon: Zap,
    themeColor: 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-sky-400',
    badgeVariant: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-sky-400 dark:border-blue-800',
    description: 'Accelerating next-generation founders, tech innovators, and young entrepreneurs.',
  },
  {
    id: 'DifferentlyAbledNetwork',
    name: "Differently-Abled Entrepreneurs' Network",
    shortName: 'Differently-Abled',
    isOpenWing: true,
    icon: Heart,
    themeColor: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400',
    badgeVariant: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800',
    description: 'Fostering inclusive enterprise growth with assistive support, accessibility resources, and equity advocacy.',
  },
  {
    id: 'LifeMember',
    name: 'Life Member Network',
    shortName: 'Life Member',
    isStrictLifeMember: true,
    icon: Award,
    themeColor: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400',
    badgeVariant: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800',
    description: 'Distinguished cohort of veteran chamber leaders, lifetime business contributors, and industry stalwarts.',
  },
];

const WING_ALLOWED_ATTRIBUTES = {
  WomensWing: ['enterpriseFocus', 'overallEmployees'],
  YouthBusinessClub: ['businessSector', 'startupStage', 'entrepreneurshipFocus', 'historicalCitation'],
  DifferentlyAbledNetwork: ['accessibilityNeeds', 'assistiveEquipment'],
  LifeMember: ['yearsInBusiness', 'chamberContributions', 'historicalActiveYears', 'historicalChamberJoinDate'],
};

export default function SpecialWingsManager({ participant, onEnrolled }) {
  const { can } = useCurrentUser();
  const { value: youth } = useSettings('YouthClub'); // P5-4: the age limits come from the settings
  const [activeTab, setActiveTab] = useState('WomensWing');
  const [enrollingWing, setEnrollingWing] = useState(null);
  const [recordingPaymentWing, setRecordingPaymentWing] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    feeAmount: '',
    feeStatus: 'Paid',
    receiptNo: '',
    paymentDate: '',
  });

  const enrollments = participant.wingEnrollments || [];

  const deleteWingMutation = useDeleteWingEnrollment(participant.id, {
    onSuccess: () => {
      setEnrollingWing(null);
      setRecordingPaymentWing(null);
      if (onEnrolled) onEnrolled();
    },
  });

  const updateFeeMutation = useEnrollInWing(participant.id, {
    success: 'Club membership fee payment recorded.',
    onSuccess: () => {
      setRecordingPaymentWing(null);
      if (onEnrolled) onEnrolled();
    },
  });

  const handleOpenPaymentEditor = (wingId, enrollment) => {
    const existing = enrollment?.wingData || {};
    setPaymentForm({
      feeAmount: existing.wingFeeAmount !== undefined ? String(existing.wingFeeAmount) : '',
      feeStatus: existing.wingFeeStatus || 'Paid',
      receiptNo: existing.wingFeeReceiptNo || '',
      paymentDate: existing.wingFeePaymentDate || new Date().toISOString().split('T')[0],
    });
    setRecordingPaymentWing(wingId);
  };

  const handleSavePayment = (wingId, enrollment) => {
    updateFeeMutation.mutate({
      wingType: wingId,
      enrolledDate: enrollment.enrolledDate,
      disabilityType: enrollment.disabilityType,
      wingData: {
        ...(enrollment.wingData || {}),
        wingFeeAmount: paymentForm.feeAmount !== '' ? Number(paymentForm.feeAmount) : 0,
        wingFeeStatus: paymentForm.feeStatus,
        wingFeeReceiptNo: paymentForm.receiptNo.trim(),
        wingFeePaymentDate: paymentForm.paymentDate || new Date().toISOString().split('T')[0],
      },
    });
  };

  const handleEnrolSuccess = () => {
    setEnrollingWing(null);
    if (onEnrolled) onEnrolled();
  };

  return (
    <div className="space-y-6">
      {/* Wing Category Selector Pills */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {WING_DEFINITIONS.map((w) => {
          const enrollment = enrollments.find((e) => e.wingType === w.id);
          const isEnrolled = Boolean(enrollment);
          const isAlumni = Boolean(enrollment?.isAlumni);
          const isSelected = activeTab === w.id;
          const Icon = w.icon;

          return (
            <button
              key={w.id}
              type="button"
              aria-pressed={isSelected}
              data-testid={`wing-chip-${w.id}`}
              onClick={() => {
                setActiveTab(w.id);
                setEnrollingWing(null);
              }}
              className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                isSelected
                  ? 'border-blue-600 dark:border-sky-500 bg-blue-50/80 dark:bg-sky-500/10 shadow-xs'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                  isSelected
                    ? 'border-blue-600/30 dark:border-sky-400/40 bg-blue-600/10 dark:bg-sky-400/20 text-blue-600 dark:text-sky-300'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className={`truncate text-xs font-bold ${
                  isSelected
                    ? 'text-blue-950 dark:text-white'
                    : 'text-slate-800 dark:text-slate-200'
                }`}>
                  {w.shortName}
                </div>
                <div className="text-[11px] font-medium">
                  {isEnrolled ? (
                    isAlumni ? (
                      <span className="flex items-center gap-1 text-purple-700 dark:text-purple-400 font-semibold">
                        <Sparkles className="h-3 w-3" /> Alumni
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                        <CheckCircle2 className="h-3 w-3" /> Enrolled
                      </span>
                    )
                  ) : (
                    <span className={isSelected ? 'text-blue-700 dark:text-slate-400' : 'text-slate-500 dark:text-slate-400'}>
                      Not enrolled
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Wing Card Panel */}
      {(() => {
        const wing = WING_DEFINITIONS.find((w) => w.id === activeTab);
        if (!wing) return null;

        const enrollment = enrollments.find((e) => e.wingType === wing.id);
        const Icon = wing.icon;
        const isEnrolling = enrollingWing === wing.id;

        return (
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02] p-5 shadow-xs space-y-5">
            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 dark:border-white/[0.06] pb-4">
              <div className="flex items-start gap-3">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${wing.themeColor}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-base font-semibold text-slate-900 dark:text-white">{wing.name}</h4>
                    {wing.isOpenWing && (
                      <span className="inline-flex items-center rounded-full border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 px-2 py-0.5 text-[10px] font-semibold text-teal-700 dark:text-teal-300">
                        Open to Members & Non-Members
                      </span>
                    )}
                    {wing.isStrictLifeMember && (
                      <span className="inline-flex items-center rounded-full border border-purple-200 dark:border-purple-800 bg-purple-50 dark:bg-purple-950/40 px-2 py-0.5 text-[10px] font-semibold text-purple-700 dark:text-purple-300">
                        Strict: Min 3-Year Continuous Active Standing
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl">
                    {wing.description}
                    {wing.id === 'YouthBusinessClub' && youth ? ` Ages ${youth.minAge} to ${youth.maxAge}.` : ''}
                  </p>
                </div>
              </div>

              <div>
                {enrollment ? (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${wing.badgeVariant}`}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Enrolled on {formatDate(enrollment.enrolledDate)}
                    </span>
                    {enrollment.isAlumni && (
                      <span className="inline-flex items-center rounded-full border border-purple-300 bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200 px-2.5 py-0.5 text-xs font-bold">
                        Alumni ({enrollment.exitReason || 'Aged Out'})
                      </span>
                    )}
                    {can(PERMISSIONS.Wing.Enroll) && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEnrollingWing(isEnrolling ? null : wing.id)}
                          className="gap-1.5 text-xs h-7 cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" /> {isEnrolling ? 'Close Editor' : 'Edit Wing Details'}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={deleteWingMutation.isPending}
                          onClick={() => {
                            if (window.confirm(`Are you sure you want to remove enrolment in "${wing.name}"?`)) {
                              deleteWingMutation.mutate(wing.id);
                            }
                          }}
                          className="gap-1.5 text-xs h-7 cursor-pointer text-rose-600 dark:text-rose-400 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900/60"
                          title="Remove wing enrolment"
                        >
                          <Trash2 className="h-3 w-3" /> Remove Enrolment
                        </Button>
                      </>
                    )}
                  </div>
                ) : (
                  can(PERMISSIONS.Wing.Enroll) && (
                    <Button
                      size="sm"
                      onClick={() => setEnrollingWing(isEnrolling ? null : wing.id)}
                      className="gap-1.5 text-xs"
                    >
                      {isEnrolling ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" /> Cancel Enrolment
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" /> Enrol Applicant
                        </>
                      )}
                    </Button>
                  )
                )}
              </div>
            </div>

            {/* If Enrolled: Details View */}
            {enrollment && !isEnrolling && (
              <div className="space-y-3 rounded-xl border border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-white/[0.015] p-4 text-xs">
                <div className="text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider text-[10px]">
                  Enrolment & Compliance Details
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Enrolment Date: </span>
                    <span className="text-slate-900 dark:text-white font-medium">
                      {formatDate(enrollment.enrolledDate)}
                      {enrollment.enrolledDate && (
                        <span className="text-purple-600 dark:text-purple-400 font-semibold ml-1.5">
                          ({formatDuration(enrollment.enrolledDate, enrollment.exitDate)})
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="sm:col-span-2 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 text-[10px] block uppercase font-bold tracking-wider mb-0.5">
                        Club Membership Fee &amp; Payment Standing:
                      </span>
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span className="font-bold text-slate-900 dark:text-white text-sm">
                          {enrollment.wingData?.wingFeeAmount
                            ? `LKR ${Number(enrollment.wingData.wingFeeAmount).toLocaleString()}`
                            : 'Fee Not Recorded'}
                        </span>
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded-full text-[10px] font-bold border',
                            (enrollment.wingData?.wingFeeStatus || 'Paid') === 'Paid' && enrollment.wingData?.wingFeeAmount
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                              : (enrollment.wingData?.wingFeeStatus === 'Pending'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                              : (enrollment.wingData?.wingFeeStatus === 'Exempt'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-300 dark:border-blue-800'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'))
                          )}
                        >
                          {!enrollment.wingData?.wingFeeAmount
                            ? 'Pending Recording'
                            : enrollment.wingData?.wingFeeStatus === 'Pending'
                            ? 'Payment Due / Pending'
                            : enrollment.wingData?.wingFeeStatus === 'Exempt'
                            ? 'Exempt / Free Enrolment'
                            : 'Paid / Settled'}
                        </span>
                        {enrollment.wingData?.wingFeeReceiptNo && (
                          <span className="text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                            Receipt: #{enrollment.wingData.wingFeeReceiptNo}
                          </span>
                        )}
                        {enrollment.wingData?.wingFeePaymentDate && (
                          <span className="text-slate-400 text-[11px]">
                            &bull; Paid on {formatDate(enrollment.wingData.wingFeePaymentDate)}
                          </span>
                        )}
                      </div>
                    </div>

                    {can(PERMISSIONS.Wing.Enroll) && recordingPaymentWing !== wing.id && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpenPaymentEditor(wing.id, enrollment)}
                        className="gap-1.5 text-xs h-8 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        {enrollment.wingData?.wingFeeAmount ? 'Update Fee Payment' : 'Record Fee Payment'}
                      </Button>
                    )}
                  </div>

                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Intake Track: </span>
                    <span className="text-slate-900 dark:text-white font-semibold">
                      {enrollment.membershipStatusAtEnrollment === 'ActiveMember' ? 'Active Member Standing' : 'Non-Member Participant Standing'}
                    </span>
                  </div>
                  {enrollment.disabilityType && (
                    <div className="sm:col-span-2">
                      <span className="text-amber-600 dark:text-amber-400 font-medium">Disability Specification (BR-022): </span>
                      <span className="text-slate-900 dark:text-white">{enrollment.disabilityType}</span>
                    </div>
                  )}
                  {enrollment.isAlumni && (
                    <div className="sm:col-span-2 rounded-xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/50 dark:bg-purple-950/30 p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-purple-800 dark:text-purple-300">
                          Wing Alumni / Historical Record
                        </span>
                        <span className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900/50">
                          {enrollment.exitReason || 'Aged Out'}
                        </span>
                      </div>
                      <p className="text-[11px] text-purple-700 dark:text-purple-300">
                        Participant transitioned to Alumni standing on {formatDate(enrollment.exitDate)}. Historical tenure, roles, and chamber activities are permanently archived in the profile.
                      </p>
                    </div>
                  )}
                </div>

                {/* Wing metadata: ONLY displayed if applicant/user provided explicit attributes strictly for this wing */}
                {(() => {
                  const data = enrollment.wingData || {};
                  const allowedKeys = WING_ALLOWED_ATTRIBUTES[wing.id] || [];
                  const entries = Object.entries(data).filter(([key, val]) => {
                    if (!allowedKeys.includes(key)) return false;
                    return val !== '' && val !== null && val !== undefined;
                  });

                  if (entries.length === 0) return null;

                  return (
                    <div className="mt-3 border-t border-slate-200 dark:border-white/5 pt-3">
                      <div className="text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider text-[10px] mb-2">
                        Wing Specialization Attributes
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {entries.map(([key, val]) => (
                          <div key={key} className="rounded-lg bg-white dark:bg-white/5 border border-slate-200/80 dark:border-white/10 p-2.5">
                            <span className="text-slate-500 dark:text-slate-400 capitalize block text-[11px]">
                              {key === 'overallEmployees' ? 'Overall Employee Count' : humanize(key)}:
                            </span>
                            <span className="text-slate-900 dark:text-white font-semibold text-xs">{String(val)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Inline Club Fee Payment Editor */}
            {recordingPaymentWing === wing.id && enrollment && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-emerald-500/20 pb-2">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <h5 className="font-bold text-xs text-slate-900 dark:text-white uppercase tracking-wider">
                      Record / Update Club Membership Fee ({wing.name})
                    </h5>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setRecordingPaymentWing(null)}
                    className="h-6 w-6 p-0 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Fee Amount (LKR)
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder="e.g. 5000"
                      value={paymentForm.feeAmount}
                      onChange={(e) => setPaymentForm((p) => ({ ...p, feeAmount: e.target.value }))}
                      className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Payment Status
                    </label>
                    <select
                      value={paymentForm.feeStatus}
                      onChange={(e) => setPaymentForm((p) => ({ ...p, feeStatus: e.target.value }))}
                      className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="Paid">Paid / Settled</option>
                      <option value="Pending">Payment Due / Pending</option>
                      <option value="Exempt">Exempt / Free Enrolment</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Receipt / Reference No.
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. REC-2026-09"
                      value={paymentForm.receiptNo}
                      onChange={(e) => setPaymentForm((p) => ({ ...p, receiptNo: e.target.value }))}
                      className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Payment Date
                    </label>
                    <input
                      type="date"
                      value={paymentForm.paymentDate}
                      onChange={(e) => setPaymentForm((p) => ({ ...p, paymentDate: e.target.value }))}
                      className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setRecordingPaymentWing(null)}
                    className="h-8 text-xs cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <LoadingButton
                    type="button"
                    size="sm"
                    loading={updateFeeMutation.isPending}
                    onClick={() => handleSavePayment(wing.id, enrollment)}
                    className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                    Save Payment Record
                  </LoadingButton>
                </div>
              </div>
            )}

            {/* Form Expanded (either for new enrolment or editing existing enrolment) */}
            {isEnrolling && (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <WingEnrollmentForm
                  participantId={participant.id}
                  participant={participant}
                  initialWingType={wing.id}
                  initialWingData={enrollment?.wingData}
                  initialEnrollment={enrollment}
                  lockWing={true}
                  onSuccess={handleEnrolSuccess}
                />
              </div>
            )}
          </div>
        );
      })()}

      {/* Comprehensive Wing Membership & Alumni Audit Timeline */}
      {enrollments.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-slate-900/40 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-600 dark:text-sky-400" />
              Wing Participation & Alumni Audit History ({enrollments.length})
            </h5>
            <span className="text-[10px] text-slate-500 font-medium">Permanent Chamber Record</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-2 px-3 rounded-l-lg">Wing / Network</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Enrolled Date</th>
                  <th className="py-2 px-3">Exit / Archive Date</th>
                  <th className="py-2 px-3 rounded-r-lg">Standing / Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
                {enrollments.map((e) => {
                  const def = WING_DEFINITIONS.find((w) => w.id === e.wingType);
                  const isAlumni = Boolean(e.isAlumni);
                  return (
                    <tr key={e.id} className="hover:bg-slate-100/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                        {def?.name || e.wingType}
                      </td>
                      <td className="py-2.5 px-3">
                        {isAlumni ? (
                          <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                            Alumni / Archived
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            Active Enrolled
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px]">{formatDate(e.enrolledDate)}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px]">{e.exitDate ? formatDate(e.exitDate) : '— (Current)'}</td>
                      <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400">
                        {isAlumni ? (e.exitReason || 'Aged Out / Transitioned to Alumni') : (e.membershipStatusAtEnrollment || 'Active Standing')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

