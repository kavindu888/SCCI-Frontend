import { todayIso } from '@/lib/dates';
import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, FileText, Lock, Unlock, UploadCloud, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LoadingButton } from '@/components/common/LoadingButton';
import { SelectField, TextField } from '@/components/common/FormFields';
import DocumentPreviewModal from '@/components/common/DocumentPreviewModal';
import { useZodForm } from '@/hooks/useZodForm';
import { BlacklistCheck } from '@/components/ratings/Blacklist';
import { useRegisterBusinessProfile } from '@/hooks/useParticipants';
import ScaleBadge from '@/components/common/ScaleBadge';
import { useCalculatedScale } from '@/hooks/useCalculatedScale';
import { useSectorOptions } from '@/hooks/useSectors';
import { REGISTRATION_TYPES } from '@/lib/clientForm';
import { BusinessGeoFields } from '@/components/common/GeoFields';
import { omitEmpty } from '@/lib/formatters';
import { businessProfileSchema } from '@/schemas/businessProfile.schema';
import { DOCUMENT_ACCEPT, checkDocumentFile } from '@/lib/documentFiles';
import { Chip } from '@/components/common/Chip';

const EMPTY = {
  businessName: '', tradingName: '',
  businessRegistrationNo: '', registrationDate: '', registeredAddress: '', websiteUrl: '', sector: '',
  applicantEquityPercent: '', annualTurnoverMillions: '', employeeCount: '', sizeCategory: '',
  isPrimary: true, isFuture: false, isFamilyBusiness: false, isManualScaleOverride: false, scaleOverrideReason: '',
  dsDivision: '', gnDivision: '', establishmentDate: '',
  registrationType: '', mainProducts: '', annualTurnover: '',
  employeesPermanentMale: '', employeesPermanentFemale: '', employeesTemporaryMale: '', employeesTemporaryFemale: '',
};

