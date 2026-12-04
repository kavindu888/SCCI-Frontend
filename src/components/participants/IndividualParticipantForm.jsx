import { useState, useMemo, useEffect, useRef } from 'react';
import { Plus, Tag, X, Link2, Search, UserCheck, UploadCloud, Camera, FileCheck2, FileText, CheckCircle2, Eye, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { SelectField, TextField } from '@/components/common/FormFields';
import CustomizableSelectField from '@/components/common/CustomizableSelectField';
import DocumentPreviewModal from '@/components/common/DocumentPreviewModal';
import { useZodForm } from '@/hooks/useZodForm';
import { useRegisterIndividual, useParticipantList } from '@/hooks/useParticipants';
import {
  BUSINESS_CHALLENGES, COMMITTEE_INTERESTS, COMMUNICATION_LANGUAGES, COMMUNICATION_METHODS, ENTREPRENEUR_CATEGORIES,
  INDIVIDUAL_DISTRICTS, SERVICES_REQUIRED, ageFrom, cleanDetails,
} from '@/lib/clientForm';
import { CheckboxGroup, PlainSelect } from '@/components/common/ClientFormControls';
import { getDsDivisions, getGnDivisions } from '@/lib/geographyData';
import { omitEmpty } from '@/lib/formatters';
import { individualParticipantSchema } from '@/schemas/individualParticipant.schema';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';
import { DOCUMENT_ACCEPT, PHOTO_ACCEPT, checkDocumentFile } from '@/lib/documentFiles';

const EMPTY = {
  displayName: '', nic: '', title: 'Mr.', gender: '', maritalStatus: '', dateOfBirth: '',
  spouseName: '', spouseContact: '',
  address: '', district: 'Ratnapura', dsDivision: '', gnDivision: '', mobile: '', whatsappOrViber: '', email: '',
  memberPictureUrl: '', nicDocumentUrl: '', passportDocumentUrl: '',
  nameWithInitials: '', telephone: '', website: '', socialMedia: '',
};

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
const MARITAL = ['Single', 'Married', 'Divorced', 'Widowed'];

const PRESET_CHAMBER_ROLES = [
  'Director Board',
  'Executive Committee',
  'Committee Member',
  'Foreign Tour Committee',
  'Trade Fair Committee',
  'Women Entrepreneurs Wing',
  'Youth Business Forum',
  'CSR & Community Committee',
  'Dispute & Arbitration Committee',
];

export default function IndividualParticipantForm({ onSuccess }) {
  const form = useZodForm(individualParticipantSchema, EMPTY);
  const mutation = useRegisterIndividual({ onSuccess });
  // P4c-3: multi-select answers, sent as profileDetails.
  const [details, setDetails] = useState({});
  const setDetail = (key) => (value) => setDetails((d) => ({ ...d, [key]: value }));
  const age = ageFrom(form.watch('dateOfBirth'));
  const maritalStatus = form.watch('maritalStatus');
  const isMarried = maritalStatus === 'Married';
  const today = new Date().toISOString().split('T')[0];

  const district = form.watch('district') || 'Ratnapura';
  const dsDivision = form.watch('dsDivision');
  const dsOptions = useMemo(() => getDsDivisions(district), [district]);
  const gnOptions = useMemo(() => getGnDivisions(dsDivision), [dsDivision]);

  useEffect(() => {
    if (district && dsOptions.length > 0) {
      const currentDs = form.getValues('dsDivision');
      if (currentDs && !dsOptions.includes(currentDs)) {
        form.setValue('dsDivision', '');
        form.setValue('gnDivision', '');
      }
    }
  }, [district, dsOptions, form]);

  useEffect(() => {
    if (dsDivision && gnOptions.length > 0) {
      const currentGn = form.getValues('gnDivision');
      if (currentGn && !gnOptions.includes(currentGn)) {
        form.setValue('gnDivision', '');
      }
    }
  }, [dsDivision, gnOptions, form]);

  const [selectedRoles, setSelectedRoles] = useState([]);
  const [customRoleInput, setCustomRoleInput] = useState('');

  // Isolated Document Storage States (Member Picture, NIC, Passport)
  const [picturePreview, setPicturePreview] = useState(null);
  const [nicFileName, setNicFileName] = useState('');
  const [passportFileName, setPassportFileName] = useState('');
  const [pictureFileName, setPictureFileName] = useState('');

  // PDF, PNG or JPG up to 10 MB (the photo: PNG or JPG), the same rule as the API (P4c-1).
  const acceptable = (e, what, photo = false) => {
    const file = e.target.files?.[0];
    if (!file) return null;
    const problem = checkDocumentFile(file, { what, photo });
    if (problem) {
      toast.error(problem);
      e.target.value = '';
      return null;
    }
    return file;
  };
  const [previewDoc, setPreviewDoc] = useState(null);

  const pictureInputRef = useRef(null);
  const nicInputRef = useRef(null);
  const passportInputRef = useRef(null);

  const handlePictureChange = (e) => {
    const file = acceptable(e, 'The photo', true);
    if (file) {
      setPictureFileName(file.name);
      const reader = new FileReader();
      reader.onload = () => {
        setPicturePreview(reader.result);
        form.setValue('memberPictureUrl', reader.result, { shouldDirty: true });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePicture = () => {
    setPicturePreview(null);
    form.setValue('memberPictureUrl', '', { shouldDirty: true });
    if (pictureInputRef.current) pictureInputRef.current.value = '';
  };

  const handleNicFileChange = (e) => {
    const file = acceptable(e, 'The NIC copy');
    if (file) {
      setNicFileName(file.name);
      const reader = new FileReader();
      reader.onload = () => {
        form.setValue('nicDocumentUrl', reader.result, { shouldDirty: true });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveNic = () => {
    setNicFileName('');
    form.setValue('nicDocumentUrl', '', { shouldDirty: true });
    if (nicInputRef.current) nicInputRef.current.value = '';
  };

  const handlePassportFileChange = (e) => {
    const file = acceptable(e, 'The passport copy');
    if (file) {
      setPassportFileName(file.name);
      const reader = new FileReader();
      reader.onload = () => {
        form.setValue('passportDocumentUrl', reader.result, { shouldDirty: true });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePassport = () => {
    setPassportFileName('');
    form.setValue('passportDocumentUrl', '', { shouldDirty: true });
    if (passportInputRef.current) passportInputRef.current.value = '';
  };

  // Parent Member Linkage State (e.g. Son/Daughter of existing Chamber Member)
  const [isLinkingParent, setIsLinkingParent] = useState(false);
  const [selectedParent, setSelectedParent] = useState(null);
  const [parentRole, setParentRole] = useState('Father');
  const [childRole, setChildRole] = useState('Son');
  const [parentSearch, setParentSearch] = useState('');

  const { data: participantsData } = useParticipantList(
    { page: 1, pageSize: 50, search: parentSearch?.trim() || undefined },
    { enabled: isLinkingParent }
  );
  const allParticipants = participantsData?.items ?? (Array.isArray(participantsData) ? participantsData : []);

  const candidateMembers = (allParticipants || []).slice(0, 8);

  const handleSelectParent = (p) => {
    setSelectedParent(p);
    const isFemale = p.individualProfile?.gender === 'Female' || p.individualProfile?.title === 'Mrs.' || p.individualProfile?.title === 'Ms.';
    const isOrg = p.type === 'Organisation' || p.type === 'Association';
    setParentRole(isOrg ? 'Enterprise Sponsor' : isFemale ? 'Mother' : 'Father');

    const myGender = form.watch('gender');
    setChildRole(myGender === 'Female' ? 'Daughter' : 'Son');
  };

  const handleAddRole = (role) => {
    const trimmed = role?.trim();
    if (trimmed && !selectedRoles.includes(trimmed)) {
      setSelectedRoles([...selectedRoles, trimmed]);
    }
  };

  const handleRemoveRole = (roleToRemove) => {
    setSelectedRoles(selectedRoles.filter((r) => r !== roleToRemove));
  };

  const handleCustomRoleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (customRoleInput.trim()) {
        handleAddRole(customRoleInput);
        setCustomRoleInput('');
      }
    }
  };

  const handleSubmit = (values) => {
    const payload = omitEmpty(values);
    if (payload.nicDocumentUrl) payload.nicDocumentName = nicFileName;
    if (payload.passportDocumentUrl) payload.passportDocumentName = passportFileName;
    if (payload.memberPictureUrl) payload.memberPictureName = pictureFileName;
    if (selectedRoles.length > 0) {
      payload.chamberRoles = selectedRoles;
    }
    const profileDetails = cleanDetails(details);
    if (profileDetails) payload.profileDetails = profileDetails;
    if (isLinkingParent && selectedParent?.id) {
      payload.parentParticipantId = selectedParent.id;
      payload.parentRole = parentRole || 'Father';
      payload.childRole = childRole || 'Son';
      payload.parentRelationship = `${parentRole || 'Father'} -> ${childRole || 'Son'}`;
    }
    mutation.mutate(payload);
  };

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4" noValidate>
      {/* Name and Title Row - Compact Alignment */}
      <div className="grid grid-cols-1 sm:grid-cols-[130px_1fr] gap-3 items-start">
        <SelectField form={form} name="title" label="Title" options={TITLES} />
        <TextField form={form} name="displayName" label="Full name" required />
      </div>
      <TextField form={form} name="nameWithInitials" label="Name with initials" placeholder="e.g. K. A. Perera" />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField form={form} name="nic" label="NIC / Identification" required />
        <SelectField form={form} name="gender" label="Gender" options={GENDERS} />
        <SelectField form={form} name="maritalStatus" label="Marital status" options={MARITAL} />
        <TextField
          form={form}
          name="dateOfBirth"
          label="Date of birth (DD/MM/YYYY)"
          type="date"
          min="1920-01-01"
          max={today}
          required
        />
        <div className="text-xs text-slate-600 dark:text-slate-400 self-end pb-2" data-testid="individual-age">
          Age: <strong className="text-slate-900 dark:text-white">{age == null ? '—' : `${age} years`}</strong>
          <span className="ml-1 text-[11px]">(from the date of birth, not stored)</span>
        </div>
        <TextField form={form} name="mobile" label="Mobile number" required />
        <TextField form={form} name="telephone" label="Telephone (land line)" />
        <TextField form={form} name="whatsappOrViber" label="WhatsApp / Viber" />
        <TextField form={form} name="email" label="Email address" type="email" required />
        <SelectField form={form} name="district" label="District" options={INDIVIDUAL_DISTRICTS} />
        <SelectField
          form={form}
          name="dsDivision"
          label="DS Division (Divisional Secretariat)"
          options={dsOptions}
          placeholder="Select DS Division..."
        />
        <CustomizableSelectField
          form={form}
          name="gnDivision"
          label="GN Division (Grama Niladhari Vasama)"
          baseOptions={gnOptions}
          storageKey={`scci_custom_gn_${dsDivision || 'general'}`}
          itemNoun="GN Vasama"
          placeholder="Select GN Division..."
        />
      </div>

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* 1st-Gen Parent / Sponsor Linkage (Son/Daughter of existing member)        */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-xl border border-cyan-200/80 dark:border-cyan-900/60 bg-cyan-50/40 dark:bg-cyan-950/20 p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-cyan-100 text-cyan-700 dark:bg-cyan-900/60 dark:text-cyan-300 flex items-center justify-center">
              <Link2 className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wide">
                Link to Parent Chamber Member (Father / Mother / Sponsor)
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Check this box if the applicant is a Son, Daughter, or Next-Gen successor of a registered Chamber Member.
              </p>
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isLinkingParent}
              onChange={(e) => {
                setIsLinkingParent(e.target.checked);
                if (!e.target.checked) {
                  setSelectedParent(null);
                  setParentRole('Father');
                  setChildRole('Son');
                }
              }}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
            />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Link Parent</span>
          </label>
        </div>

        {isLinkingParent && (
          <div className="space-y-3 pt-3 border-t border-cyan-200/60 dark:border-cyan-900/60 animate-in fade-in duration-150">
            {selectedParent ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 shadow-xs gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 flex items-center justify-center font-bold text-xs border border-emerald-200 dark:border-emerald-800 shrink-0">
                    1st Gen
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-slate-900 dark:text-white">{selectedParent.displayName}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {selectedParent.member?.membershipNo ? `Member #${selectedParent.member.membershipNo}` : 'Chamber Participant'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      NIC: {selectedParent.identifier} · Contact: {selectedParent.mobile}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <div className="w-32">
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Parent Identity (1st Gen):</label>
                    <select
                      value={parentRole}
                      onChange={(e) => setParentRole(e.target.value)}
                      className="w-full h-8 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-cyan-700 dark:text-cyan-300"
                    >
                      <option value="Father">Father</option>
                      <option value="Mother">Mother</option>
                      <option value="Enterprise Sponsor">Enterprise Sponsor</option>
                    </select>
                  </div>

                  <div className="w-32">
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Applicant Role (2nd Gen):</label>
                    <select
                      value={childRole}
                      onChange={(e) => setChildRole(e.target.value)}
                      className="w-full h-8 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-blue-700 dark:text-sky-300"
                    >
                      <option value="Son">Son</option>
                      <option value="Daughter">Daughter</option>
                      <option value="Next-Gen Successor">Next-Gen Successor</option>
                    </select>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer mt-3"
                    onClick={() => setSelectedParent(null)}
                    title="Change or remove parent"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search parent member by name, NIC, or membership no (e.g. Fernando, 00052)..."
                    value={parentSearch}
                    onChange={(e) => setParentSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div className="max-h-44 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800/80">
                  {candidateMembers.length > 0 ? (
                    candidateMembers.map((m) => (
                      <div
                        key={m.id}
                        onClick={() => handleSelectParent(m)}
                        className="p-2.5 flex items-center justify-between hover:bg-cyan-50/60 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">{m.displayName}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {m.member?.membershipNo ? `Member #${m.member.membershipNo}` : m.type} · NIC: {m.identifier}
                          </p>
                        </div>
                        <Button type="button" size="sm" variant="outline" className="h-7 text-xs font-semibold gap-1 text-cyan-700 dark:text-cyan-300">
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>Link as Parent Sponsor</span>
                        </Button>
                      </div>
                    ))
                  ) : (
                    <div className="p-3 text-center text-xs text-slate-400">
                      {parentSearch ? 'No matching members found.' : 'Type a name or pick from existing members above.'}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Chamber Contributions & Roles - General Profile Level */}
      <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#121520] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Chamber Contributions &amp; Roles (General Profile) <span className="text-slate-400 font-normal">(Optional)</span>
            </p>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {selectedRoles.length} {selectedRoles.length === 1 ? 'role' : 'roles'} assigned
          </span>
        </div>

        {/* Selected Roles Tags */}
        <div className="flex flex-wrap gap-1.5 min-h-[30px] p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
          {selectedRoles.length === 0 ? (
            <span className="text-xs text-slate-400 italic">No roles assigned yet (Optional). Click presets below or enter custom roles if applicable.</span>
          ) : (
            selectedRoles.map((role) => (
              <span
                key={role}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full bg-blue-500/10 text-blue-600 dark:text-cyan-300 border border-blue-500/30"
              >
                {role}
                <button
                  type="button"
                  onClick={() => handleRemoveRole(role)}
                  className="hover:text-rose-500 focus:outline-none"
                  aria-label={`Remove ${role}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))
          )}
        </div>

        {/* Custom Role Input */}
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Type custom role & press Enter or Add..."
            value={customRoleInput}
            onChange={(e) => setCustomRoleInput(e.target.value)}
            onKeyDown={handleCustomRoleKeyDown}
            className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (customRoleInput.trim()) {
                handleAddRole(customRoleInput);
                setCustomRoleInput('');
              }
            }}
            disabled={!customRoleInput.trim()}
            className="h-8 px-2.5 text-xs gap-1"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </Button>
        </div>

        {/* Preset Contribution Roles */}
        <div>
          <p className="text-[11px] font-medium text-slate-500 mb-1.5">Common Chamber Roles:</p>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_CHAMBER_ROLES.map((role) => {
              const isSelected = selectedRoles.includes(role);
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => (isSelected ? handleRemoveRole(role) : handleAddRole(role))}
                  className={cn(
                    'px-2 py-0.5 rounded text-[11px] font-medium transition-colors border',
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                  )}
                >
                  {isSelected ? '✓ ' : '+ '}
                  {role}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Spouse & Family Information */}
      {isMarried && (
        <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#121520] space-y-3">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Family &amp; Spouse Details
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField form={form} name="spouseName" label="Spouse full name" />
            <TextField form={form} name="spouseContact" label="Spouse contact no." />
          </div>
        </div>
      )}

      <TextField form={form} name="address" label="Residential / Postal address" />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField form={form} name="website" label="Website" placeholder="https://" />
        <TextField form={form} name="socialMedia" label="Social media" placeholder="e.g. facebook.com/yourpage" />
      </div>

      {/* P4c-3: categories, challenges, services, communication and committee interests */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#121520] space-y-3.5">
        <p className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wide">Profile &amp; interests</p>
        <CheckboxGroup label="Entrepreneur categories" testId="entrepreneur-categories" options={ENTREPRENEUR_CATEGORIES}
          value={details.entrepreneurCategories} onChange={setDetail('entrepreneurCategories')} />
        <CheckboxGroup label="Business challenges" options={BUSINESS_CHALLENGES}
          value={details.businessChallenges} onChange={setDetail('businessChallenges')} />
        <CheckboxGroup label="Services required" options={SERVICES_REQUIRED}
          value={details.servicesRequired} onChange={setDetail('servicesRequired')} />
        <CheckboxGroup label="Committee interests" options={COMMITTEE_INTERESTS}
          value={details.committeeInterests} onChange={setDetail('committeeInterests')} />
        <div className="grid gap-3 sm:grid-cols-2">
          <PlainSelect label="Communication language" options={COMMUNICATION_LANGUAGES}
            value={details.communicationLanguage} onChange={setDetail('communicationLanguage')} />
          <PlainSelect label="Communication method" options={COMMUNICATION_METHODS}
            value={details.communicationMethod} onChange={setDetail('communicationMethod')} />
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* Isolated Document Storage (Member Picture, NIC, Passport)                */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#121520] space-y-3.5">
        <div className="flex items-center gap-2">
          <UploadCloud className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wide">
            Isolated Document Storage (Optional)
          </h4>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Upload member identification and photo into dedicated, separate storage columns. You can preview these anytime in the participant profile.
        </p>

        <div className="grid gap-3 sm:grid-cols-3">
          {/* Member Picture */}
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between space-y-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                <Camera className="h-3.5 w-3.5 text-blue-600" /> Member Picture
              </label>
              <input
                ref={pictureInputRef}
                type="file"
                accept={PHOTO_ACCEPT}
                aria-label="Member picture"
                onChange={handlePictureChange}
                className="text-[11px] text-slate-600 file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-xs file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer w-full"
              />
            </div>
            {picturePreview && (
              <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <img
                    src={picturePreview}
                    alt="Member Preview"
                    className="h-10 w-10 rounded-full object-cover border border-blue-400 shadow-xs cursor-pointer"
                    onClick={() => setPreviewDoc({
                      title: 'Member Official Photograph',
                      url: picturePreview,
                      participantName: form.getValues('displayName') || 'General Member Applicant',
                      identifier: form.getValues('nic') || 'PHOTO-PREVIEW',
                      type: 'image/jpeg',
                    })}
                  />
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Photo Attached
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewDoc({
                      title: 'Member Official Photograph',
                      url: picturePreview,
                      participantName: form.getValues('displayName') || 'General Member Applicant',
                      identifier: form.getValues('nic') || 'PHOTO-PREVIEW',
                      type: 'image/jpeg',
                    })}
                    className="text-[11px] text-blue-600 dark:text-sky-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                  >
                    <Eye className="h-3 w-3" /> Preview
                  </button>
                  <button
                    type="button"
                    onClick={handleRemovePicture}
                    className="text-[11px] text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                    title="Remove Photo"
                  >
                    <Trash2 className="h-3 w-3" /> Remove
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* NIC / ID Card Document */}
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between space-y-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                <FileCheck2 className="h-3.5 w-3.5 text-blue-600" /> NIC / ID Card Copy
              </label>
              <input
                ref={nicInputRef}
                type="file"
                aria-label="NIC / ID card copy"
                accept={DOCUMENT_ACCEPT}
                onChange={handleNicFileChange}
                className="text-[11px] text-slate-600 file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-xs file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer w-full"
              />
            </div>
            {nicFileName && (
              <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium truncate">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{nicFileName}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewDoc({
                      title: 'National Identity Card (NIC)',
                      url: form.getValues('nicDocumentUrl'),
                      participantName: form.getValues('displayName') || 'General Member Applicant',
                      identifier: form.getValues('nic') || 'NIC-PREVIEW',
                    })}
                    className="text-[11px] text-blue-600 dark:text-sky-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                  >
                    <Eye className="h-3 w-3" /> Preview
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveNic}
                    className="text-[11px] text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                    title="Remove NIC Document"
                  >
                    <Trash2 className="h-3 w-3" /> Remove
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Passport Document */}
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between space-y-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-blue-600" /> Passport Document
              </label>
              <input
                ref={passportInputRef}
                type="file"
                aria-label="Passport copy"
                accept={DOCUMENT_ACCEPT}
                onChange={handlePassportFileChange}
                className="text-[11px] text-slate-600 file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-xs file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer w-full"
              />
            </div>
            {passportFileName && (
              <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium truncate">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{passportFileName}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewDoc({
                      title: 'Passport Document',
                      url: form.getValues('passportDocumentUrl'),
                      participantName: form.getValues('displayName') || 'General Member Applicant',
                      identifier: form.getValues('nic') || 'PASSPORT-PREVIEW',
                    })}
                    className="text-[11px] text-blue-600 dark:text-sky-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                  >
                    <Eye className="h-3 w-3" /> Preview
                  </button>
                  <button
                    type="button"
                    onClick={handleRemovePassport}
                    className="text-[11px] text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                    title="Remove Passport Document"
                  >
                    <Trash2 className="h-3 w-3" /> Remove
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <LoadingButton type="submit" loading={mutation.isPending}>
          Register General Member
        </LoadingButton>
      </div>

      {/* In-Browser Document Preview Modal */}
      <DocumentPreviewModal
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        doc={previewDoc}
      />
    </form>
  );
}
