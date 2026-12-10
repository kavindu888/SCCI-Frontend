import { HandoverNotes, RecordHandover, TakenOverList } from '@/components/participants/BusinessHandovers';
import { useHandovers } from '@/hooks/useFamily';
import { Fragment, useState } from 'react';
import { ChevronDown, ChevronRight, Pencil, Trash2, Eye, Download, CheckCircle2, Lock, Unlock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { LoadingButton } from '@/components/common/LoadingButton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, StatusBadge } from '@/components/common/Common';
import { FormDialog } from '@/components/common/FormDialog';
import DocumentPreviewModal from '@/components/common/DocumentPreviewModal';
import { downloadDocument } from '@/lib/documentFiles';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useDeleteBusinessProfile, useUpdateBusinessProfile } from '@/hooks/useParticipants';
import { formatDateTime, humanize } from '@/lib/formatters';
import { SECTOR_GROUPS } from '@/lib/enums';
import { BusinessGeoFields } from '@/components/common/GeoFields';
import { PERMISSIONS } from '@/lib/permissions';
import BankAccountForm from './BankAccountForm';
import StatutoryComplianceForm from './StatutoryComplianceForm';
import { registrationValue } from '@/lib/codes';
import { askConfirm } from '@/components/common/AppDialog';
import { REGISTRATION_TYPES } from '@/lib/clientForm';
import { Chip } from '@/components/common/Chip';
import DatePicker from '@/components/common/DatePicker';