// P4c-3: permanent / temporary x male / female.
const EMPLOYEE_FIELDS = [
  ['employeesPermanentMale', 'Permanent male'],
  ['employeesPermanentFemale', 'Permanent female'],
  ['employeesTemporaryMale', 'Temporary male'],
  ['employeesTemporaryFemale', 'Temporary female'],
];

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export default function BusinessProfileForm({ participantId, initialValues = null, onSuccess, brOptional = false }) {
  const form = useZodForm(businessProfileSchema, { ...EMPTY, ...(initialValues || {}) });
  const mutation = useRegisterBusinessProfile(participantId, { onSuccess });
  const today = todayIso();

  const fileInputRef = useRef(null);
  const [brFile, setBrFile] = useState(null);
  const [brFileError, setBrFileError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);

  const dsDivision = form.watch('dsDivision');
  const turnover = form.watch('annualTurnoverMillions');
  const employees = form.watch('employeeCount');
  const isFuture = form.watch('isFuture');
  const isManualOverride = form.watch('isManualScaleOverride');


  // P4c-3: the total employees and the turnover in millions follow the detailed numbers (as the API does).
  const employeeParts = form.watch(EMPLOYEE_FIELDS.map(([key]) => key));
  const exactTurnover = form.watch('annualTurnover');
  const hasEmployeeParts = employeeParts.some((v) => v !== '' && v != null);
  const employeeTotal = employeeParts.reduce((sum, v) => sum + (Number(v) || 0), 0);
  useEffect(() => {
    if (hasEmployeeParts) form.setValue('employeeCount', String(employeeTotal));
  }, [hasEmployeeParts, employeeTotal, form]);
  useEffect(() => {
    if (exactTurnover !== '' && exactTurnover != null && !Number.isNaN(Number(exactTurnover))) {
      form.setValue('annualTurnoverMillions', String(Number(exactTurnover) / 1_000_000));
    }
  }, [exactTurnover, form]);
  const sectorChoices = useSectorOptions(form.watch('sector'));

  // The preview comes from the one scale engine (POST /api/scale/classify), the same as the saved value.
  const { tier: calculatedScale, explanation } = useCalculatedScale(turnover, employees);

  useEffect(() => {
    if (!isManualOverride) {
      form.setValue('sizeCategory', calculatedScale || '');
    }
  }, [calculatedScale, isManualOverride, form]);

  const handleFileSelect = (file) => {
    if (!file) return;
    // PDF, PNG or JPG up to 10 MB, the same rule as the API (P4c-1).
    const problem = checkDocumentFile(file, { what: 'The BR certificate' });
    if (problem) {
      setBrFile(null);
      setBrFileError(problem);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setBrFile({
        name: file.name,
        size: file.size,
        type: file.type,
        previewUrl: reader.result,
        dataUrl: reader.result,
      });
    };
    reader.readAsDataURL(file);
    setBrFileError('');
  };

  const handleFileDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer?.files;
    if (files && files[0]) {
      handleFileSelect(files[0]);
    }
  };

  const handleClearFile = () => {
    setBrFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const onSubmit = (values) => {
    // Every business needs its BR certificate; only a proposed / future venture may add it later (P4c-1).
    // P6b-1: optional for an existing (paper-file) member.
    if (!brFile && !values.isFuture && !brOptional) {
      setBrFileError('Upload the BR certificate of this business (PDF, PNG or JPG, up to 10 MB), or mark it as a proposed / future business venture.');
      return;
    }

    const payload = { ...values };
    if (!payload.isManualScaleOverride) { delete payload.sizeCategory; delete payload.scaleOverrideReason; }
    if (brFile) {
      payload.brDocumentUrl = brFile.dataUrl;
      payload.brDocumentName = brFile.name;
    }

    mutation.mutate(omitEmpty(payload));
  };

  return (
    <>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {/* Multi-business categorization flags */}
        <div className="flex flex-wrap items-center gap-4 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#121520] text-xs">
          <label className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              {...form.register('isPrimary')}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Primary Operating Business
          </label>
          <label className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              {...form.register('isFuture')}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Proposed / Future Business Venture
          </label>
          <label className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              {...form.register('isFamilyBusiness')}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Family Business Enterprise
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField form={form} name="businessName" maxLength={200} label="Business name / Enterprise legal name" placeholder="e.g. Apex Global Exports (Pvt) Ltd" required />
          <TextField form={form} name="tradingName" maxLength={200} label="Display / Trading name (Optional)" placeholder="e.g. Apex Global" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            form={form}
            name="businessRegistrationNo"
            label="Business Registration (BR) Number"
            placeholder="e.g. PV 123456, W/Rat/2021"
            required={!isFuture}
          />
          <div className="sm:col-span-2 empty:hidden">
            <BlacklistCheck regNo={form.watch('businessRegistrationNo')} participantId={participantId} onCancel={() => form.setValue('businessRegistrationNo', '')} />
          </div>
          <TextField form={form} name="registrationDate" label="Registration date" type="date" min="1900-01-01" max={today} />
          <TextField form={form} name="establishmentDate" label="Establishment / Commencement date" type="date" min="1900-01-01" max={today} />
          <TextField form={form} name="websiteUrl" maxLength={250} label="Website URL" placeholder="https://example.com" />
          <SelectField form={form} name="sector" label="Sector / Line of business" options={sectorChoices} />
          <SelectField form={form} name="registrationType" label="Registration type" options={REGISTRATION_TYPES} />
          <TextField form={form} name="mainProducts" maxLength={500} label="Main products / services" placeholder="e.g. Blue sapphires, cut and polished stones" />
          <BusinessGeoFields
            participantId={participantId}
            dsDivision={dsDivision}
            gnDivision={form.watch('gnDivision')}
            errors={{ dsDivision: form.formState.errors.dsDivision?.message, gnDivision: form.formState.errors.gnDivision?.message }}
            onChange={(patch) => Object.entries(patch).forEach(([k, v]) => form.setValue(k, v, { shouldValidate: true, shouldDirty: true }))}
          />
          <TextField form={form} name="applicantEquityPercent" label="Applicant equity / ownership (%)" type="number" step="0.01" min="0" max="100" placeholder="0 - 100" />
          <TextField form={form} name="annualTurnover" label="Annual turnover (exact amount, LKR)" type="number" step="0.01" min="0" placeholder="e.g. 12500000.00" />
          <div className="sm:col-span-2 grid grid-cols-2 sm:grid-cols-5 gap-3 items-end" data-testid="employee-counts">
            {EMPLOYEE_FIELDS.map(([key, label]) => (
              <TextField key={key} form={form} name={key} label={`Employees: ${label}`} type="number" step="1" min="0" placeholder="0" />
            ))}
            <div className="text-xs text-slate-600 dark:text-slate-400 pb-2" data-testid="employee-total">
              Total employees: <strong className="text-slate-900 dark:text-white">{hasEmployeeParts ? employeeTotal : (form.watch('employeeCount') || 0)}</strong>
            </div>
          </div>
          {/* Dynamic Auto-Calculated Enterprise Scale with Explicit Manual Override Lock */}
          <div className="space-y-1.5 sm:col-span-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Enterprise Scale / Classification
                </label>
                {isManualOverride ? (
                  <Chip tone="amber">
                    <Lock className="h-3 w-3" /> Manual
                  </Chip>
                ) : (
                  <Chip tone="blue">
                    Automatic
                  </Chip>
                )}
              </div>

              <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(isManualOverride)}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    form.setValue('isManualScaleOverride', checked);
                    if (!checked) {
                      form.setValue('sizeCategory', calculatedScale || '');
                    }
                  }}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold flex items-center gap-1">
                  {isManualOverride ? <Unlock className="h-3 w-3 text-amber-500" /> : <Lock className="h-3 w-3 text-slate-400" />}
                  Manual Override
                </span>
              </label>
            </div>

            {isManualOverride ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Select Locked Scale Category:
                  </label>
                  <select
                    value={form.watch('sizeCategory') || ''}
                    onChange={(e) => form.setValue('sizeCategory', e.target.value)}
                    className="w-full rounded-lg border border-amber-400 dark:border-amber-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white font-bold"
                  >
                    <option value="">Select Scale...</option>
                    <option value="Micro">Micro Enterprise</option>
                    <option value="Small">Small Enterprise</option>
                    <option value="Medium">Medium Enterprise</option>
                    <option value="Large">Large Enterprise</option>
                    <option value="Extra Large">Extra Large Enterprise</option>
                  </select>
                </div>
                <div className="flex items-center text-[10px] text-slate-500 dark:text-slate-400 bg-amber-50/50 dark:bg-amber-950/20 p-2 rounded-lg border border-amber-200/50 dark:border-amber-800/50">
                  A manual size is not changed by recalculations until it is switched off.
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Reason for the manual size <span className="text-rose-500">*</span>
                  </label>
                  <input
                    data-testid="scale-override-reason"
                    value={form.watch('scaleOverrideReason') || ''}
                    onChange={(e) => form.setValue('scaleOverrideReason', e.target.value)}
                    maxLength={500}
                    placeholder="Kept in the history with your name and the date"
                    className="w-full rounded-lg border border-amber-400 dark:border-amber-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            ) : (
              <ScaleBadge tier={calculatedScale} explanation={explanation} />
            )}
          </div>
        </div>

        <TextField form={form} name="registeredAddress" maxLength={300} label="Registered / Factory / Office address" />

        {/* Mandatory Business Registration (BR) Document Upload - Step 2 */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#121520] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UploadCloud className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
              <label className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Business Registration (BR) Certificate{' '}
                {isFuture
                  ? <span className="text-sky-600 dark:text-sky-400">(BR pending: may be added later for a future venture)</span>
                  : <span className="text-rose-500">* (Required)</span>}
              </label>
            </div>
            {brFile && (
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" /> Ready to submit
              </span>
            )}
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Official certificate of incorporation or provincial business registration certificate (PDF, PNG, JPG up to 10MB).
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept={DOCUMENT_ACCEPT}
            aria-label="BR certificate file"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                handleFileSelect(e.target.files[0]);
              }
            }}
          />

          {!brFile ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleFileDrop}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                'flex flex-col items-center justify-center p-5 border-2 border-dashed rounded-xl cursor-pointer transition-all',
                isDragging
                  ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/20'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/60 hover:border-blue-400'
              )}
            >
              <UploadCloud className="h-7 w-7 text-slate-400 mb-1.5" />
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300 text-center">
                Click or drag & drop the BR certificate document here
              </p>
              <span className="text-[10px] text-slate-400 mt-0.5">PDF, PNG or JPG, up to 10 MB</span>
            </div>
          ) : (
            <div className="flex items-center justify-between p-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-500/10">
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="p-2 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="overflow-hidden">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {brFile.name}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    {[brFile.type === 'application/pdf' ? 'PDF' : brFile.type === 'image/png' ? 'PNG' : 'JPG', formatBytes(brFile.size)].join(' · ')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewDoc({
                    title: 'Business Registration (BR) Certificate',
                    url: brFile.previewUrl,
                    participantName: form.getValues('businessName') || 'New Enterprise',
                    identifier: form.getValues('businessRegistrationNo') || 'BR-PREVIEW',
                    type: brFile.type,
                  })}
                  className="text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline flex items-center gap-1 cursor-pointer px-2 py-1 rounded-md hover:bg-blue-50 dark:hover:bg-blue-950/40"
                >
                  <Eye className="h-3.5 w-3.5" /> Preview
                </button>
                <button
                  type="button"
                  onClick={handleClearFile}
                  className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                  title="Remove attached document"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {brFileError && (
            <div role="alert" className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-medium">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{brFileError}</span>
            </div>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          The enterprise scale is calculated from the annual turnover and the number of employees, using the limits in Admin Settings.
        </p>

        <div className="flex justify-end pt-1">
          <LoadingButton type="submit" loading={mutation.isPending}>
            Add Business Profile
          </LoadingButton>
        </div>
      </form>

      {/* In-Browser Document Preview Modal */}
      <DocumentPreviewModal
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        doc={previewDoc}
      />
    </>
  );
}
