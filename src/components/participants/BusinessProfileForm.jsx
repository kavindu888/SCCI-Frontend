import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, FileText, Lock, Plus, Trash2, Unlock, UploadCloud, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { LoadingButton } from '@/components/common/LoadingButton';
import { SelectField, TextField } from '@/components/common/FormFields';
import CustomizableSelectField from '@/components/common/CustomizableSelectField';
import DocumentPreviewModal from '@/components/common/DocumentPreviewModal';
import { useZodForm } from '@/hooks/useZodForm';
import { useRegisterBusinessProfile } from '@/hooks/useParticipants';
import { useScaleThresholds } from '@/hooks/useAdminSettings';
import { SECTOR_GROUPS } from '@/lib/enums';
import { REGISTRATION_TYPES, SECTORS } from '@/lib/clientForm';
import { getDsDivisions, getGnDivisions } from '@/lib/geographyData';
import { omitEmpty } from '@/lib/formatters';
import { businessProfileSchema } from '@/schemas/businessProfile.schema';
import { DOCUMENT_ACCEPT, checkDocumentFile } from '@/lib/documentFiles';

function calculateEnterpriseScale(turnoverMillions, employeeCount, sectorGroup, thresholds) {
  const turnover = Number(turnoverMillions) || 0;
  const count = Number(employeeCount) || 0;
  if (turnover <= 0 && count <= 0) return null;

  const config = thresholds || {
    manufacturing: { extraLargeTurnover: 1500, extraLargeEmployees: 500, largeTurnover: 750, largeEmployees: 300, mediumTurnover: 250, mediumEmployees: 50 },
    service: { extraLargeTurnover: 1000, extraLargeEmployees: 300, largeTurnover: 500, largeEmployees: 200, mediumTurnover: 150, mediumEmployees: 30 },
    trading: { extraLargeTurnover: 1200, extraLargeEmployees: 200, largeTurnover: 600, largeEmployees: 100, mediumTurnover: 200, mediumEmployees: 25 },
  };

  const sector = (sectorGroup || 'service').trim().toLowerCase();
  let t;
  if (sector.includes('manufacturing') || sector.includes('industrial') || sector.includes('mining') || sector.includes('gem')) {
    t = config.manufacturing || config.Manufacturing;
  } else if (sector.includes('trade') || sector.includes('trading') || sector.includes('wholesale') || sector.includes('retail') || sector.includes('commerce')) {
    t = config.trading || config.Trading;
  } else {
    t = config.service || config.Service;
  }

  if (turnover >= (t?.extraLargeTurnover ?? 1500) || count >= (t?.extraLargeEmployees ?? 500)) return 'Extra Large';
  if (turnover >= (t?.largeTurnover ?? 750) || count >= (t?.largeEmployees ?? 300)) return 'Large';
  if (turnover >= (t?.mediumTurnover ?? 250) || count >= (t?.mediumEmployees ?? 50)) return 'Medium';
  if (turnover < 15 && count < 10) return 'Micro';
  return 'Small';
}

