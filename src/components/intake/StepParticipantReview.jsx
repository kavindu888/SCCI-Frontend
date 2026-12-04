import { useState } from 'react';
import { 
  ArrowRight, 
  Building2, 
  Check, 
  CheckCircle2, 
  ExternalLink, 
  Link2, 
  Pencil, 
  Save, 
  Search, 
  Trash2, 
  User, 
  UserPlus, 
  X 
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { Section } from '@/components/applications/DecisionSections';
import { useUpdateParticipant, useParticipantList } from '@/hooks/useParticipants';
import { SRI_LANKA_DISTRICTS } from '@/lib/enums';
import { humanize, formatDate } from '@/lib/formatters';
import {
  restrictSriLankanNicInput,
  restrictSriLankanPhoneInput,
  validateSriLankanNIC,
  validateSriLankanPhone,
} from '@/lib/validation';
import { isSystemCode, registrationValue } from '@/lib/codes';

const TITLES = [
  'Mr.',
  'Mrs.',
  'Ms.',
  'Miss',
  'Dr.',
  'Prof.',
  'Eng.',
  'Hon.',
  'Rev.',
];

const GENDERS = ['Male', 'Female', 'Other'];
const MARITAL_STATUSES = ['Single', 'Married', 'Divorced', 'Widowed'];

export default function StepParticipantReview({
  participant,
  onProceed,
  onStartOver,
  onUpdated,
  onDiscardIntake,
}) {
  const [isEditing, setIsEditing] = useState(false);

  const ind = participant?.individualProfile;
  const org = participant?.organisationProfile;
  const isIndividual = participant?.type === 'Individual';

  const [formData, setFormData] = useState({
    displayName: participant?.displayName || '',
    nic: isIndividual ? (ind?.nic || participant?.identifier || '') : '',
    registrationNo: !isIndividual && !isSystemCode(participant?.identifier) ? (participant?.identifier || '') : '',
    title: ind?.title || 'Mr.',
    // Blank when not recorded: saving must not invent a gender or marital status.
    gender: ind?.gender || '',
    maritalStatus: ind?.maritalStatus || '',
    dateOfBirth: ind?.dateOfBirth ? String(ind.dateOfBirth).split('T')[0] : '',
    spouseName: ind?.spouseName || '',
    spouseContact: ind?.spouseContact || '',
    mobile: participant?.mobile || '',
    whatsappOrViber: participant?.whatsappOrViber || '',
    email: participant?.email || '',
    address: participant?.address || '',
    district: participant?.district || '',
    tradingName: org?.tradingName || '',
    tradeClassification: org?.tradeClassification || '',
    parentParticipantId: participant?.parentParticipantId || '',
    parentRole: participant?.parentParticipant?.parentRole || 'Father',
    childRole: participant?.parentParticipant?.childRole || (ind?.gender === 'Female' ? 'Daughter' : 'Son'),
  });

  // Parent Member Search State for Individuals
  const [isLinkingParent, setIsLinkingParent] = useState(Boolean(participant?.parentParticipantId));
  const [parentSearch, setParentSearch] = useState('');
  const [selectedParent, setSelectedParent] = useState(participant?.parentParticipant || null);

  const { data: participantsData } = useParticipantList(
    { page: 1, pageSize: 50, search: parentSearch?.trim() || undefined },
    { enabled: isLinkingParent }
  );
  const candidateMembers = (participantsData?.items || []).slice(0, 8);

  const updateMutation = useUpdateParticipant(participant.id, {
    onSuccess: (updated) => {
      setIsEditing(false);
      if (onUpdated) {
        onUpdated({
          id: participant.id,
          displayName: formData.displayName,
          type: participant.type,
          identifier: isIndividual ? formData.nic : formData.registrationNo,
        });
      }
    },
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    let finalValue = value;
    if (name === 'nic') {
      finalValue = restrictSriLankanNicInput(value);
    } else if (name === 'mobile' || name === 'whatsappOrViber' || name === 'spouseContact') {
      finalValue = restrictSriLankanPhoneInput(value);
    }
    setFormData((prev) => ({ ...prev, [name]: finalValue }));
  };

  const handleSelectParent = (p) => {
    setSelectedParent(p);
    let autoParentRole = 'Father';
    if (p.type === 'Organisation') {
      autoParentRole = 'Enterprise Sponsor';
    } else if (p.individualProfile?.gender === 'Female' || p.individualProfile?.title === 'Mrs.' || p.individualProfile?.title === 'Ms.') {
      autoParentRole = 'Mother';
    }

    const currentApplicantGender = formData.gender || ind?.gender;
    const autoChildRole = currentApplicantGender === 'Female' ? 'Daughter' : 'Son';

    setFormData((prev) => ({
      ...prev,
      parentParticipantId: p.id,
      parentRole: autoParentRole,
      childRole: autoChildRole,
    }));
  };

  const handleRemoveParent = () => {
    setSelectedParent(null);
    setFormData((prev) => ({
      ...prev,
      parentParticipantId: '',
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!formData.displayName.trim()) {
      toast.error('Please enter the full name or display name.');
      return;
    }
    if (!formData.mobile.trim()) {
      toast.error('Please enter the primary mobile number.');
      return;
    }

    if (isIndividual && formData.nic) {
      const v = validateSriLankanNIC(formData.nic);
      if (!v.isValid) {
        toast.error(v.message);
        return;
      }
    }

    if (formData.mobile) {
      const v = validateSriLankanPhone(formData.mobile);
      if (!v.isValid) {
        toast.error(`Mobile Number: ${v.message}`);
        return;
      }
    }

    if (formData.whatsappOrViber) {
      const v = validateSriLankanPhone(formData.whatsappOrViber);
      if (!v.isValid) {
        toast.error(`WhatsApp/Viber: ${v.message}`);
        return;
      }
    }

    if (formData.spouseContact) {
      const v = validateSriLankanPhone(formData.spouseContact);
      if (!v.isValid) {
        toast.error(`Spouse Contact: ${v.message}`);
        return;
      }
    }

    const payload = {
      displayName: formData.displayName.trim(),
      mobile: formData.mobile.trim(),
      whatsappOrViber: formData.whatsappOrViber.trim() || null,
      email: formData.email.trim() || null,
      address: formData.address.trim() || null,
      district: formData.district || null,
    };

    if (isIndividual) {
      payload.nic = formData.nic.trim();
      payload.title = formData.title;
      payload.gender = formData.gender || null;
      payload.maritalStatus = formData.maritalStatus || null;
      payload.dateOfBirth = formData.dateOfBirth || null;
      payload.spouseName = formData.maritalStatus === 'Married' ? formData.spouseName?.trim() || null : null;
      payload.spouseContact = formData.maritalStatus === 'Married' ? formData.spouseContact?.trim() || null : null;
      if (isLinkingParent && formData.parentParticipantId) {
        payload.parentParticipantId = formData.parentParticipantId;
        payload.parentRole = formData.parentRole;
        payload.childRole = formData.childRole;
      } else {
        payload.parentParticipantId = '00000000-0000-0000-0000-000000000000'; // unlinks parent
      }
    } else {
      payload.registrationNo = formData.registrationNo.trim();
      payload.tradingName = formData.tradingName.trim() || null;
      payload.tradeClassification = formData.tradeClassification.trim() || null;
    }

    updateMutation.mutate(payload);
  };

  return (
    <Section
      title="Step 1: Participant & Entity Registration"
      description="Review and edit the registered participant details before advancing to business and application criteria."
    >
      <div className="space-y-6">
        {/* Main Review Card */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
          {/* Card Top Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-sky-300 flex items-center justify-center font-bold text-base shadow-xs">
                {isIndividual ? <User className="h-5 w-5" /> : <Building2 className="h-5 w-5" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    {participant.displayName}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300 border border-blue-200 dark:border-blue-800">
                    {humanize(participant.type)}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    {participant.scciCode || '—'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Saved in Intake • Ready to proceed to business and membership application
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!isEditing ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setIsEditing(true)}
                  className="gap-1.5 text-xs font-semibold border-slate-300 dark:border-slate-700 hover:border-blue-500 hover:text-blue-600 dark:hover:text-sky-400"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit Participant Details
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setIsEditing(false)}
                  className="gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancel Edit
                </Button>
              )}
            </div>
          </div>

          {/* Card Body: Either View Mode or Edit Mode */}
          {!isEditing ? (
            <div className="p-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 text-xs">
                <div className="rounded-lg bg-slate-50/50 dark:bg-slate-800/20 border border-slate-200/60 dark:border-slate-800 p-3">
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px] mb-0.5 font-medium">
                    Full Name / Display Name:
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white text-xs">
                    {ind?.title ? `${ind.title} ` : ''}{participant.displayName}
                  </span>
                </div>

                <div className="rounded-lg bg-slate-50/50 dark:bg-slate-800/20 border border-slate-200/60 dark:border-slate-800 p-3">
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px] mb-0.5 font-medium">SCCI Code:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white text-xs">{participant.scciCode || '—'}</span>
                </div>

                <div className="rounded-lg bg-slate-50/50 dark:bg-slate-800/20 border border-slate-200/60 dark:border-slate-800 p-3">
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px] mb-0.5 font-medium">
                    {isIndividual ? 'National Identity Card (NIC):' : 'Registration No:'}
                  </span>
                  <span className="font-mono font-bold text-blue-600 dark:text-sky-400 text-xs">
                    {registrationValue(participant.identifier)}
                  </span>
                </div>

                {isIndividual && (
                  <>
                    <div className="rounded-lg bg-slate-50/50 dark:bg-slate-800/20 border border-slate-200/60 dark:border-slate-800 p-3">
                      <span className="text-slate-500 dark:text-slate-400 block text-[11px] mb-0.5 font-medium">
                        Gender & Marital Status:
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white text-xs">
                        {ind?.gender || '—'} • {ind?.maritalStatus || '—'}
                      </span>
                    </div>

                    <div className="rounded-lg bg-slate-50/50 dark:bg-slate-800/20 border border-slate-200/60 dark:border-slate-800 p-3">
                      <span className="text-slate-500 dark:text-slate-400 block text-[11px] mb-0.5 font-medium">
                        Date of Birth:
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white text-xs">
                        {ind?.dateOfBirth ? formatDate(ind.dateOfBirth) : '—'}
                      </span>
                    </div>

                    {ind?.maritalStatus === 'Married' && ind?.spouseName && (
                      <div className="rounded-lg bg-slate-50/50 dark:bg-slate-800/20 border border-slate-200/60 dark:border-slate-800 p-3 sm:col-span-2">
                        <span className="text-slate-500 dark:text-slate-400 block text-[11px] mb-0.5 font-medium">
                          Spouse Details:
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-white text-xs">
                          {ind.spouseName} {ind.spouseContact ? `(${ind.spouseContact})` : ''}
                        </span>
                      </div>
                    )}
                  </>
                )}

                <div className="rounded-lg bg-slate-50/50 dark:bg-slate-800/20 border border-slate-200/60 dark:border-slate-800 p-3">
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px] mb-0.5 font-medium">
                    Primary Mobile:
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white text-xs">
                    {participant.mobile || '—'}
                  </span>
                </div>

                <div className="rounded-lg bg-slate-50/50 dark:bg-slate-800/20 border border-slate-200/60 dark:border-slate-800 p-3">
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px] mb-0.5 font-medium">
                    WhatsApp / Viber:
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white text-xs">
                    {participant.whatsappOrViber || '—'}
                  </span>
                </div>

                <div className="rounded-lg bg-slate-50/50 dark:bg-slate-800/20 border border-slate-200/60 dark:border-slate-800 p-3">
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px] mb-0.5 font-medium">
                    Email Address:
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white text-xs truncate block">
                    {participant.email || '—'}
                  </span>
                </div>

                <div className="rounded-lg bg-slate-50/50 dark:bg-slate-800/20 border border-slate-200/60 dark:border-slate-800 p-3">
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px] mb-0.5 font-medium">
                    District:
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white text-xs">
                    {participant.district || '—'}
                  </span>
                </div>

                <div className="rounded-lg bg-slate-50/50 dark:bg-slate-800/20 border border-slate-200/60 dark:border-slate-800 p-3 sm:col-span-2">
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px] mb-0.5 font-medium">
                    Address:
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white text-xs">
                    {participant.address || '—'}
                  </span>
                </div>

                {!isIndividual && (
                  <>
                    <div className="rounded-lg bg-slate-50/50 dark:bg-slate-800/20 border border-slate-200/60 dark:border-slate-800 p-3">
                      <span className="text-slate-500 dark:text-slate-400 block text-[11px] mb-0.5 font-medium">
                        Trading Name:
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white text-xs">
                        {org?.tradingName || '—'}
                      </span>
                    </div>

                    <div className="rounded-lg bg-slate-50/50 dark:bg-slate-800/20 border border-slate-200/60 dark:border-slate-800 p-3">
                      <span className="text-slate-500 dark:text-slate-400 block text-[11px] mb-0.5 font-medium">
                        Trade Classification:
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white text-xs">
                        {org?.tradeClassification || '—'}
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* Parent Linkage View Card if linked */}
              {participant.parentParticipant && (
                <div className="flex items-center justify-between p-3.5 rounded-xl border border-cyan-500/30 bg-cyan-50/40 dark:bg-cyan-950/20 text-xs mt-3">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-cyan-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                      1st Gen
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          Linked Parent Sponsor: {participant.parentParticipant.displayName}
                        </span>
                        {participant.parentParticipant.membershipNo && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-cyan-100 text-cyan-800 dark:bg-cyan-900/60 dark:text-cyan-200">
                            Member #{participant.parentParticipant.membershipNo}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-cyan-700 dark:text-cyan-300 mt-0.5 font-medium">
                        {participant.parentParticipant.parentRole || 'Parent'} (1st Gen) ➔ {participant.parentParticipant.childRole || 'Affiliate'} (2nd Gen)
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-cyan-100 text-cyan-800 dark:bg-cyan-900/60 dark:text-cyan-200 border border-cyan-300 dark:border-cyan-800">
                    Verified Linkage
                  </span>
                </div>
              )}
            </div>
          ) : (
            /* Edit Mode Form */
            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <span className="font-bold text-xs uppercase tracking-wider text-blue-600 dark:text-sky-400">
                  Editing Participant Profile Information
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Changes will update the intake session immediately
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {isIndividual && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Title
                    </label>
                    <select
                      name="title"
                      value={formData.title}
                      onChange={handleChange}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                    >
                      {TITLES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className={isIndividual ? "sm:col-span-2" : "sm:col-span-3"}>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Display Name / Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="displayName"
                    required
                    value={formData.displayName}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isIndividual ? 'National Identity Card (NIC)' : 'Business Registration No'} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    name={isIndividual ? "nic" : "registrationNo"}
                    required
                    maxLength={isIndividual ? 12 : 50}
                    placeholder={isIndividual ? "e.g. 199012345V or 200012345678" : "e.g. PV-77661"}
                    value={isIndividual ? formData.nic : formData.registrationNo}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white font-mono"
                  />
                </div>

                {isIndividual && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Gender
                      </label>
                      <select
                        name="gender"
                        value={formData.gender}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                      >
                        <option value="">Not specified</option>
                        {GENDERS.map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Marital Status
                      </label>
                      <select
                        name="maritalStatus"
                        value={formData.maritalStatus}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                      >
                        <option value="">Not specified</option>
                        {MARITAL_STATUSES.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Date of Birth
                      </label>
                      <input
                        type="date"
                        name="dateOfBirth"
                        value={formData.dateOfBirth}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                      />
                    </div>

                    {formData.maritalStatus === 'Married' && (
                      <>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Spouse Full Name
                          </label>
                          <input
                            type="text"
                            name="spouseName"
                            value={formData.spouseName}
                            onChange={handleChange}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Spouse Contact Number
                          </label>
                          <input
                            type="text"
                            name="spouseContact"
                            maxLength={formData.spouseContact?.startsWith('0') ? 10 : 12}
                            placeholder="0771234567 or +94771234567"
                            value={formData.spouseContact}
                            onChange={handleChange}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                          />
                        </div>
                      </>
                    )}
                  </>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Primary Mobile <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="mobile"
                    required
                    maxLength={formData.mobile?.startsWith('0') ? 10 : 12}
                    placeholder="0771234567 or +94771234567"
                    value={formData.mobile}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    WhatsApp / Viber
                  </label>
                  <input
                    type="text"
                    name="whatsappOrViber"
                    maxLength={formData.whatsappOrViber?.startsWith('0') ? 10 : 12}
                    placeholder="0771234567 or +94771234567"
                    value={formData.whatsappOrViber}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    District
                  </label>
                  <select
                    name="district"
                    value={formData.district}
                    onChange={handleChange}
                    aria-label="District"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="">Not recorded</option>
                    {SRI_LANKA_DISTRICTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Permanent Address
                  </label>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                {!isIndividual && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Trading Name / Brand
                      </label>
                      <input
                        type="text"
                        name="tradingName"
                        value={formData.tradingName}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Trade Classification
                      </label>
                      <input
                        type="text"
                        name="tradeClassification"
                        value={formData.tradeClassification}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Parent Linkage Edit for Individual */}
              {isIndividual && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-3 bg-slate-50/50 dark:bg-slate-800/20">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-xs text-slate-800 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={isLinkingParent}
                      onChange={(e) => {
                        setIsLinkingParent(e.target.checked);
                        if (!e.target.checked) handleRemoveParent();
                      }}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <Link2 className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                    <span>Connect via Parent Member (1st Generation Sponsor)</span>
                  </label>

                  {isLinkingParent && (
                    <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                      {selectedParent ? (
                        <div className="flex items-center justify-between p-3 rounded-lg border border-cyan-500/30 bg-cyan-50/60 dark:bg-cyan-950/30 text-xs">
                          <div className="flex items-center gap-2.5">
                            <div className="h-8 w-8 rounded-lg bg-cyan-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                              1st Gen
                            </div>
                            <div>
                              <span className="font-bold text-slate-900 dark:text-white">
                                {selectedParent.displayName}
                              </span>
                              {selectedParent.membershipNo && (
                                <span className="ml-1 text-[11px] text-cyan-700 dark:text-cyan-300 font-mono">
                                  (Member #{selectedParent.membershipNo})
                                </span>
                              )}
                              <span className="block text-[11px] text-slate-500">
                                {selectedParent.identifier || selectedParent.mobile}
                              </span>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleRemoveParent}
                            className="text-xs text-rose-500 hover:text-rose-700 h-7"
                          >
                            Change Parent
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                            <input
                              type="text"
                              placeholder="Search registered chamber member by name, NIC, or phone..."
                              value={parentSearch}
                              onChange={(e) => setParentSearch(e.target.value)}
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white"
                            />
                          </div>

                          {candidateMembers.length > 0 && (
                            <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 max-h-40 overflow-y-auto">
                              {candidateMembers.map((m) => (
                                <li
                                  key={m.id}
                                  onClick={() => handleSelectParent(m)}
                                  className="p-2 text-xs flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                                >
                                  <div>
                                    <span className="font-semibold text-slate-900 dark:text-white">{m.displayName}</span>
                                    <span className="text-[10px] text-slate-500 ml-2">({m.identifier})</span>
                                  </div>
                                  <span className="text-[11px] text-blue-600 dark:text-sky-400 font-semibold">+ Select</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}

                      <div className="grid gap-3 sm:grid-cols-2 pt-1">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Parent Identity (1st Gen)
                          </label>
                          <select
                            name="parentRole"
                            value={formData.parentRole}
                            onChange={handleChange}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                          >
                            <option value="Father">Father (1st Gen)</option>
                            <option value="Mother">Mother (1st Gen)</option>
                            <option value="Enterprise Sponsor">Enterprise Sponsor (1st Gen)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Applicant Identity (2nd Gen)
                          </label>
                          <select
                            name="childRole"
                            value={formData.childRole}
                            onChange={handleChange}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                          >
                            <option value="Son">Son (2nd Gen)</option>
                            <option value="Daughter">Daughter (2nd Gen)</option>
                            <option value="Next-Gen Successor">Next-Gen Successor (2nd Gen)</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Form Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditing(false)}
                  className="text-xs h-9"
                >
                  Cancel
                </Button>
                <LoadingButton
                  type="submit"
                  loading={updateMutation.isPending}
                  className="gap-1.5 text-xs h-9 bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                >
                  <Save className="h-4 w-4" />
                  Save &amp; Update Details
                </LoadingButton>
              </div>
            </form>
          )}
        </div>

        {/* Footer Navigation & Process Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onStartOver}
              className="gap-2 text-xs border-slate-300 dark:border-slate-700 hover:border-blue-500"
            >
              <UserPlus className="h-4 w-4 text-blue-600 dark:text-sky-400" />
              Register a Brand New Applicant
            </Button>
            {onDiscardIntake && (
              <Button
                type="button"
                variant="ghost"
                onClick={onDiscardIntake}
                className="gap-1.5 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Discard Intake Session
              </Button>
            )}
          </div>

          <Button
            type="button"
            onClick={onProceed}
            className="gap-2 text-xs h-10 px-5 font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs"
          >
            <span>Proceed to Step 2: Business Profiles</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Section>
  );
}

