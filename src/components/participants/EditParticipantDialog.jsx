import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import { NomineeFields, RecordNoteFields } from './NomineeFields';
import { nomineeError, nomineeOf } from '@/lib/nominee';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useUpdateParticipant } from '@/hooks/useParticipants';
import { GeoFields } from '@/components/common/GeoFields';
import { restrictSriLankanNicInput, restrictSriLankanPhoneInput, validateSriLankanNIC, validateSriLankanPhone } from '@/lib/validation';
import {
  BUSINESS_CHALLENGES, COMMITTEE_INTERESTS, COMMUNICATION_LANGUAGES, COMMUNICATION_METHODS, ENTREPRENEUR_CATEGORIES,
  MAJOR_MARKETS, SERVICES_REQUIRED, cleanDetails,
} from '@/lib/clientForm';
import { LengthCounter } from '@/components/common/FormFields';
import { CheckboxGroup, PlainInput, PlainSelect } from '@/components/common/ClientFormControls';
import { RoleInterestField } from '@/components/roles/RoleInterest';
import DatePicker from '@/components/common/DatePicker';

export default function EditParticipantDialog({ participant }) {
  // ?edit=nominee or ?edit=personal opens the dialog (a missing checklist item links here).
  const [params, setParams] = useSearchParams();
  const requested = params.get('edit');
  const [opened, setOpened] = useState(false);
  const open = opened || Boolean(requested);
  const setOpen = (value) => {
    setOpened(value);
    if (!value && requested) {
      const next = new URLSearchParams(params);
      next.delete('edit');
      setParams(next, { replace: true });
    }
  };
  const mutation = useUpdateParticipant(participant.id, {
    onSuccess: () => setOpen(false),
  });
  const [nominee, setNominee] = useState(() => nomineeOf(participant.individualProfile));
  const member = participant.member;
  const [notes, setNotes] = useState(() => ({ additionalDetails: member?.additionalDetails ?? '', numberHistory: member?.numberHistory ?? '' }));

  const ind = participant.individualProfile;
  const org = participant.organisationProfile;
  const primaryBusiness = participant.businessProfiles?.find((b) => b.isPrimary) || participant.businessProfiles?.[0];

  const [formData, setFormData] = useState({
    displayName: participant.displayName || '',
    mobile: participant.mobile || '',
    whatsappOrViber: participant.whatsappOrViber || '',
    email: participant.email || '',
    district: participant.district || primaryBusiness?.district || 'Ratnapura',
    dsDivision: participant.dsDivision || primaryBusiness?.dsDivision || '',
    gnDivision: participant.gnDivision || primaryBusiness?.gnDivision || '',
    address: participant.address || '',
    // P4c-3
    telephone: participant.telephone || '',
    website: participant.website || '',
    socialMedia: participant.socialMedia || '',
    // Individual
    nic: ind?.nic || '',
    nameWithInitials: ind?.nameWithInitials || '',
    dateOfBirth: ind?.dateOfBirth ? String(ind.dateOfBirth).slice(0, 10) : '',
    title: ind?.title || '',
    gender: ind?.gender || '',
    maritalStatus: ind?.maritalStatus || '',
    spouseName: ind?.spouseName || '',
    spouseContact: ind?.spouseContact || '',
    // Organisation
    tradingName: org?.tradingName || '',
    tradeClassification: org?.tradeClassification || '',
  });

  // P5-0: the Phase 4c answers (profileDetails) are edited here too.
  const [details, setDetails] = useState(() => ({ ...(participant.profileDetails || {}) }));
  const setDetail = (key) => (value) => setDetails((d) => ({ ...d, [key]: value }));
  const isAssociation = participant.type === 'Association';

  const [validationError, setValidationError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    let finalValue = value;
    if (name === 'mobile' || name === 'whatsappOrViber' || name === 'spouseContact') {
      finalValue = restrictSriLankanPhoneInput(value);
    }
    if (validationError) setValidationError('');
    if (name === 'nic') finalValue = restrictSriLankanNicInput(value);
    setFormData((prev) => ({ ...prev, [name]: finalValue }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.mobile) {
      const v = validateSriLankanPhone(formData.mobile);
      if (!v.isValid) {
        setValidationError(`Mobile Number: ${v.message}`);
        return;
      }
    }
    if (formData.whatsappOrViber) {
      const v = validateSriLankanPhone(formData.whatsappOrViber);
      if (!v.isValid) {
        setValidationError(`WhatsApp/Viber: ${v.message}`);
        return;
      }
    }
    if (formData.spouseContact) {
      const v = validateSriLankanPhone(formData.spouseContact);
      if (!v.isValid) {
        setValidationError(`Spouse Contact: ${v.message}`);
        return;
      }
    }
    // The NIC is sent only when it was changed (old V number -> new 12-digit number), so older records still save.
    const nicChanged = Boolean(ind) && formData.nic !== (ind.nic || '');
    if (nicChanged) {
      const v = validateSriLankanNIC(formData.nic);
      if (!v.isValid) {
        setValidationError(v.message);
        return;
      }
    }
    const payload = { ...formData, profileDetails: cleanDetails(details) ?? null };
    if (!nicChanged) delete payload.nic;
    if (ind) {
      // Sent only when it was changed, so an older record without a nominee can still be edited.
      const before = nomineeOf(ind);
      if (Object.keys(before).some((k) => (nominee[k] ?? '') !== before[k])) {
        const problem = nomineeError(nominee, false);
        if (problem) {
          setValidationError(problem);
          return;
        }
        Object.assign(payload, nominee);
      }
    }
    if (member) {
      if (notes.additionalDetails !== (member.additionalDetails ?? '')) payload.additionalDetails = notes.additionalDetails;
      if (notes.numberHistory !== (member.numberHistory ?? '')) payload.numberHistory = notes.numberHistory;
    }
    if (!ind) {
      delete payload.nameWithInitials;
      delete payload.dateOfBirth;
    } else if (!payload.dateOfBirth) {
      payload.dateOfBirth = null;
    }
    mutation.mutate(payload);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8">
          <Pencil className="h-3.5 w-3.5" />
          Edit Profile
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">Edit Participant Details</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Display Name / Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                name="displayName"
                maxLength={200}
                required
                value={formData.displayName}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
              <LengthCounter id="edit-displayName-count" value={formData.displayName} max={200} />
            </div>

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
                maxLength={200}
                value={formData.email}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <GeoFields
              district={formData.district}
              dsDivision={formData.dsDivision}
              gnDivision={formData.gnDivision}
              onChange={(patch) => {
                if (validationError) setValidationError('');
                setFormData((prev) => ({ ...prev, ...patch }));
              }}
              testPrefix="edit-geo"
            />

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Official / Residential Address
              </label>
              <input
                type="text"
                name="address"
                maxLength={300}
                value={formData.address}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
              <LengthCounter id="edit-address-count" value={formData.address} max={300} />
            </div>

            <div>
              <label htmlFor="edit-telephone" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Telephone (land line)</label>
              <input id="edit-telephone" type="text" name="telephone" maxLength={30} value={formData.telephone} onChange={handleChange} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white" />
            </div>
            <div>
              <label htmlFor="edit-website" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Website</label>
              <input id="edit-website" type="text" name="website" maxLength={255} value={formData.website} onChange={handleChange} placeholder="https://" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white" />
            </div>
            <div>
              <label htmlFor="edit-socialMedia" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Social media</label>
              <input id="edit-socialMedia" type="text" name="socialMedia" maxLength={500} value={formData.socialMedia} onChange={handleChange} placeholder="e.g. facebook.com/yourpage" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white" />
            </div>
            {ind && (
              <>
                <div>
              <label htmlFor="edit-nic" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">NIC number</label>
              <input id="edit-nic" type="text" name="nic" maxLength={12} placeholder="912345678V or 199123405678" value={formData.nic} onChange={handleChange} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white" />
              <p className="mt-1 text-[11px] text-slate-500">A change (e.g. old V number to the 12-digit number) is kept in the change history.</p>
            </div>
                <div>
              <label htmlFor="edit-nameWithInitials" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Name with initials</label>
              <input id="edit-nameWithInitials" type="text" name="nameWithInitials" maxLength={150} value={formData.nameWithInitials} onChange={handleChange} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white" />
            </div>
            <div>
              <label htmlFor="edit-dateOfBirth" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Date of birth</label>
              <DatePicker id="edit-dateOfBirth" name="dateOfBirth" value={formData.dateOfBirth} onChange={handleChange} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white" />
            </div>
              </>
            )}
            {/* Individual specifics */}
            {ind && (
              <>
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
                    <option value="">Select status</option>
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Divorced">Divorced</option>
                    <option value="Widowed">Widowed</option>
                  </select>
                </div>

                {formData.maritalStatus === 'Married' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Spouse Name
                      </label>
                      <input
                        type="text"
                        name="spouseName"
                        maxLength={150}
                        value={formData.spouseName}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Spouse Contact
                      </label>
                      <input
                        type="text"
                        name="spouseContact"
                        maxLength={50}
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

            {/* Organisation specifics */}
            {org && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Trading Name / Brand
                  </label>
                  <input
                    type="text"
                    name="tradingName"
                    maxLength={200}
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

          {ind && <NomineeFields idPrefix="edit" value={nominee} onChange={(v) => { setValidationError(''); setNominee(v); }} />}
          {member && <RecordNoteFields idPrefix="edit" value={notes} onChange={setNotes} />}

          {/* P4c-3: categories, markets, interests and communication */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-3" data-testid="edit-profile-details">
            <p className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wide">Profile &amp; interests</p>
            <RoleInterestField value={details.interestedRoles} onChange={setDetail('interestedRoles')} />
            <CheckboxGroup label="Entrepreneur categories" options={ENTREPRENEUR_CATEGORIES}
              value={details.entrepreneurCategories} onChange={setDetail('entrepreneurCategories')} />
            {ind ? (
              <>
                <CheckboxGroup label="Business challenges" options={BUSINESS_CHALLENGES}
                  value={details.businessChallenges} onChange={setDetail('businessChallenges')} />
                <CheckboxGroup label="Services required" options={SERVICES_REQUIRED}
                  value={details.servicesRequired} onChange={setDetail('servicesRequired')} />
                <CheckboxGroup label="Committee interests" options={COMMITTEE_INTERESTS}
                  value={details.committeeInterests} onChange={setDetail('committeeInterests')} />
                <PlainSelect label="Communication method" options={COMMUNICATION_METHODS}
                  value={details.communicationMethod} onChange={setDetail('communicationMethod')} />
              </>
            ) : (
              <>
                {!isAssociation && (
                  <CheckboxGroup label="Major markets" options={MAJOR_MARKETS}
                    value={details.majorMarkets} onChange={setDetail('majorMarkets')} />
                )}
                {!isAssociation && details.majorMarkets?.includes('Export') && (
                  <PlainInput label="Export countries" value={details.exportCountries} onChange={setDetail('exportCountries')} />
                )}
                <PlainInput label="Expected benefits from the Chamber" value={details.expectedBenefits} onChange={setDetail('expectedBenefits')} />
              </>
            )}
            <PlainSelect label="Communication language" options={COMMUNICATION_LANGUAGES}
              value={details.communicationLanguage} onChange={setDetail('communicationLanguage')} />
          </div>

          {validationError && (
            <p className="text-xs font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/40 p-2.5 rounded-lg border border-rose-200 dark:border-rose-800">
              {validationError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <LoadingButton type="submit" size="sm" loading={mutation.isPending}>
              Save Changes
            </LoadingButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

