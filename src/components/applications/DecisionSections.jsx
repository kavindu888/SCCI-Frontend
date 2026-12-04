import { useState } from 'react';
// Sections of the application workflow that are shared between the application page (ApplicationWizard) and
// the intake wizard, so both render the same rules: card wrapper, proposer, eligibility, approvals.
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Award,
  CheckCircle2,
  FileText,
  Lock,
  ShieldAlert,
  Unlock,
  User,
  UserCheck,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/common/Common';
import { SelectField, TextField, TextareaField } from '@/components/common/FormFields';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useZodForm } from '@/hooks/useZodForm';
import { useParticipant, useParticipantList } from '@/hooks/useParticipants';
import {
  useApproveApplication,
  useNominateProposer,
  useRecordEligibility,
} from '@/hooks/useMembershipApplications';
import { formatDate, formatDateTime, humanize, todayDateOnly } from '@/lib/formatters';
import { PERMISSIONS } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { approveApplicationSchema } from '@/schemas/misc.schema';
import { recordEligibilitySchema } from '@/schemas/recordEligibility.schema';
import { smartFormatCase, smartSentenceCase } from '@/lib/smartCase';
import ApprovalStepForm from './ApprovalStepForm';

const P = PERMISSIONS.Application;

export function Section({ title, description, children, className }) {
  return (
    <Card className={cn('border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden', className)}>
      <CardHeader className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <CardTitle className="text-lg font-bold text-slate-900 dark:text-white tracking-wide">{title}</CardTitle>
        {description && <CardDescription className="text-slate-600 dark:text-slate-400 text-xs mt-1">{description}</CardDescription>}
      </CardHeader>
      <CardContent className="pt-6">{children}</CardContent>
    </Card>
  );
}

