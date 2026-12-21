import { useEffect, useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { SelectField, TextField } from '@/components/common/FormFields';
import { useZodForm } from '@/hooks/useZodForm';
import { useAddRepresentative, useUpdateRepresentative } from '@/hooks/useParticipants';
import { REPRESENTATIVE_ROLES } from '@/lib/enums';
import { omitEmpty } from '@/lib/formatters';
import { representativeSchema } from '@/schemas/representative.schema';
import { UserCheck, UserPlus, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Chip } from '@/components/common/Chip';
import { BlacklistWarnings, useBlacklistCheck } from '@/components/ratings/RatingParts';
import { BlacklistCheck } from '@/components/ratings/Blacklist';

export function getParticipantSelfData(participant) {
  if (!participant) return null;
  const ind = participant.individualProfile;
  const isInd = participant.type === 'Individual' || Boolean(ind);

  const name = participant.displayName || ind?.fullName || ind?.nameWithInitials || '';
  let nic = ind?.nic || '';
  if (!nic && participant.identifier && !participant.identifier.startsWith('SCCI-')) {
    nic = participant.identifier.replace(/^NIC-/i, '');
  }
  const contactNo = participant.mobile || participant.whatsappOrViber || '';
  const email = participant.email || '';
  const address = participant.address || '';
  const role = isInd ? 'SoleProprietor' : 'ManagingDirector';
  const designation = isInd ? 'Owner / Principal Member' : 'Managing Director / Executive';
  const ownershipPercentage = isInd ? 100 : '';

  return {
    name,
    nic,
    contactNo,
    email,
    address,
    role,
    designation,
    ownershipPercentage,
    membershipNo: '',
    isParticipant: true,
  };
}

const EMPTY = {
  name: '',
  designation: '',
  contactNo: '',
  role: 'Director',
  membershipNo: '',
  nic: '',
  ownershipPercentage: '',
  address: '',
  email: '',
  isParticipant: false,
};

export default function RepresentativeForm({
  participant,
  representative = null,
  initialValues: customInitialValues = null,
  initialMode = null,
  onSuccess,
  onCancel,
}) {
  const isEditing = Boolean(representative?.id);
  const existingReps = participant?.representatives || [];
  const isSelfAlreadyAdded = existingReps.some(
    (r) => r.id !== representative?.id && (r.isParticipant || (r.nic && r.nic === participant?.individualProfile?.nic))
  );

  const selfDefaults = useMemo(() => getParticipantSelfData(participant), [participant]);

  const [mode, setMode] = useState(() => {
    if (initialMode) return initialMode;
    if (isEditing) return representative?.isParticipant ? 'self' : 'external';
    if (customInitialValues?.isParticipant) return 'self';
    if (participant?.type === 'Individual' && !isSelfAlreadyAdded) return 'self';
    return 'external';
  });

  const baseValues = representative || customInitialValues;
  const initialValues = baseValues
    ? {
        name: baseValues.name ?? '',
        designation: baseValues.designation ?? '',
        contactNo: baseValues.contactNo ?? '',
        role: baseValues.role ?? (mode === 'self' ? selfDefaults?.role || 'Director' : 'Director'),
        membershipNo: baseValues.membershipNo ?? '',
        nic: baseValues.nic ?? '',
        ownershipPercentage: baseValues.ownershipPercentage ?? '',
        address: baseValues.address ?? '',
        email: baseValues.email ?? '',
        isParticipant: Boolean(baseValues.isParticipant),
      }
    : mode === 'self' && selfDefaults
    ? { ...selfDefaults }
    : EMPTY;

  const form = useZodForm(representativeSchema, initialValues);
  const nicMatches = useBlacklistCheck(form.watch('nic'));
  const addMutation = useAddRepresentative(participant.id, { onSuccess });
  const updateMutation = useUpdateRepresentative(participant.id, { onSuccess });
  const mutation = isEditing ? updateMutation : addMutation;

  const role = form.watch('role');
  const isProposer = role === 'Proposer';

  useEffect(() => {
    if (!isProposer) form.setValue('membershipNo', '');
  }, [isProposer, form]);

  const handleSelectMode = (newMode) => {
    setMode(newMode);
    if (newMode === 'self') {
      const data = selfDefaults;
      if (data) {
        form.setValue('name', data.name);
        form.setValue('nic', data.nic);
        form.setValue('contactNo', data.contactNo);
        form.setValue('email', data.email);
        form.setValue('address', data.address);
        form.setValue('role', data.role);
        form.setValue('designation', data.designation);
        form.setValue('ownershipPercentage', data.ownershipPercentage);
        form.setValue('membershipNo', '');
        form.setValue('isParticipant', true);
      }
    } else {
      // Switch to external blank form
      form.setValue('name', '');
      form.setValue('nic', '');
      form.setValue('contactNo', '');
      form.setValue('email', '');
      form.setValue('address', '');
      form.setValue('role', 'Director');
      form.setValue('designation', '');
      form.setValue('ownershipPercentage', '');
      form.setValue('membershipNo', '');
      form.setValue('isParticipant', false);
    }
  };

  const submit = (values) => {
    // New record: send only what was filled in. Edit: send every field, with cleared ones as null,
    // so the API stores the cleared value instead of keeping the old one.
    const payload = isEditing
      ? Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v === '' || Number.isNaN(v) ? null : v]))
      : omitEmpty(values);
    payload.isParticipant = mode === 'self';
    if (!isProposer) delete payload.membershipNo;
    if (isEditing) {
      mutation.mutate({ representativeId: representative.id, ...payload });
    } else {
      mutation.mutate(payload);
    }
  };

  // mirrors DomainRuleError (BR-017): the 'Partner' role is only valid for a Partnership
  const isPartnership = participant?.organisationProfile?.legalStatus === 'Partnership';
  const roles = REPRESENTATIVE_ROLES.filter((r) => r !== 'Partner' || isPartnership);

  return (
    <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate>
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* Mode Switcher: Option 1: Participant is Rep vs Option 2: Add External     */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {!isEditing && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Select Representative Option:
            </label>
            {isSelfAlreadyAdded && (
              <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                Participant is already added as a representative
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => handleSelectMode('self')}
              className={cn(
                "flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer",
                mode === 'self'
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              <UserCheck className="h-4 w-4 shrink-0" />
              <span>Option 1: Participant is Representative (Self)</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectMode('external')}
              className={cn(
                "flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer",
                mode === 'external'
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              <UserPlus className="h-4 w-4 shrink-0" />
              <span>Option 2: Add Other Representative</span>
            </button>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* Mode 1: Participant Themselves (Applicant is the Representative)         */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {mode === 'self' && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-emerald-600/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Participant Themselves ({participant?.displayName})
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Applicant is designated as their own official Chamber representative. Profile records linked automatically.
                </p>
              </div>
            </div>
            <Chip tone="green">
              Auto-Linked Identity
            </Chip>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Full Name</span>
              <span className="font-semibold break-all text-slate-800 dark:text-slate-200">{form.watch('name') || participant?.displayName || '—'}</span>
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">NIC / Identification</span>
              <span className="font-mono break-all text-slate-800 dark:text-slate-200">{form.watch('nic') || participant?.individualProfile?.nic || participant?.identifier || '—'}</span>
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Contact Telephone</span>
              <span className="break-all text-slate-800 dark:text-slate-200">{form.watch('contactNo') || participant?.mobile || '—'}</span>
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Email Address</span>
              <span className="break-all text-slate-800 dark:text-slate-200">{form.watch('email') || participant?.email || '—'}</span>
            </div>
            <div className="min-w-0 sm:col-span-2">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Address</span>
              <span className="break-all text-slate-800 dark:text-slate-200">{form.watch('address') || participant?.address || '—'}</span>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* Mode 2: External Representative (Manual Inputs)                           */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {mode === 'external' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField form={form} name="name" maxLength={150} label="Representative Name" required placeholder="e.g. K. A. Suneth Perera" />
          <SelectField form={form} name="role" label="Role" options={roles} required />
        </div>
      )}

      {/* When in self mode, show Governance Role, Designation, Ownership % */}
      {mode === 'self' && (
        <div className="grid gap-4 lg:grid-cols-3">
          <SelectField form={form} name="role" label="Chamber Representation Role" options={roles} required />
          <TextField form={form} name="designation" maxLength={100} label="Designation / Title" placeholder="e.g. Owner / Principal Member" />
          <TextField
            form={form}
            name="ownershipPercentage"
            label="Ownership Percentage (%)"
            type="number"
            step="0.01"
            min="0"
            max="100"
            placeholder="100"
          />
        </div>
      )}

      {/* If external, show rest of the full fields */}
      {mode === 'external' && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField form={form} name="designation" maxLength={100} label="Designation / Title" placeholder="e.g. Director Operations" />
            <TextField form={form} name="contactNo" label="Contact No." placeholder="+94 77 123 4567" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField form={form} name="nic" label="National Identity Card (NIC)" placeholder="e.g. 198512345678" />
            <TextField form={form} name="email" maxLength={150} label="Email Address" type="email" placeholder="name@example.com" />
          </div>
          <BlacklistCheck nic={form.watch('nic')} name={form.watch('name')} onCancel={() => form.setValue('nic', '')} />
          <BlacklistWarnings matches={nicMatches} />

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              form={form}
              name="ownershipPercentage"
              label="Ownership Percentage (%)"
              type="number"
              step="0.01"
              min="0"
              max="100"
              placeholder="e.g. 50"
            />
            <TextField form={form} name="address" maxLength={300} label="Residential / Official Address" />
          </div>

          {/* Membership no. only exists for proposers (BR-025) */}
          {isProposer && (
            <TextField form={form} name="membershipNo" label="Proposer Membership No." required />
          )}
        </>
      )}

      <div className="flex justify-end gap-2.5 pt-1">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <LoadingButton
          type="submit"
          loading={mutation.isPending}
          className={cn(mode === 'self' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : '')}
        >
          {isEditing
            ? 'Save changes'
            : mode === 'self'
            ? 'Register Participant as Representative'
            : 'Add Representative'}
        </LoadingButton>
      </div>
    </form>
  );
}