function EditBusinessDialog({ participantId, profile }) {
  const [open, setOpen] = useState(false);
  const updateMutation = useUpdateBusinessProfile(participantId, {
    onSuccess: () => setOpen(false),
  });

  const [formData, setFormData] = useState({
    businessName: profile.businessName || '',
    tradingName: profile.tradingName || '',
    businessRegistrationNo: profile.businessRegistrationNo || '',
    sector: profile.sector || '',
    sectorGroup: profile.sectorGroup || '',
    registeredAddress: profile.registeredAddress || '',
    mainProducts: profile.mainProducts || '',
    dsDivision: profile.dsDivision || '',
    gnDivision: profile.gnDivision || '',
    annualTurnoverMillions: profile.annualTurnoverMillions ?? '',
    employeeCount: profile.employeeCount ?? '',
    applicantEquityPercent: profile.applicantEquityPercent ?? '',
    registrationDate: profile.registrationDate ? String(profile.registrationDate).split('T')[0] : '',
    establishmentDate: profile.establishmentDate ? String(profile.establishmentDate).split('T')[0] : '',
    websiteUrl: profile.websiteUrl || '',
    isPrimary: profile.isPrimary ?? true,
    isFamilyBusiness: profile.isFamilyBusiness ?? false,
    sizeCategory: profile.sizeCategory || '',
    isManualScaleOverride: profile.isManualScaleOverride ?? false,
    scaleOverrideReason: profile.scaleOverrideReason || '',
    registrationType: profile.registrationType || '',
    employeesPermanentMale: profile.employeesPermanentMale ?? '',
    employeesPermanentFemale: profile.employeesPermanentFemale ?? '',
    employeesTemporaryMale: profile.employeesTemporaryMale ?? '',
    employeesTemporaryFemale: profile.employeesTemporaryFemale ?? '',
    annualTurnover: profile.annualTurnover ?? '',
  });
  const [numberError, setNumberError] = useState('');
  const splitKeys = ['employeesPermanentMale', 'employeesPermanentFemale', 'employeesTemporaryMale', 'employeesTemporaryFemale'];
  const splitFilled = splitKeys.some((k) => formData[k] !== '');
  const splitTotal = splitKeys.reduce((n, k) => n + (Number(formData[k]) || 0), 0);
  const exactTurnover = formData.annualTurnover !== '';

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => {
      const next = {
        ...prev,
        [name]: type === 'checkbox' ? checked : value,
      };
      return next;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // The same checks as the registration form: whole numbers of people, no negative amount.
    const bad = splitKeys.find((k) => formData[k] !== '' && (!Number.isInteger(Number(formData[k])) || Number(formData[k]) < 0));
    if (bad) return setNumberError('Employee numbers must be whole numbers, zero or more.');
    if (exactTurnover && Number(formData.annualTurnover) < 0) return setNumberError('The annual turnover cannot be negative.');
    setNumberError('');
    updateMutation.mutate({
      businessProfileId: profile.id,
      ...formData,
      annualTurnoverMillions: exactTurnover ? Number(formData.annualTurnover) / 1_000_000 : formData.annualTurnoverMillions === '' ? null : Number(formData.annualTurnoverMillions),
      employeeCount: splitFilled ? splitTotal : formData.employeeCount === '' ? null : Number(formData.employeeCount),
      registrationType: formData.registrationType || null,
      ...Object.fromEntries(splitKeys.map((k) => [k, formData[k] === '' ? null : Number(formData[k])])),
      annualTurnover: exactTurnover ? Number(formData.annualTurnover) : null,
      applicantEquityPercent: formData.applicantEquityPercent === '' ? null : Number(formData.applicantEquityPercent),
      registrationDate: formData.registrationDate || null,
      establishmentDate: formData.establishmentDate || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-blue-600 hover:text-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
          title="Edit business details"
        >
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">
            Edit Business Profile: {profile.businessName || profile.tradingName}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Business Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                name="businessName"
                required
                value={formData.businessName}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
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
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Registration No (BR No)
              </label>
              <input
                type="text"
                name="businessRegistrationNo"
                value={formData.businessRegistrationNo}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Sector / Industry
              </label>
              <input
                type="text"
                name="sector"
                value={formData.sector}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Sector Group
              </label>
              <select
                name="sectorGroup"
                value={formData.sectorGroup}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              >
                {/* Same list as the registration form; a custom group saved earlier stays selectable. */}
                <option value="">Select sector group...</option>
                {[...new Set([...SECTOR_GROUPS.filter((g) => g !== 'Other / Custom'), ...(profile.sectorGroup ? [profile.sectorGroup] : [])])].map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Annual Turnover (LKR Millions)
              </label>
              <input
                type="number"
                step="0.01"
                name="annualTurnoverMillions"
                value={exactTurnover ? Number(formData.annualTurnover) / 1_000_000 : formData.annualTurnoverMillions}
                readOnly={exactTurnover}
                title={exactTurnover ? 'Calculated from the exact annual turnover below' : undefined}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Employee Count
              </label>
              <input
                type="number"
                name="employeeCount"
                value={splitFilled ? splitTotal : formData.employeeCount}
                readOnly={splitFilled}
                title={splitFilled ? 'The total of the four numbers below' : undefined}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="biz-edit-registrationType" className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Registration type</label>
              <select id="biz-edit-registrationType" name="registrationType" value={formData.registrationType} onChange={handleChange} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white">
                <option value="">Select...</option>
                {REGISTRATION_TYPES.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="biz-edit-annualTurnover" className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Annual turnover, exact amount (LKR)</label>
              <input id="biz-edit-annualTurnover" type="number" step="0.01" min="0" name="annualTurnover" value={formData.annualTurnover} onChange={handleChange} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white" />
            </div>

            <fieldset className="sm:col-span-2 grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="biz-edit-employees">
              <legend className="mb-1 font-semibold text-slate-700 dark:text-slate-300">Employees (permanent / temporary, male / female)</legend>
              {[['employeesPermanentMale', 'Permanent male'], ['employeesPermanentFemale', 'Permanent female'], ['employeesTemporaryMale', 'Temporary male'], ['employeesTemporaryFemale', 'Temporary female']].map(([k, label]) => (
                <div key={k}>
                  <label htmlFor={'biz-edit-' + k} className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">{label}</label>
                  <input id={'biz-edit-' + k} type="number" min="0" step="1" name={k} value={formData[k]} onChange={handleChange} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white" />
                </div>
              ))}
            </fieldset>
            {numberError && <p role="alert" className="sm:col-span-2 text-xs font-semibold text-rose-600">{numberError}</p>}

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Applicant Equity (%)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                name="applicantEquityPercent"
                value={formData.applicantEquityPercent}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Registration Date
              </label>
              <DatePicker
                name="registrationDate"
                value={formData.registrationDate}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Establishment Date
              </label>
              <DatePicker
                name="establishmentDate"
                value={formData.establishmentDate}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Registered Address
              </label>
              <input
                type="text"
                name="registeredAddress"
                value={formData.registeredAddress}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Main products / services
              </label>
              <input
                type="text"
                name="mainProducts"
                value={formData.mainProducts}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <BusinessGeoFields
              participantId={participantId}
              dsDivision={formData.dsDivision}
              gnDivision={formData.gnDivision}
              onChange={(patch) => setFormData((prev) => ({ ...prev, ...patch }))}
              testPrefix="biz-edit-geo"
            />

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Website URL
              </label>
              <input
                type="text"
                name="websiteUrl"
                value={formData.websiteUrl}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div className="sm:col-span-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 space-y-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    name="isManualScaleOverride"
                    checked={formData.isManualScaleOverride}
                    onChange={handleChange}
                    className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                  />
                  <span className="flex items-center gap-1 font-semibold text-xs text-slate-800 dark:text-slate-200">
                    {formData.isManualScaleOverride ? <Lock className="h-3 w-3 text-amber-500" /> : <Unlock className="h-3 w-3 text-slate-400" />}
                    Set the size by hand (Manual)
                  </span>
                </label>
                {formData.isManualScaleOverride && (
                  <Chip tone="amber">
                    Manual: not changed by recalculation
                  </Chip>
                )}
              </div>

              {formData.isManualScaleOverride && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Select Locked Scale:
                  </label>
                  <select
                    name="sizeCategory"
                    value={formData.sizeCategory}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-amber-400 dark:border-amber-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white font-bold"
                  >
                    <option value="">Select Scale...</option>
                    <option value="Micro">Micro</option>
                    <option value="Small">Small</option>
                    <option value="Medium">Medium</option>
                    <option value="Large">Large</option>
                    <option value="Extra Large">Extra Large</option>
                  </select>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mt-2 mb-1">
                    Reason for the manual size <span className="text-rose-500">*</span>
                  </label>
                  <input
                    name="scaleOverrideReason"
                    data-testid="scale-override-reason"
                    value={formData.scaleOverrideReason}
                    onChange={handleChange}
                    maxLength={500}
                    placeholder="Kept in the history with your name and the date"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                  />
                  {profile.isManualScaleOverride && profile.scaleOverrideBy && (
                    <p className="mt-1 text-[10px] text-slate-500">
                      Set by {profile.scaleOverrideBy}{profile.scaleOverrideAt ? ` on ${formatDateTime(profile.scaleOverrideAt)}` : ''}.
                    </p>
                  )}
                </div>
              )}
              {!formData.isManualScaleOverride && (
                <p className="text-[10px] text-slate-500">
                  Automatic: the size is calculated from the turnover, the employees and the sector with the rules in Admin Settings &gt; Enterprise Scale.
                </p>
              )}
            </div>

            <div className="sm:col-span-2 flex items-center gap-4 pt-1">
              <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  name="isPrimary"
                  checked={formData.isPrimary}
                  onChange={handleChange}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Primary Business</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  name="isFamilyBusiness"
                  checked={formData.isFamilyBusiness}
                  onChange={handleChange}
                  className="rounded border-slate-300 text-cyan-600"
                />
                <span>Family Enterprise Inherited / 2nd Gen</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <LoadingButton type="submit" loading={updateMutation.isPending} className="bg-blue-600 text-white">
              Save Changes
            </LoadingButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ProfileDetails({ participantId, profile, onPreviewDoc }) {
  const { can } = useCurrentUser();
  // QA2: everything entered at registration is shown (the address and the main products were saved but never displayed).
  const employees = [
    ['Permanent male', profile.employeesPermanentMale], ['Permanent female', profile.employeesPermanentFemale],
    ['Temporary male', profile.employeesTemporaryMale], ['Temporary female', profile.employeesTemporaryFemale],
  ].filter(([, n]) => n != null);
  const facts = [
    ['Registered / Factory / Office address', profile.registeredAddress],
    ['Main products / services', profile.mainProducts],
    ['Registration type', profile.registrationType ? humanize(profile.registrationType) : null],
    ['Employees', employees.length ? employees.map(([l, n]) => `${l} ${n}`).join(', ') : null],
    ['Annual turnover (exact)', profile.annualTurnover != null ? Number(profile.annualTurnover).toLocaleString('en-LK') : null],
  ].filter(([, v]) => v != null && v !== '');
  return (
    <div className="grid gap-6 bg-slate-50 dark:bg-slate-900/60 p-4 md:grid-cols-2 text-slate-800 dark:text-slate-200 border-t border-slate-100 dark:border-slate-800">
      {facts.length > 0 && (
        <section className="md:col-span-2" data-testid="business-facts">
          <h4 className="mb-2 text-sm font-semibold">Business details</h4>
          <dl className="grid gap-x-6 gap-y-1.5 text-xs sm:grid-cols-2">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="inline font-medium text-slate-500">{label}: </dt>
                <dd className="inline font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-sm font-semibold">Bank accounts</h4>
          {can(PERMISSIONS.BusinessProfile.AddBankAccount) && (
            <FormDialog title="Add bank account" trigger={<Button size="sm" variant="outline">Add</Button>}>
              {(close) => <BankAccountForm participantId={participantId} businessProfileId={profile.id} onSuccess={close} />}
            </FormDialog>
          )}
        </div>
        {profile.bankAccounts?.length ? (
          <ul className="space-y-1 text-sm">
            {profile.bankAccounts.map((b) => (
              <li key={b.id}>
                {b.bankName}
                {b.branch ? ` - ${b.branch}` : ''}
                {b.accountType ? ` (${b.accountType})` : ''}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No bank accounts recorded.</p>
        )}
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-sm font-semibold">Statutory compliance</h4>
          {can(PERMISSIONS.BusinessProfile.RecordCompliance) && (
            <FormDialog title="Record statutory compliance" trigger={<Button size="sm" variant="outline">Add</Button>}>
              {(close) => (
                <StatutoryComplianceForm participantId={participantId} businessProfileId={profile.id} onSuccess={close} />
              )}
            </FormDialog>
          )}
        </div>
        {profile.statutoryCompliances?.length ? (
          <ul className="space-y-1 text-sm">
            {profile.statutoryCompliances.map((c) => (
              <li key={c.id}>
                {humanize(c.responsibilityType)}
                {c.paidUpToYear ? ` - paid up to ${c.paidUpToMonth ?? '?'}/${c.paidUpToYear}` : ''}
                {c.details ? ` - ${c.details}` : ''}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No compliance records.</p>
        )}
      </section>

      {(profile.websiteUrl || profile.brDocumentUrl) && (
        <section className="md:col-span-2 pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-4 text-xs">
          {profile.websiteUrl && (
            <div>
              <span className="text-slate-500 font-medium">Website: </span>
              <a
                href={profile.websiteUrl.startsWith('http') ? profile.websiteUrl : `https://${profile.websiteUrl}`}
                target="_blank"
                rel="noreferrer"
                className="text-blue-600 hover:underline"
              >
                {profile.websiteUrl}
              </a>
            </div>
          )}
          {profile.brDocumentUrl && (
            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-medium">BR Certificate: </span>
              <Chip tone="green">
                <CheckCircle2 className="h-3 w-3" /> Attached
              </Chip>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() =>
                  onPreviewDoc?.({
                    title: `Business Registration (BR) - ${profile.businessName}`,
                    url: profile.brDocumentUrl,
                    participantName: profile.businessName,
                    identifier: profile.businessRegistrationNo || 'BR-RECORD',
                    type: profile.brDocumentUrl.startsWith('data:application/pdf') ? 'application/pdf' : 'image/png',
                  })
                }
                className="h-6 text-xs text-blue-600 dark:text-cyan-400 hover:underline gap-1 p-1 cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" /> Preview
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() =>
                  downloadDocument({
                    title: `BR_${profile.businessName.replace(/\s+/g, '_')}`,
                    url: profile.brDocumentUrl,
                    participantName: profile.businessName,
                    identifier: profile.businessRegistrationNo || 'BR-RECORD',
                  })
                }
                className="h-6 text-xs text-emerald-600 dark:text-emerald-400 hover:underline gap-1 p-1 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Download
              </Button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default function BusinessProfileList({ participantId, profiles }) {
  const [expanded, setExpanded] = useState(() => new Set());
  const [previewDoc, setPreviewDoc] = useState(null);
  const deleteMutation = useDeleteBusinessProfile(participantId);
  const { data: handovers = [] } = useHandovers(participantId); // P8-4

  const toggle = (id) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const takenOver = handovers.filter((h) => h.direction === 'TakenOver');

  if (!profiles?.length) {
    return (
      <>
        <TakenOverList rows={takenOver} />
        <EmptyState title="No businesses yet" description="Add the enterprises this participant operates." />
      </>
    );
  }

  return (
    <>
      <TakenOverList rows={takenOver} />
      <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10" />
          <TableHead>Business / Enterprise</TableHead>
          <TableHead>Registration no.</TableHead>
          <TableHead>Sector / Group</TableHead>
          <TableHead>Size</TableHead>
          <TableHead className="text-right">Turnover (LKR m)</TableHead>
          <TableHead className="text-right">Employees</TableHead>
          <TableHead className="w-24 text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {profiles.map((p) => (
          <Fragment key={p.id}>
            <TableRow>
              <TableCell>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={expanded.has(p.id) ? 'Collapse' : 'Expand'}
                  onClick={() => toggle(p.id)}
                >
                  {expanded.has(p.id) ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </Button>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {p.businessName || p.tradingName || 'Business Enterprise'}
                  </span>
                  {p.isFamilyBusiness && (
                    <Chip tone="cyan">
                      Family Enterprise
                    </Chip>
                  )}
                </div>
                <HandoverNotes participantId={participantId} rows={handovers.filter((h) => h.direction === 'HandedOver' && h.businessProfileId === p.id)} />
                {p.tradingName && p.tradingName !== p.businessName && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Trading as: {p.tradingName}
                  </div>
                )}
              </TableCell>
              <TableCell className="font-mono text-xs">
                <div>{registrationValue(p.businessRegistrationNo)}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{p.scciCode || '—'}</div>
              </TableCell>
              <TableCell>
                <div className="font-medium text-slate-900 dark:text-slate-100">
                  {p.sector || p.sectorGroup || '-'}
                </div>
                {p.sector && p.sectorGroup && p.sector !== p.sectorGroup && (
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-normal">
                    {p.sectorGroup}
                  </div>
                )}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1.5 flex-wrap" data-testid="business-size">
                  {p.sizeCategory ? <StatusBadge status={p.sizeCategory} /> : (
                    <span className="text-[11px] text-slate-500" title="Enter both the annual turnover and the number of employees">Not enough data</span>
                  )}
                  {p.isManualScaleOverride && (
                    <span
                      data-testid="size-manual"
                      title={`Manual size. Set by ${p.scaleOverrideBy || 'an administrator'}${p.scaleOverrideAt ? ` on ${formatDateTime(p.scaleOverrideAt)}` : ''}. Reason: ${p.scaleOverrideReason || 'not recorded'}`}
                      className="inline-flex items-center gap-0.5 rounded bg-amber-100 dark:bg-amber-950/40 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300"
                    >
                      <Lock className="h-3 w-3" /> Manual
                    </span>
                  )}
                </div>
                {p.isManualScaleOverride && (
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {p.scaleOverrideBy ? `${p.scaleOverrideBy}` : ''}{p.scaleOverrideAt ? `, ${formatDateTime(p.scaleOverrideAt)}` : ''}{p.scaleOverrideReason ? `: ${p.scaleOverrideReason}` : ''}
                  </div>
                )}
              </TableCell>
              <TableCell className="text-right">{p.annualTurnoverMillions ?? '-'}</TableCell>
              <TableCell className="text-right">{p.employeeCount ?? '-'}</TableCell>
              <TableCell className="text-right whitespace-nowrap space-x-1">
                <EditBusinessDialog participantId={participantId} profile={p} />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  onClick={async () => {
                    if (await askConfirm(`Delete business profile "${p.businessName || p.businessRegistrationNo || 'Selected business'}"?`)) {
                      deleteMutation.mutate(p.id);
                    }
                  }}
                  disabled={deleteMutation.isPending}
                  title="Delete business"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </TableCell>
            </TableRow>
            {expanded.has(p.id) && (
              <TableRow>
                <TableCell colSpan={8} className="p-0">
                  <ProfileDetails
                    participantId={participantId}
                    profile={p}
                    onPreviewDoc={setPreviewDoc}
                  />
                  <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-4 py-3">
                    <RecordHandover participantId={participantId} businessId={p.id} />
                  </div>
                </TableCell>
              </TableRow>
            )}
          </Fragment>
        ))}
      </TableBody>
    </Table>

    <DocumentPreviewModal
      isOpen={Boolean(previewDoc)}
      onClose={() => setPreviewDoc(null)}
      doc={previewDoc}
    />
  </>
  );
}