export function ProposerPicker({ application, editable }) {
  const { data: participant } = useParticipant(application.participantId);
  const { data: participantsData } = useParticipantList({ page: 1, pageSize: 100 }, { enabled: Boolean(editable) });
  const mutation = useNominateProposer(application.id);
  const [mode, setMode] = useState('search'); // 'search' | 'manual' | 'nonMember'
  const [searchTerm, setSearchTerm] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualMemNo, setManualMemNo] = useState('');
  const [isChanging, setIsChanging] = useState(false);

  // Non-member proposer state
  const [nonMemberName, setNonMemberName] = useState('');
  const [nonMemberNic, setNonMemberNic] = useState('');
  const [nonMemberPhone, setNonMemberPhone] = useState('');
  const [nonMemberDesignation, setNonMemberDesignation] = useState('');
  const [nonMemberEmail, setNonMemberEmail] = useState('');
  const [nonMemberJustification, setNonMemberJustification] = useState('');

  const proposers = (participant?.representatives ?? []).filter((r) => r.role === 'Proposer');
  const allParticipants = participantsData?.items ?? (Array.isArray(participantsData) ? participantsData : []);
  const currentProposerName = application.proposer?.name || application.proposerMembershipNo || (application.proposerRepresentativeId ? 'Nominated Representative' : null);

  const filteredMembers = searchTerm.trim()
    ? allParticipants.filter((p) => {
        const text = `${p.displayName || ''} ${p.identifier || ''} ${p.member?.membershipNo || ''}`.toLowerCase();
        return text.includes(searchTerm.toLowerCase());
      })
    : allParticipants.slice(0, 8);

  const handleSelectMember = (p) => {
    mutation.mutate({
      representativeId: null,
      proposerMembershipNo: p.member?.membershipNo || p.identifier,
      proposerName: `${p.displayName} (${p.member?.membershipNo || p.identifier})`,
      isNonMemberProposer: false,
    }, {
      onSuccess: () => {
        setIsChanging(false);
        setSearchTerm('');
      }
    });
  };

  const handleSaveManual = (e) => {
    e?.preventDefault();
    if (!manualName.trim()) return;
    mutation.mutate({
      representativeId: null,
      proposerMembershipNo: manualMemNo.trim(),
      proposerName: manualName.trim() + (manualMemNo.trim() ? ` (${manualMemNo.trim()})` : ''),
      isNonMemberProposer: false,
    }, {
      onSuccess: () => {
        setIsChanging(false);
        setManualName('');
        setManualMemNo('');
      }
    });
  };

  const handleSaveNonMember = (e) => {
    e?.preventDefault();
    if (!nonMemberName.trim() || !nonMemberNic.trim() || !nonMemberPhone.trim() || !nonMemberDesignation.trim()) {
      toast.error('Please complete all required fields for the Non-Member Proposer.');
      return;
    }
    if (!nonMemberJustification.trim()) {
      toast.error('Special Reason / Justification is mandatory for Non-Member Proposers.');
      return;
    }

    const detailsJson = JSON.stringify({
      fullName: nonMemberName.trim(),
      nicPassport: nonMemberNic.trim(),
      contactNumber: nonMemberPhone.trim(),
      designation: nonMemberDesignation.trim(),
      email: nonMemberEmail.trim(),
    });

    mutation.mutate({
      representativeId: null,
      proposerMembershipNo: nonMemberNic.trim(),
      proposerName: `${nonMemberName.trim()} (${nonMemberDesignation.trim()})`,
      isNonMemberProposer: true,
      nonMemberProposerDetails: detailsJson,
      nonMemberJustification: nonMemberJustification.trim(),
    }, {
      onSuccess: () => {
        setIsChanging(false);
        setNonMemberName('');
        setNonMemberNic('');
        setNonMemberPhone('');
        setNonMemberDesignation('');
        setNonMemberEmail('');
        setNonMemberJustification('');
      }
    });
  };

  let nonMemberObj = null;
  if (application.isNonMemberProposer && application.nonMemberProposerDetails) {
    try {
      nonMemberObj = JSON.parse(application.nonMemberProposerDetails);
    } catch {
      nonMemberObj = null;
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          Chamber Proposer / Sponsor Nomination
        </p>
        {editable && currentProposerName && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsChanging(!isChanging)}
            className="text-xs h-7 text-blue-600 dark:text-sky-400 cursor-pointer"
          >
            {isChanging ? 'Keep Current' : 'Change Proposer'}
          </Button>
        )}
      </div>

      {currentProposerName && !isChanging ? (
        <div className={cn(
          'p-3.5 rounded-xl border space-y-2',
          application.isNonMemberProposer
            ? 'border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30'
            : 'border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/40'
        )}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className={cn(
                'h-8 w-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 shadow-xs',
                application.isNonMemberProposer
                  ? 'bg-amber-500 text-white'
                  : 'bg-blue-600 text-white'
              )}>
                ✓
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {currentProposerName}
                </p>
                <p className={cn(
                  'text-[10px] font-medium',
                  application.isNonMemberProposer ? 'text-amber-700 dark:text-amber-300' : 'text-blue-700 dark:text-blue-300'
                )}>
                  {application.isNonMemberProposer ? 'Non-Member Proposer (Special Case)' : 'Official Chamber Proposer recorded'}
                </p>
              </div>
            </div>
            {application.isNonMemberProposer && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                Special Exemption
              </span>
            )}
          </div>

          {application.isNonMemberProposer && (
            <div className="mt-2 pt-2 border-t border-amber-200/60 dark:border-amber-800/60 text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
              {nonMemberObj && (
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">NIC / Passport: </span>
                    <span className="font-mono">{nonMemberObj.nicPassport || '-'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Contact: </span>
                    <span>{nonMemberObj.contactNumber || '-'}</span>
                  </div>
                </div>
              )}
              {application.nonMemberJustification && (
                <div className="p-2 rounded-lg bg-white/70 dark:bg-slate-900/70 border border-amber-300/40 dark:border-amber-700/40 text-[11px] mt-1">
                  <span className="font-semibold text-amber-800 dark:text-amber-300">Justification: </span>
                  <span className="text-slate-800 dark:text-slate-200">{application.nonMemberJustification}</span>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        (!currentProposerName || isChanging) && editable && (
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-3">
            {/* Mode selection tabs: Search members vs Non-member special case */}
            <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-white dark:bg-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setMode('search')}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer ${
                  mode === 'search'
                    ? 'bg-blue-600 text-white shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                Search Active Members
              </button>
              <button
                type="button"
                onClick={() => setMode('nonMember')}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer ${
                  mode === 'nonMember'
                    ? 'bg-amber-600 text-white shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                Non-Member Special Case
              </button>
            </div>

            {mode === 'search' && (
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Search active chamber member by Name, NIC, or Reg No..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />

                <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
                  {filteredMembers.length > 0 ? (
                    filteredMembers.map((m) => (
                      <div
                        key={m.id}
                        onClick={() => handleSelectMember(m)}
                        className="flex items-center justify-between p-2 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-800 hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-900/20 cursor-pointer transition-all"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {m.displayName}
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            {m.type} • {m.identifier} {m.member?.membershipNo ? `• ${m.member.membershipNo}` : ''}
                          </p>
                        </div>
                        <Button size="sm" variant="outline" className="text-xs h-7 ml-2">
                          Select
                        </Button>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 text-center py-2">
                      No active members match "{searchTerm}". Switch to Non-Member Special Case if applicable.
                    </p>
                  )}
                </div>
              </div>
            )}

            {mode === 'nonMember' && (
              <form onSubmit={handleSaveNonMember} className="space-y-2.5">
                <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300">
                  <strong>Non-Member Proposer Path:</strong> For invited inventors, state dignitaries, diplomatic sponsors, or special chamber invitees. Mandatory justification is audited.
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. H.M. Senanayake"
                      value={nonMemberName}
                      onChange={(e) => setNonMemberName(smartFormatCase(e.target.value, 'name'))}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      NIC / Passport Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 197412345678"
                      value={nonMemberNic}
                      onChange={(e) => setNonMemberNic(smartFormatCase(e.target.value, 'nic'))}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Designation / Organization <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Director, Export Development Board"
                      value={nonMemberDesignation}
                      onChange={(e) => setNonMemberDesignation(smartFormatCase(e.target.value, 'designation'))}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Contact Mobile / Phone <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. +94 77 123 4567"
                      value={nonMemberPhone}
                      onChange={(e) => setNonMemberPhone(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Email Address (Optional)
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. dignitary@gov.lk"
                    value={nonMemberEmail}
                    onChange={(e) => setNonMemberEmail(smartFormatCase(e.target.value, 'email'))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Special Reason / Justification <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    required
                    rows={2}
                    placeholder="Enter formal justification explaining why a non-member proposer is nominated for this application..."
                    value={nonMemberJustification}
                    onChange={(e) => setNonMemberJustification(smartSentenceCase(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
                <div className="flex justify-end pt-1">
                  <LoadingButton
                    type="submit"
                    size="sm"
                    loading={mutation.isPending}
                    className="text-xs h-7 bg-amber-600 hover:bg-amber-700 text-white"
                  >
                    Nominate Non-Member Proposer
                  </LoadingButton>
                </div>
              </form>
            )}

            {/* If applicant already has representatives with role Proposer */}
            {proposers.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <p className="text-[11px] text-slate-500 mb-1">Or choose an authorized representative:</p>
                <div className="flex flex-wrap gap-1.5">
                  {proposers.map((r) => (
                    <Button
                      key={r.id}
                      size="sm"
                      variant="outline"
                      className="text-xs h-7"
                      disabled={mutation.isPending}
                      onClick={() => mutation.mutate({ representativeId: r.id, proposerName: r.name, isNonMemberProposer: false })}
                    >
                      Nominate {r.name}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}

function EligibilityForm({ applicationId, application, initialEligibility, initialNotes, onFinished }) {
  const navigate = useNavigate();
  const [redirectAfterSave, setRedirectAfterSave] = useState(false);
  const form = useZodForm(recordEligibilitySchema, {
    eligibility: initialEligibility || 'Eligible',
    notes: initialNotes || '',
  });
  const mutation = useRecordEligibility(applicationId, {
    onSuccess: () => {
      toast.success('Eligibility decision saved successfully!');
      onFinished?.();
      if (redirectAfterSave && application?.participantId) {
        navigate(`/participants/${application.participantId}`);
      }
    },
  });

  const onSubmit = (v, shouldRedirect = false) => {
    setRedirectAfterSave(shouldRedirect);
    mutation.mutate({
      eligibility: v.eligibility,
      ...(v.notes?.trim() ? { notes: v.notes.trim() } : {}),
    });
  };

  return (
    <form
      onSubmit={form.handleSubmit((v) => onSubmit(v, false))}
      className="max-w-lg space-y-4"
      noValidate
    >
      <SelectField
        form={form}
        name="eligibility"
        label="Eligibility Decision"
        options={[
          { value: 'Eligible', label: 'Eligible' },
          { value: 'Pending', label: 'Pending Review / Under Deliberation' },
          { value: 'NeedsMoreInformation', label: 'Needs More Information' },
          { value: 'NotEligible', label: 'Not Eligible' },
        ]}
        required
      />
      <TextareaField
        form={form}
        name="notes"
        label="Eligibility Deliberations / Notes"
        placeholder="Enter administrative review notes, criteria verifications, or preconditions..."
        rows={3}
      />
      <div className="flex items-center gap-2 flex-wrap">
        <LoadingButton
          type="submit"
          loading={mutation.isPending && !redirectAfterSave}
          disabled={mutation.isPending}
        >
          Save Eligibility Status
        </LoadingButton>
        {onFinished && (
          <Button type="button" variant="outline" size="sm" onClick={onFinished}>
            Cancel
          </Button>
        )}
        {application?.participantId && (
          <LoadingButton
            type="button"
            variant="outline"
            size="sm"
            loading={mutation.isPending && redirectAfterSave}
            disabled={mutation.isPending}
            onClick={form.handleSubmit((v) => onSubmit(v, true))}
            className="gap-1.5 text-xs h-9 cursor-pointer"
          >
            <User className="h-3.5 w-3.5" />
            Save &amp; Return to Participant Profile
          </LoadingButton>
        )}
      </div>
    </form>
  );
}

function FinalApproval({ application }) {
  const form = useZodForm(approveApplicationSchema, { membershipNo: '' });
  const mutation = useApproveApplication(application.id, {
    onSuccess: (member) =>
      toast.success(
        <span>
          Member created.{' '}
          <Link className="font-semibold underline" to={`/members/${member.id}`}>
            View member
          </Link>
        </span>,
        { duration: 8000 }
      ),
  });
  return (
    <form
      onSubmit={form.handleSubmit((v) => mutation.mutate(v.membershipNo))}
      className="flex max-w-lg items-end gap-3"
      noValidate
    >
      <div className="flex-1">
        <TextField form={form} name="membershipNo" label="Membership no." required />
      </div>
      <LoadingButton type="submit" loading={mutation.isPending}>
        Approve &amp; create member
      </LoadingButton>
    </form>
  );
}

// Allows viewing and updating eligibility at any time during review
export function EligibilitySection({ application }) {
  const { can } = useCurrentUser();
  const [isEditing, setIsEditing] = useState(false);
  if (!can(P.RecordEligibility)) return null;

  const isClosed = ['Approved', 'Rejected'].includes(application.status);
  const hasRecorded = application.eligibility && application.eligibility !== 'Pending';

  const steps = application.approvalSteps ?? [];
  const rawEligSteps = steps.filter((s) => s.stepType === 'EligibilityScreening' || s.stepType === 'Eligibility');
  const eligibilityHistory = rawEligSteps.length > 0
    ? rawEligSteps
    : (application.eligibility ? [{
        id: 'initial-eligibility',
        stepType: 'EligibilityScreening',
        meetingNo: 'Desk Screening',
        meetingDate: application.submittedDate || todayDateOnly(),
        decision: application.eligibility,
        comments: application.eligibilityNotes,
        createdAt: application.updatedAt || application.createdAt,
      }] : []);

  return (
    <Section title="Eligibility" description="Decide whether the applicant is eligible to be considered.">
      {!isClosed && (isEditing || !hasRecorded) ? (
        <EligibilityForm
          applicationId={application.id}
          application={application}
          initialEligibility={application.eligibility || 'Eligible'}
          initialNotes={application.eligibilityNotes || ''}
          onFinished={hasRecorded ? () => setIsEditing(false) : undefined}
        />
      ) : (
        <div className="space-y-3 p-4 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08]">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <span className="text-slate-700 dark:text-slate-300 font-semibold text-sm">Recorded Status:</span>
              <StatusBadge status={application.eligibility} />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {!isClosed && can(P.RecordEligibility) && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs font-semibold gap-1.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
                  onClick={() => setIsEditing(true)}
                >
                  Change / Update Status
                </Button>
              )}
              {application.participantId && (
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="h-8 text-xs font-semibold gap-1.5"
                >
                  <Link to={`/participants/${application.participantId}`}>
                    <User className="h-3.5 w-3.5" />
                    View Participant Profile
                  </Link>
                </Button>
              )}
            </div>
          </div>
          {application.eligibilityNotes && (
            <p className="text-slate-600 dark:text-slate-300 text-xs mt-1">
              <span className="text-slate-500 font-medium">Notes:</span> {application.eligibilityNotes}
            </p>
          )}

          {/* Historical Eligibility Audit Trail Log inside edit section */}
          {eligibilityHistory.length > 0 && (
            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Eligibility Deliberations History
                </span>
                <span className="text-[10px] text-slate-400 font-medium">
                  {eligibilityHistory.length} determination{eligibilityHistory.length > 1 ? 's' : ''} logged
                </span>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900/60">
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-200 dark:border-slate-800 hover:bg-transparent">
                      <TableHead className="text-[11px] font-semibold">Reference</TableHead>
                      <TableHead className="text-[11px] font-semibold">Date &amp; Time</TableHead>
                      <TableHead className="text-[11px] font-semibold">Decision</TableHead>
                      <TableHead className="text-[11px] font-semibold">Deliberation Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {eligibilityHistory.map((s, idx) => (
                      <TableRow key={s.id || idx} className="border-slate-100 dark:border-slate-800/80">
                        <TableCell className="text-xs font-mono font-medium">{s.meetingNo || 'Desk Screening'}</TableCell>
                        <TableCell className="text-xs text-slate-600 dark:text-slate-300">
                          {formatDateTime(s.createdAt)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={s.decision} />
                        </TableCell>
                        <TableCell className="text-xs text-slate-600 dark:text-slate-300">
                          {s.comments || s.notes || 'No specific notes recorded'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </div>
      )}
    </Section>
  );
}

export function ApprovalsSection({ application }) {
  const { can } = useCurrentUser();
  const steps = application.approvalSteps ?? [];
  const hasApproved = (type) => steps.some((s) => s.stepType === type && s.decision === 'Approved');
  const committeeApproved = hasApproved('MembershipDevelopmentCommittee');
  const boardApproved = hasApproved('BoardOfDirectors');

  const closed = ['Rejected', 'Approved'].includes(application.status);
  const eligible = application.eligibility === 'Eligible';
  // Same precondition as recordApproval() on the backend: applicant must be Eligible and the application still open.
  const approvalsOpen = eligible && !closed;

  // Split steps into 3 discrete audit streams
  const rawEligSteps = steps.filter((s) => s.stepType === 'EligibilityScreening' || s.stepType === 'Eligibility');
  const eligibilityLogs = rawEligSteps.length > 0
    ? rawEligSteps
    : (application.eligibility ? [{
        id: 'initial-eligibility',
        stepType: 'EligibilityScreening',
        meetingNo: 'Desk Screening',
        meetingDate: application.submittedDate || todayDateOnly(),
        decision: application.eligibility,
        comments: application.eligibilityNotes,
        createdAt: application.updatedAt || application.createdAt,
      }] : []);

  const committeeLogs = steps.filter((s) => s.stepType === 'MembershipDevelopmentCommittee' || s.stepType === 'Committee');
  const boardLogs = steps.filter((s) => s.stepType === 'BoardOfDirectors' || s.stepType === 'Board');

  return (
    <Section
      title="Approvals Workflow"
      description="The Membership Development Committee approves first, then the Board of Directors."
    >
      {/* Multi-Stage Governance Audit History: 3 Distinct Tables */}
      <div className="mb-6 space-y-4">
        {/* Stage 1A: Eligibility Screening History Log */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 overflow-hidden shadow-xs">
          <div className="px-4 py-2.5 bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-blue-500"></span>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                1. Eligibility Screening &amp; Deliberations Log
              </h4>
            </div>
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              {eligibilityLogs.length} record{eligibilityLogs.length !== 1 ? 's' : ''}
            </span>
          </div>
          {eligibilityLogs.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow className="border-slate-200 dark:border-slate-800 hover:bg-transparent">
                  <TableHead className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">Screening Reference</TableHead>
                  <TableHead className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">Date &amp; Time</TableHead>
                  <TableHead className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">Eligibility Decision</TableHead>
                  <TableHead className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">Deliberation Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {eligibilityLogs.map((s, idx) => (
                  <TableRow key={s.id || idx} className="border-slate-100 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <TableCell className="font-semibold text-slate-900 dark:text-white text-xs">{s.meetingNo || 'Desk Screening'}</TableCell>
                    <TableCell className="text-slate-600 dark:text-slate-300 text-xs font-mono">
                      {formatDateTime(s.createdAt)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={s.decision} />
                    </TableCell>
                    <TableCell className="text-slate-600 dark:text-slate-300 text-xs">
                      {s.comments || s.notes || 'No administrative notes entered.'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="p-3 text-center text-xs text-slate-400">
              No eligibility screening record logged yet.
            </div>
          )}
        </div>

        {/* Stage 1B: Membership Development Committee Decisions Log */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 overflow-hidden shadow-xs">
          <div className="px-4 py-2.5 bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-indigo-500"></span>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                2. Membership Development Committee Decisions Log
              </h4>
            </div>
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              {committeeLogs.length} record{committeeLogs.length !== 1 ? 's' : ''}
            </span>
          </div>
          {committeeLogs.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow className="border-slate-200 dark:border-slate-800 hover:bg-transparent">
                  <TableHead className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">Meeting Reference</TableHead>
                  <TableHead className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">Meeting Date</TableHead>
                  <TableHead className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">Recorded Date &amp; Time</TableHead>
                  <TableHead className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">Decision</TableHead>
                  <TableHead className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">Comments</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {committeeLogs.map((s) => (
                  <TableRow key={s.id} className="border-slate-100 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <TableCell className="font-semibold text-slate-900 dark:text-white text-xs font-mono">{s.meetingNo || 'Deliberation / In-Progress'}</TableCell>
                    <TableCell className="text-slate-600 dark:text-slate-300 text-xs">{formatDate(s.meetingDate)}</TableCell>
                    <TableCell className="text-slate-600 dark:text-slate-300 text-xs font-mono">{formatDateTime(s.createdAt)}</TableCell>
                    <TableCell>
                      <StatusBadge status={s.decision} />
                    </TableCell>
                    <TableCell className="text-slate-600 dark:text-slate-300 text-xs">{s.comments || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="p-3 text-center text-xs text-slate-400">
              No Membership Development Committee deliberation logged yet.
            </div>
          )}
        </div>

        {/* Stage 2: Board of Directors Decisions Log */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 overflow-hidden shadow-xs">
          <div className="px-4 py-2.5 bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                3. Board of Directors Governance Decisions Log
              </h4>
            </div>
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              {boardLogs.length} record{boardLogs.length !== 1 ? 's' : ''}
            </span>
          </div>
          {boardLogs.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow className="border-slate-200 dark:border-slate-800 hover:bg-transparent">
                  <TableHead className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">Meeting Reference</TableHead>
                  <TableHead className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">Meeting Date</TableHead>
                  <TableHead className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">Recorded Date &amp; Time</TableHead>
                  <TableHead className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">Decision</TableHead>
                  <TableHead className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">Comments</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {boardLogs.map((s) => (
                  <TableRow key={s.id} className="border-slate-100 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <TableCell className="font-semibold text-slate-900 dark:text-white text-xs font-mono">{s.meetingNo || 'Deliberation / In-Progress'}</TableCell>
                    <TableCell className="text-slate-600 dark:text-slate-300 text-xs">{formatDate(s.meetingDate)}</TableCell>
                    <TableCell className="text-slate-600 dark:text-slate-300 text-xs font-mono">{formatDateTime(s.createdAt)}</TableCell>
                    <TableCell>
                      <StatusBadge status={s.decision} />
                    </TableCell>
                    <TableCell className="text-slate-600 dark:text-slate-300 text-xs">{s.comments || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="p-3 text-center text-xs text-slate-400">
              No Board of Directors deliberation logged yet ({committeeApproved ? 'Ready for Board voting' : 'Stage 2 locked until committee approval'}).
            </div>
          )}
        </div>
      </div>

      {/* Current Pending Governance Requirement & Progression Banner */}
      <div className="mb-6 p-4 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-transparent dark:from-blue-950/20 dark:via-indigo-950/10 flex flex-wrap items-center justify-between gap-3 text-xs shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                Current Active Requirement:
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
                {!eligible
                  ? 'Eligibility Screening Required'
                  : !committeeApproved
                  ? 'Stage 1 · Committee Approval Pending'
                  : !boardApproved
                  ? 'Stage 2 · Board of Directors Approval Pending'
                  : !closed
                  ? 'Final Membership Number Assignment Pending'
                  : 'Membership Granted & Active'}
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
              {!eligible
                ? 'The applicant must first be marked as "Eligible" in the Eligibility section above before committee voting can begin.'
                : !committeeApproved
                ? 'Membership Development Committee review is pending. Record deliberations or save pending status anytime.'
                : !boardApproved
                ? 'Committee approval has passed. Currently awaiting the Board of Directors meeting decision.'
                : !closed
                ? 'Board has approved! Enter an official membership number below to grant active membership.'
                : 'All governance stages have passed and member record is active.'}
            </p>
          </div>
        </div>

        {application.participantId && (
          <Button
            asChild
            size="sm"
            variant="outline"
            className="h-8 text-xs gap-1.5 font-semibold text-blue-700 dark:text-sky-300 border-blue-300 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/40"
          >
            <Link to={`/participants/${application.participantId}`}>
              <User className="h-3.5 w-3.5" /> Return to Participant Profile
            </Link>
          </Button>
        )}
      </div>

      {can(P.RecordApproval) && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Stage 1: Membership Development Committee */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-lg border',
                    committeeApproved
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-600 dark:bg-emerald-500/15 dark:border-emerald-400/35 dark:text-emerald-300 dark:shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                      : 'bg-blue-50 border-blue-200 text-blue-600 dark:bg-cyan-400/15 dark:border-cyan-400/30 dark:text-cyan-300 dark:shadow-[0_0_10px_rgba(0,245,212,0.2)]'
                  )}
                >
                  {committeeApproved ? <CheckCircle2 className="h-4 w-4" /> : <Users className="h-4 w-4" />}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white text-sm">Membership Development Committee</h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">Stage 1 · Review</p>
                </div>
              </div>

              {committeeApproved ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30">
                  <CheckCircle2 className="h-3 w-3" /> Approved
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-cyan-400/10 dark:text-cyan-300 dark:border-cyan-400/25">
                  Stage 1 Active
                </span>
              )}
            </div>

            {committeeApproved ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-300 text-xs font-medium flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>Committee approval recorded. Stage 2 (Board) is now unlocked.</span>
                </div>
                {application.participantId && (
                  <Button asChild size="sm" variant="outline" className="h-7 text-xs gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800">
                    <Link to={`/participants/${application.participantId}`}>
                      <User className="h-3 w-3" /> Return to Profile
                    </Link>
                  </Button>
                )}
              </div>
            ) : (
              <>
                <ApprovalStepForm
                  applicationId={application.id}
                  participantId={application.participantId}
                  stepType="MembershipDevelopmentCommittee"
                  disabled={!approvalsOpen}
                />
                {!approvalsOpen && !closed && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Available once the applicant is recorded as Eligible.
                  </p>
                )}
              </>
            )}
          </div>

          {/* Stage 2: Board of Directors (Two-Stage Lock with Visual Padlock) */}
          <div
            className={cn(
              'rounded-xl border transition-all duration-300 overflow-hidden',
              !committeeApproved
                ? 'border-amber-200 dark:border-amber-500/20 bg-amber-50/40 dark:bg-slate-900/50 p-5 shadow-xs'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 shadow-xs'
            )}
          >
            {/* Stage 2 Header */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-lg border',
                    !committeeApproved
                      ? 'bg-amber-100 border-amber-300 text-amber-700 dark:bg-amber-400/15 dark:border-amber-400/35 dark:text-amber-300 dark:shadow-[0_0_12px_rgba(251,191,36,0.25)]'
                      : boardApproved
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-600 dark:bg-emerald-500/15 dark:border-emerald-400/35 dark:text-emerald-300 dark:shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                      : 'bg-blue-50 border-blue-200 text-blue-600 dark:bg-cyan-400/15 dark:border-cyan-400/30 dark:text-cyan-300 dark:shadow-[0_0_12px_rgba(0,245,212,0.25)]'
                  )}
                >
                  {!committeeApproved ? (
                    <Lock className="h-4 w-4" />
                  ) : boardApproved ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <Unlock className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white text-sm">Board of Directors</h3>
                  <p
                    className={cn(
                      'text-[11px] font-medium',
                      !committeeApproved ? 'text-amber-800 dark:text-amber-400/90' : 'text-blue-700 dark:text-cyan-400/90'
                    )}
                  >
                    {!committeeApproved ? 'Stage 2 · Governance Locked' : 'Stage 2 · Unlocked & Ready'}
                  </p>
                </div>
              </div>

              {!committeeApproved ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/30">
                  <Lock className="h-3 w-3" />
                  Locked
                </span>
              ) : boardApproved ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30">
                  <CheckCircle2 className="h-3 w-3" /> Approved
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-cyan-400/10 dark:text-cyan-300 dark:border-cyan-400/25">
                  <Unlock className="h-3 w-3" /> Unlocked
                </span>
              )}
            </div>

            {/* Locked Visual Padlock State */}
            {!committeeApproved ? (
              <div className="relative py-7 px-4 rounded-xl border border-dashed border-amber-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/30 text-center space-y-3">
                <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 border border-amber-300 text-amber-700 dark:bg-gradient-to-br dark:from-amber-400/15 dark:via-cyan-400/10 dark:to-transparent dark:border-amber-400/35 dark:text-amber-300 shadow-xs dark:shadow-[0_0_24px_rgba(251,191,36,0.25)]">
                  <Lock className="h-7 w-7" />
                  <span className="absolute -top-1 -right-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                  </span>
                </div>
                <div className="max-w-xs mx-auto">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Board Approval Securely Locked</p>
                  <p className="text-xs text-slate-700 dark:text-slate-400 mt-1 leading-relaxed">
                    The Membership Development Committee must complete and record an approved decision before Board of Directors governance voting unlocks.
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-[11px] text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 px-3 py-1.5 rounded-lg font-mono">
                  <ShieldAlert className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
                  Two-Stage Enterprise Governance Active
                </div>
              </div>
            ) : boardApproved ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-300 text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>Board approval recorded. Ready for final membership grant.</span>
              </div>
            ) : (
              <ApprovalStepForm
                applicationId={application.id}
                participantId={application.participantId}
                stepType="BoardOfDirectors"
                disabled={!approvalsOpen}
              />
            )}
          </div>
        </div>
      )}

      {application.status === 'Approved' && application.resultingMemberId && (
        <div className="mt-6 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 p-5 text-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div>
              <p className="font-bold text-emerald-950 dark:text-white">Application Approved &amp; Member Enrolled</p>
              <p className="text-xs text-emerald-800 dark:text-emerald-200/80 mt-0.5">
                Official membership has been created with assigned number.
              </p>
            </div>
          </div>
          <Button size="sm" asChild className="gap-2">
            <Link to={`/members/${application.resultingMemberId}`}>
              Open the new member record
            </Link>
          </Button>
        </div>
      )}

      {/* Creating the member is its own backend action (POST /approve), separate from recording the board's decision. */}
      {committeeApproved && boardApproved && !closed && can(P.Approve) && (
        <div className="mt-6 rounded-xl border border-blue-200 dark:border-cyan-400/35 bg-blue-50/70 dark:bg-gradient-to-r dark:from-cyan-500/10 dark:via-blue-500/10 dark:to-transparent p-5 shadow-xs dark:shadow-xl">
          <div className="flex items-center gap-2 mb-1">
            <Award className="h-5 w-5 text-blue-600 dark:text-cyan-400" />
            <h3 className="font-bold text-slate-900 dark:text-white text-base">Final Membership Grant</h3>
          </div>
          <p className="mb-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Both committee and board approval stages have passed. Assign an official SCCI membership number to generate the active member record.
          </p>
          <FinalApproval application={application} />
        </div>
      )}
    </Section>
  );
}
