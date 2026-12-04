import { useState, useMemo } from 'react';
import { Pencil, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useUpdateParticipant } from '@/hooks/useParticipants';
import { SRI_LANKA_DISTRICTS } from '@/lib/enums';
import { getDsDivisions, getGnDivisions } from '@/lib/geographyData';
import { restrictSriLankanPhoneInput, validateSriLankanPhone } from '@/lib/validation';

export default function EditParticipantDialog({ participant }) {
  const [open, setOpen] = useState(false);
  const mutation = useUpdateParticipant(participant.id, {
    onSuccess: () => setOpen(false),
  });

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
    // Individual
    title: ind?.title || '',
    gender: ind?.gender || '',
    maritalStatus: ind?.maritalStatus || '',
    spouseName: ind?.spouseName || '',
    spouseContact: ind?.spouseContact || '',
    // Organisation
    tradingName: org?.tradingName || '',
    tradeClassification: org?.tradeClassification || '',
  });

  const dsOptions = useMemo(() => getDsDivisions(formData.district), [formData.district]);
  const gnOptions = useMemo(() => getGnDivisions(formData.dsDivision), [formData.dsDivision]);

  const [validationError, setValidationError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    let finalValue = value;
    if (name === 'mobile' || name === 'whatsappOrViber' || name === 'spouseContact') {
      finalValue = restrictSriLankanPhoneInput(value);
    }
    if (validationError) setValidationError('');
    if (name === 'district') {
      setFormData((prev) => ({ ...prev, district: value, dsDivision: '', gnDivision: '' }));
      return;
    }
    if (name === 'dsDivision') {
      setFormData((prev) => ({ ...prev, dsDivision: value, gnDivision: '' }));
      return;
    }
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
    mutation.mutate(formData);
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
                required
                value={formData.displayName}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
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
                Email Address <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                name="email"
                required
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
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value="">Select District</option>
                {SRI_LANKA_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                DS Division
              </label>
              <select
                name="dsDivision"
                value={formData.dsDivision}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value="">Select DS Division</option>
                {dsOptions.map((ds) => (
                  <option key={ds} value={ds}>
                    {ds}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                GN Division (Grama Niladhari Vasama)
              </label>
              <input
                type="text"
                name="gnDivision"
                list="edit-gn-division-options"
                placeholder={formData.dsDivision ? 'Select or type GN Division...' : 'Select DS Division first...'}
                value={formData.gnDivision}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
              <datalist id="edit-gn-division-options">
                {gnOptions.map((gn) => (
                  <option key={gn} value={gn} />
                ))}
              </datalist>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Official / Residential Address
              </label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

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