const EMPTY = {
  businessName: '', tradingName: '',
  businessRegistrationNo: '', registrationDate: '', registeredAddress: '', websiteUrl: '', sector: '', sectorGroup: '',
  applicantEquityPercent: '', annualTurnoverMillions: '', employeeCount: '', sizeCategory: '',
  isPrimary: true, isFuture: false, isFamilyBusiness: false, isManualScaleOverride: false,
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

const SABARAGAMUWA_DS_DIVISIONS = [
  'Ratnapura',
  'Pelmadulla',
  'Balangoda',
  'Kuruwita',
  'Eheliyagoda',
  'Kalawana',
  'Embilipitiya',
  'Kahawatta',
  'Godakawela',
  'Nivitigala',
  'Ayagama',
  'Kolonna',
  'Imbulpe',
  'Opanayaka',
  'Weligepola',
  'Kegalle',
  'Mawanella',
  'Warakapola',
  'Ruwanwella',
  'Dehiovita',
  'Deraniyagala',
  'Galigamuwa',
  'Aranayaka',
  'Yatiyantota',
  'Rambukkana',
  'Bulathkohupitiya',
  'Other / Outside Sabaragamuwa',
];

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export default function BusinessProfileForm({ participantId, initialValues = null, onSuccess }) {
  const form = useZodForm(businessProfileSchema, { ...EMPTY, ...(initialValues || {}) });
  const mutation = useRegisterBusinessProfile(participantId, { onSuccess });
  const today = new Date().toISOString().split('T')[0];

  const fileInputRef = useRef(null);
  const [brFile, setBrFile] = useState(null);
  const [brFileError, setBrFileError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);

  const [customSectors, setCustomSectors] = useState(() => {
    try {
      const stored = localStorage.getItem('scci_custom_sector_groups');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newSectorName, setNewSectorName] = useState('');
  const [newSectorError, setNewSectorError] = useState('');
  const [previousSector, setPreviousSector] = useState('');

  const dsDivision = form.watch('dsDivision');
  const turnover = form.watch('annualTurnoverMillions');
  const employees = form.watch('employeeCount');
  const sectorGroup = form.watch('sectorGroup');
  const isFuture = form.watch('isFuture');
  const isManualOverride = form.watch('isManualScaleOverride');

  const { data: scaleThresholds } = useScaleThresholds();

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
  const currentSector = form.watch('sector');
  const sectorChoices = currentSector && !SECTORS.includes(currentSector) ? [...SECTORS, currentSector] : SECTORS;

  const calculatedScale = useMemo(() => {
    return calculateEnterpriseScale(turnover, employees, sectorGroup, scaleThresholds);
  }, [turnover, employees, sectorGroup, scaleThresholds]);

  useEffect(() => {
    if (!isManualOverride) {
      form.setValue('sizeCategory', calculatedScale || '');
    }
  }, [calculatedScale, isManualOverride, form]);

  const scaleColorDot = useMemo(() => {
    switch (calculatedScale) {
      case 'Extra Large':
        return 'bg-purple-500 shadow-xs shadow-purple-500/50';
      case 'Large':
        return 'bg-blue-500 shadow-xs shadow-blue-500/50';
      case 'Medium':
        return 'bg-cyan-500 shadow-xs shadow-cyan-500/50';
      case 'Small':
        return 'bg-emerald-500 shadow-xs shadow-emerald-500/50';
      case 'Micro':
        return 'bg-amber-500 shadow-xs shadow-amber-500/50';
      default:
        return 'bg-slate-300 dark:bg-slate-600';
    }
  }, [calculatedScale]);

  const gnOptions = useMemo(() => getGnDivisions(dsDivision), [dsDivision]);

  useEffect(() => {
    if (dsDivision && gnOptions.length > 0) {
      const currentGn = form.getValues('gnDivision');
      if (currentGn && !gnOptions.includes(currentGn)) {
        form.setValue('gnDivision', '');
      }
    }
  }, [dsDivision, gnOptions, form]);

  // Combined options: base sector groups + any custom sector groups, with 'Other / Custom' at the bottom
  const sectorOptions = useMemo(() => {
    const baseList = SECTOR_GROUPS.filter((s) => s !== 'Other / Custom');
    const combined = Array.from(new Set([...baseList, ...customSectors]));
    return [...combined, 'Other / Custom'];
  }, [customSectors]);

  const handleSectorChange = (val) => {
    if (val === 'Other / Custom') {
      setPreviousSector(form.getValues('sectorGroup') || '');
      setIsAddModalOpen(true);
    }
  };

  const handleSaveCustomSector = () => {
    const trimmed = newSectorName.trim();
    if (!trimmed) {
      setNewSectorError('Please enter a sector group name');
      return;
    }
    if (trimmed.length < 2) {
      setNewSectorError('Sector name must be at least 2 characters');
      return;
    }

    const updated = Array.from(new Set([...customSectors, trimmed]));
    setCustomSectors(updated);
    try {
      localStorage.setItem('scci_custom_sector_groups', JSON.stringify(updated));
    } catch (_) { }

    form.setValue('sectorGroup', trimmed, { shouldValidate: true, shouldDirty: true });
    if (!form.getValues('sector')) {
      form.setValue('sector', trimmed);
    }

    setIsAddModalOpen(false);
    setNewSectorName('');
    setNewSectorError('');
  };

  const handleCancelModal = () => {
    setIsAddModalOpen(false);
    setNewSectorName('');
    setNewSectorError('');
    if (form.getValues('sectorGroup') === 'Other / Custom') {
      form.setValue('sectorGroup', previousSector || customSectors[0] || 'Manufacturing');
    }
  };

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
    if (!brFile && !values.isFuture) {
      setBrFileError('Upload the BR certificate of this business (PDF, PNG or JPG, up to 10 MB), or mark it as a proposed / future business venture.');
      return;
    }

    const payload = { ...values };
    if (!payload.sector && payload.sectorGroup && payload.sectorGroup !== 'Other / Custom') {
      payload.sector = payload.sectorGroup;
    }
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
          <TextField form={form} name="businessName" label="Business name / Enterprise legal name" placeholder="e.g. Apex Global Exports (Pvt) Ltd" required />
          <TextField form={form} name="tradingName" label="Display / Trading name (Optional)" placeholder="e.g. Apex Global" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            form={form}
            name="businessRegistrationNo"
            label="Business Registration (BR) Number"
            placeholder="e.g. PV 123456, W/Rat/2021"
            required={!isFuture}
          />
          <TextField form={form} name="registrationDate" label="Registration date (DD/MM/YYYY)" type="date" min="1900-01-01" max={today} />
          <TextField form={form} name="establishmentDate" label="Establishment / Commencement date (DD/MM/YYYY)" type="date" min="1900-01-01" max={today} />
          <TextField form={form} name="websiteUrl" label="Website URL" placeholder="https://example.com" />
          <SelectField form={form} name="sector" label="Sector / Line of business" options={sectorChoices} />
          <SelectField form={form} name="registrationType" label="Registration type" options={REGISTRATION_TYPES} />
          <TextField form={form} name="mainProducts" label="Main products / services" placeholder="e.g. Blue sapphires, cut and polished stones" />
          <SelectField
            form={form}
            name="sectorGroup"
            label="Sector group"
            options={sectorOptions}
            onValueChange={handleSectorChange}
            action={
              <button
                type="button"
                onClick={() => {
                  setPreviousSector(form.getValues('sectorGroup') || '');
                  setIsAddModalOpen(true);
                }}
                className="text-[11px] text-blue-600 hover:text-blue-500 dark:text-cyan-400 dark:hover:text-cyan-300 font-medium flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus className="h-3 w-3" /> Add Custom
              </button>
            }
          />
          <SelectField
            form={form}
            name="dsDivision"
            label="DS Division (Divisional Secretariat)"
            options={getDsDivisions()}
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
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                    <Lock className="h-3 w-3" /> Manual Override Locked
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-sky-300 border border-blue-200 dark:border-blue-800">
                    ⚡ Chamber Dynamic Scale
                  </span>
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
                  Manual scale overrides remain locked across administrative threshold recalculations until toggled off.
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/60 text-xs">
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${scaleColorDot}`} />
                  {calculatedScale ? `${calculatedScale} Enterprise` : 'Pending Turnover & Headcount'}
                </span>
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  {calculatedScale ? 'Auto-Calculated' : 'Awaiting Input'}
                </span>
              </div>
            )}
            <p className="text-[10px] text-slate-400 leading-tight">
              Auto-evaluated dynamically based on turnover, headcount &amp; sector group thresholds in Admin Settings.
            </p>
          </div>
        </div>

        <TextField form={form} name="registeredAddress" label="Registered / Factory / Office address" />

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
          Enterprise scale calculates dynamically based on annual turnover, employee headcount, and sector group thresholds configured in Admin Settings.
        </p>

        <div className="flex justify-end pt-1">
          <LoadingButton type="submit" loading={mutation.isPending}>
            Add Business Profile
          </LoadingButton>
        </div>
      </form>

      {/* Add & Manage Custom Sector Groups Modal Dialog */}
      <Dialog open={isAddModalOpen} onOpenChange={(open) => !open && handleCancelModal()}>
        <DialogContent className="sm:max-w-[480px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-2xl rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
              <Plus className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
              Manage Sector Groups
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
              Add a new business cluster or manage your custom sector groups.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                New Sector Group Name <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-2">
                <Input
                  value={newSectorName}
                  onChange={(e) => {
                    setNewSectorName(e.target.value);
                    if (newSectorError) setNewSectorError('');
                  }}
                  placeholder="e.g. Gem Lapidary & Mining, Eco-Tourism"
                  className="w-full text-sm rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSaveCustomSector();
                    }
                  }}
                />
                <Button
                  type="button"
                  onClick={handleSaveCustomSector}
                  className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold px-4 cursor-pointer"
                >
                  Save Sector
                </Button>
              </div>
              {newSectorError && (
                <p className="text-xs text-red-500 mt-1 font-medium">{newSectorError}</p>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* In-Browser Document Preview Modal */}
      <DocumentPreviewModal
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        doc={previewDoc}
      />
    </>
  );
}
