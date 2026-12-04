import { useRef, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Download,
  Eye,
  File,
  FileCheck,
  FileText,
  Image as ImageIcon,
  Pencil,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
  Zap,
} from 'lucide-react';
import { Controller } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/common/Common';
import { SelectField } from '@/components/common/FormFields';
import { LoadingButton } from '@/components/common/LoadingButton';
import DocumentPreviewModal from '@/components/common/DocumentPreviewModal';
import { useQueryClient } from '@tanstack/react-query';
import * as applicationsApi from '@/api/membershipApplications.api';
import * as participantsApi from '@/api/participants.api';
import { useZodForm } from '@/hooks/useZodForm';
import { useAttachDocument, useDeleteDocument } from '@/hooks/useMembershipApplications';
import { DOCUMENT_TYPES } from '@/lib/enums';
import { humanize, omitEmpty } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { attachDocumentSchema } from '@/schemas/misc.schema';
import { apiErrorMessage } from '@/api/client';
import { DOCUMENT_ACCEPT, checkDocumentFile } from '@/lib/documentFiles';

export const DOCUMENT_TYPE_LABELS = {
  AuditedFinancials: 'Audited Financial Statements (Last 2–3 Years)',
  TaxReceipt: 'Tax Clearance / VAT / TIN Payment Receipt',
  ProposerEndorsement: 'Proposer / Seconder Recommendation Letter',
  BoardResolution: 'Board Resolution for Chamber Membership',
  ArticlesOfAssociation: 'Articles of Association (Form 1 / Form 20)',
  BusinessRegistration: 'Business Registration Certificate (BR)',
  NationalIdentityCard: 'National Identity Card (NIC)',
  Passport: 'Passport Copy (Director / Proprietor)',
  MemberPhoto: 'Official Executive Photo',
  EpfEtfForm: 'EPF / ETF Compliance Form',
  VatPaymentForm: 'VAT Payment Certificate / Form',
  NbtPaymentForm: 'NBT Payment Certificate / Form',
  BankStatement: 'Bank Statements (Last 6 Months)',
  Other: 'Other Supplementary Governance Document',
};

// A mandatory document counts as attached only once it has a fileReference
// (same rule as submit() in membershipApplication.service.js, BR-024).
export const missingMandatoryDocuments = (application) =>
  (application.supportingDocuments ?? []).filter((d) => d.isMandatory && !d.fileReference);

function formatBytes(bytes, decimals = 1) {
  if (!bytes) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export function downloadDocument(doc) {
  if (!doc) return;
  const url = doc.url || doc.previewUrl || doc.fileData || doc.documentUrl || doc.fileReference || '';
  const title = doc.title || 'Official_Document';
  const participantName = doc.participantName || 'SCCI_Entity';
  const identifier = doc.identifier || 'DOC';
  const refName = (doc.fileReference || doc.name || '').toLowerCase();

  if (url.startsWith('data:')) {
    try {
      const parts = url.split(',');
      const mime = parts[0].match(/:(.*?);/)?.[1] || 'application/octet-stream';
      const bstr = atob(parts[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      const blob = new Blob([u8arr], { type: mime });
      const dlUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = dlUrl;
      let ext = '.png';
      if (mime.includes('pdf') || /\.pdf$/i.test(refName)) ext = '.pdf';
      else if (mime.includes('jpeg') || mime.includes('jpg') || /\.(jpe?g)$/i.test(refName)) ext = '.jpg';
      else if (mime.includes('webp') || /\.webp$/i.test(refName)) ext = '.webp';
      a.download = `${title.replace(/\s+/g, '_')}${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(dlUrl), 1000);
      return;
    } catch (e) {
      console.error('Failed to convert data URL to blob:', e);
    }
  }

  if (url.startsWith('blob:') || url.startsWith('http://') || url.startsWith('https://')) {
    const a = document.createElement('a');
    a.href = url;
    let ext = '.png';
    if (url.startsWith('data:application/pdf') || /\.pdf$/i.test(url) || /\.pdf$/i.test(refName)) ext = '.pdf';
    else if (url.startsWith('data:image/jpeg') || /\.(jpe?g)$/i.test(url) || /\.(jpe?g)$/i.test(refName)) ext = '.jpg';
    else if (url.startsWith('data:image/webp') || /\.webp$/i.test(url) || /\.webp$/i.test(refName)) ext = '.webp';
    a.download = `${title.replace(/\s+/g, '_')}${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  const content = `SABARAGAMUWA CHAMBER OF COMMERCE AND INDUSTRY (SCCI)
DOCUMENT RECORD: ${title}
File Reference: ${url}
Entity / Applicant: ${participantName}
Identifier: ${identifier}
Status: Stored in Chamber Archives`;
  const blob = new Blob([content], { type: 'text/plain' });
  const dlUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = dlUrl;
  a.download = url.includes('.') ? url : `${title.replace(/\s+/g, '_')}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(dlUrl), 1000);
}

function DocumentStatus({ doc }) {
  if (doc.fileReference) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 px-2.5 py-1 rounded-full">
        <Check className="h-3.5 w-3.5" aria-hidden /> Attached
      </span>
    );
  }
  return doc.isMandatory ? (
    <Badge variant="outline" className="border-red-500/30 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-300 font-medium">
      Required
    </Badge>
  ) : (
    <Badge variant="outline" className="border-slate-200 dark:border-white/10 text-slate-500">
      Optional
    </Badge>
  );
}

// Real state of a core document (P4b-9). Before, both cards always showed a green tick, even with nothing on file.
function CoreStatus({ attached, required, label, testId }) {
  return attached ? (
    <span
      data-testid={testId}
      className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/80"
    >
      <CheckCircle2 className="h-3 w-3" /> {label} attached
    </span>
  ) : (
    <span
      data-testid={testId}
      className={cn(
        'inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border',
        required
          ? 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700/70'
          : 'text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700',
      )}
    >
      <AlertCircle className="h-3 w-3" /> {required ? `${label} missing` : `No ${label} on file`}
    </span>
  );
}

// State of one required-document slot from the API (P4c-1).
function SlotStatus({ state }) {
  const styles = {
    Attached: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/80',
    Missing: 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700/70',
    Pending: 'text-sky-800 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 border-sky-300 dark:border-sky-700/70',
  };
  return (
    <span data-testid="slot-state" className={cn('inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border', styles[state])}>
      {state === 'Attached' ? <CheckCircle2 className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
      {state === 'Pending' ? 'BR pending (future venture)' : state}
    </span>
  );
}

function inferDocType(filename) {
  const lower = filename.toLowerCase();
  if (/proposer|seconder|recommendation|endorse/i.test(lower)) return 'ProposerEndorsement';
  if (/audit|financial|balance_sheet|p&l/i.test(lower)) return 'AuditedFinancials';
  if (/tax|tin|vat|receipt/i.test(lower)) return 'TaxReceipt';
  if (/resolution|board_resolution|minute/i.test(lower)) return 'BoardResolution';
  if (/article|aoa|form1|form20/i.test(lower)) return 'ArticlesOfAssociation';
  if (/br|business|registration/i.test(lower)) return 'BusinessRegistration';
  if (/nic|national|id_card|identity/i.test(lower)) return 'NationalIdentityCard';
  if (/passport/i.test(lower)) return 'Passport';
  if (/photo|pic|avatar|portrait|face/i.test(lower)) return 'MemberPhoto';
  if (/bank|statement/i.test(lower)) return 'BankStatement';
  if (/epf|etf/i.test(lower)) return 'EpfEtfForm';
  if (/vat/i.test(lower)) return 'VatPaymentForm';
  if (/nbt/i.test(lower)) return 'NbtPaymentForm';
  return 'Other';
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = (e) => reject(e);
    reader.readAsDataURL(file);
  });
}

// In-memory cache for live preview of uploaded documents within current session
export const sessionFileCache = new Map();

export default function DocumentChecklist({ application, participant: participantProp = null, editable }) {
  // The application page passes no participant; the application response carries it.
  const participant = participantProp ?? application.participant ?? null;
  const queryClient = useQueryClient();
  const docs = application.supportingDocuments ?? [];
  const form = useZodForm(attachDocumentSchema, {
    type: '',
    isMandatory: false,
    fileReference: '',
  });

  const [isDragging, setIsDragging] = useState(false);
  const [stagedFiles, setStagedFiles] = useState([]);
  const [isBatchUploading, setIsBatchUploading] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  const fileInputRef = useRef(null);

  const mutation = useAttachDocument(application.id, {
    onSuccess: () => {
      form.reset({ type: '', isMandatory: false, fileReference: '' });
    },
  });
  const deleteDocMutation = useDeleteDocument(application.id);

  // Core intake master data from participant & business profile
  const nicNo = participant?.individualProfile?.nic || participant?.identifier;
  const nicDoc = participant?.individualProfile?.nicDocumentUrl || participant?.nicDocumentUrl;
  const passportDoc = participant?.individualProfile?.passportDocumentUrl || participant?.passportDocumentUrl;

  // The API's coreDocument is the record the eligibility rule reads (participant upload or application document), so
  // this card and the "Required documents" check in step 5 always agree.
  const core = application.coreDocument;
  const slots = application.requiredDocuments ?? [];
  const brSlots = slots.filter((x) => x.kind === 'BusinessRegistration');
  const bankSlot = slots.find((x) => x.kind === 'BankStatement');
  const isIndividual = core ? core.kind === 'Identity' : participant?.type === 'Individual';
  const identityAttached = isIndividual && core ? core.attached : Boolean(nicDoc || passportDoc);
  const refreshAfterUpload = () => {
    queryClient.invalidateQueries({ queryKey: ['participant', participant.id] });
    queryClient.invalidateQueries({ queryKey: ['participants'] });
    // eligibility is part of the application response: without this, step 5 kept saying "Missing: NIC or passport copy"
    queryClient.invalidateQueries({ queryKey: ['application', application.id] });
  };

  const handleFilesAdded = async (filesList) => {
    if (!filesList || filesList.length === 0) return;
    const filesArray = Array.from(filesList).filter((file) => {
      const problem = checkDocumentFile(file, { what: `"${file.name}"` });
      if (problem) toast.error(problem);
      return !problem;
    });
    if (filesArray.length === 0) return;
    const newStaged = await Promise.all(
      filesArray.map(async (file, idx) => {
        const previewUrl = URL.createObjectURL(file);
        let fileData = null;
        try {
          fileData = await readFileAsDataUrl(file);
        } catch { }
        if (fileData) {
          sessionFileCache.set(file.name, fileData);
        } else {
          sessionFileCache.set(file.name, previewUrl);
        }
        return {
          id: `${Date.now()}-${idx}-${file.name}`,
          file,
          name: file.name,
          size: file.size,
          type: file.type,
          fileReference: file.name, // Auto-filled with original file name, editable
          docType: inferDocType(file.name),
          isMandatory: false,
          previewUrl: fileData || previewUrl,
          fileData,
        };
      })
    );

    setStagedFiles((prev) => [...prev, ...newStaged]);

    // If only one file added, also update the single form
    if (newStaged.length === 1) {
      form.setValue('fileReference', newStaged[0].name, { shouldValidate: true });
      if (newStaged[0].docType !== 'Other') {
        form.setValue('type', newStaged[0].docType, { shouldValidate: true });
      }
    }
  };

  // PDF, PNG or JPG up to 10 MB, the same rule as the API (P4c-1). Returns the file, or null after saying why.
  const acceptable = (e, what) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return null;
    const problem = checkDocumentFile(file, { what });
    if (problem) {
      toast.error(problem);
      return null;
    }
    return file;
  };

  // BR certificate of one business (P4c-1: one per business).
  const handleUploadBrFile = async (e, businessProfileId) => {
    const file = acceptable(e, 'The BR certificate');
    if (!file || !participant?.id) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      await participantsApi.updateBusinessProfile(participant.id, businessProfileId, { brDocumentUrl: dataUrl, brDocumentName: file.name });
      refreshAfterUpload();
      toast.success('BR certificate attached.');
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const handleAddBankStatement = async (e) => {
    const file = acceptable(e, 'The bank statement');
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      await applicationsApi.attachDocument(application.id, { type: 'BankStatement', isMandatory: false, fileReference: file.name, fileData: dataUrl });
      refreshAfterUpload();
      toast.success('Bank statement attached.');
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const handleUploadNicFile = (e) => {
    const file = acceptable(e, 'The NIC copy');
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result;
      sessionFileCache.set(file.name, dataUrl);
      if (nicDoc) sessionFileCache.set(nicDoc, dataUrl);
      sessionFileCache.set('nicDocumentUrl', dataUrl);
      try {
        if (participant?.id) {
          await participantsApi.updateParticipant(participant.id, {
            nicDocumentUrl: dataUrl,
            nicDocumentName: file.name,
          });
          refreshAfterUpload();
          toast.success('Identity document updated successfully in database!');
        } else {
          toast.success('Identity document loaded for preview!');
        }
      } catch (err) {
        toast.error('Failed to save file: ' + (err.message || 'Error'));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      handleFilesAdded(files);
    }
  };

  const updateStagedItem = (id, field, value) => {
    setStagedFiles((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          if (field === 'fileReference') {
            const dataToCache = item.fileData || item.previewUrl;
            if (dataToCache) sessionFileCache.set(value, dataToCache);
          }
          return { ...item, [field]: value };
        }
        return item;
      })
    );
  };

  const removeStagedItem = (id) => {
    setStagedFiles((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.previewUrl && !target?.previewUrl.startsWith('data:')) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((i) => i.id !== id);
    });
  };

  const clearAllStaged = () => {
    stagedFiles.forEach((item) => {
      if (item.previewUrl && !item.previewUrl.startsWith('data:')) {
        URL.revokeObjectURL(item.previewUrl);
      }
    });
    setStagedFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleUploadAllStaged = async () => {
    if (stagedFiles.length === 0) return;
    setIsBatchUploading(true);
    let successCount = 0;
    try {
      for (const item of stagedFiles) {
        await applicationsApi.attachDocument(application.id, {
          type: item.docType,
          isMandatory: item.isMandatory,
          fileReference: item.fileReference || item.name,
          fileData: item.fileData,
        });
        if (item.fileData) {
          sessionFileCache.set(item.fileReference || item.name, item.fileData);
        }
        successCount++;
      }
      queryClient.invalidateQueries({ queryKey: ['application', application.id] });
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      toast.success(`Successfully uploaded and verified ${successCount} document${successCount > 1 ? 's' : ''}!`);
      clearAllStaged();
    } catch (err) {
      toast.error('Batch upload error: ' + (err?.response?.data?.error?.message || err.message || 'Check connection'));
    } finally {
      setIsBatchUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Core Registration Verification Dossier (Auto-Linked from Steps 1 & 2) */}
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 p-4.5 space-y-3.5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-emerald-500/20 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                Core Intake Documents
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                {isIndividual
                  ? 'The NIC or passport copy from Step 1, a BR certificate for each business from Step 2, and 1 to 3 bank statements. Attach what is missing here.'
                  : 'A BR certificate for each business from Step 2, and 1 to 3 bank statements. Attach what is missing here.'}
                {core?.source ? ` On file: ${core.source}.` : ''}
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {/* One BR row per business, from the API slots (P4c-1): every business needs its BR certificate. */}
          {brSlots.map((slot) => (
            <div
              key={slot.businessProfileId || 'no-business'}
              data-testid="br-slot"
              className="flex items-start justify-between p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/80 shadow-xs"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5">
                  <Building2 className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block tracking-wider">
                    Business Registration (BR)
                  </span>
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{slot.label}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {slot.fileName || (slot.businessProfileId ? 'No file on record' : 'Add the business with its BR certificate in Step 2')}
                  </p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <SlotStatus state={slot.state} />
                {slot.businessProfileId && (
                  <label className="text-[11px] text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer">
                    <input
                      type="file"
                      className="sr-only"
                      accept={DOCUMENT_ACCEPT}
                      onChange={(e) => handleUploadBrFile(e, slot.businessProfileId)}
                      aria-label={`Attach BR certificate: ${slot.label}`}
                    />
                    <UploadCloud className="h-3 w-3" /> {slot.state === 'Attached' ? 'Replace' : 'Attach'}
                  </label>
                )}
              </div>
            </div>
          ))}

          {/* Bank statements: 1 to 3 (BR-015) */}
          {bankSlot && (
            <div
              data-testid="bank-statements-slot"
              className="flex items-start justify-between p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/80 shadow-xs"
            >
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block tracking-wider">Bank statements (BR-015)</span>
                <p className="text-xs font-bold text-slate-900 dark:text-white">{bankSlot.label}</p>
                <p className="text-[11px] text-slate-500">At least 1, up to {bankSlot.max}.</p>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <SlotStatus state={bankSlot.state} />
                {bankSlot.count >= bankSlot.max ? (
                  <span className="text-[11px] text-slate-500">Remove one below to add another.</span>
                ) : (
                  <label className="text-[11px] text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer">
                    <input type="file" className="sr-only" accept={DOCUMENT_ACCEPT} onChange={handleAddBankStatement} aria-label="Add bank statement" />
                    <UploadCloud className="h-3 w-3" /> Add statement
                  </label>
                )}
              </div>
            </div>
          )}

          {/* National Identity Record (individuals) */}
          {isIndividual && (
          <div className="flex items-start justify-between p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/80 shadow-xs">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5">
                <FileCheck className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block tracking-wider">
                  Identity Verification (NIC / Passport)
                </span>
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {participant?.displayName || 'Applicant'}
                </p>
                <p className="text-[11px] font-mono text-slate-500 truncate">
                  NIC: <span className="font-semibold text-slate-700 dark:text-slate-300">{nicNo || 'Recorded in Step 1'}</span>
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <CoreStatus attached={identityAttached} required={isIndividual} label="NIC" testId="core-identity-status" />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const activeUrl = sessionFileCache.get(nicDoc) || sessionFileCache.get('nicDocumentUrl') || nicDoc || passportDoc;
                    setPreviewDoc({
                      title: 'National Identity Card (NIC)',
                      url: activeUrl,
                      participantName: participant?.displayName,
                      identifier: nicNo || participant?.identifier,
                      type: activeUrl?.startsWith('data:application/pdf') ? 'application/pdf' : 'image/png',
                    });
                  }}
                  className="text-[11px] text-blue-600 dark:text-cyan-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                >
                  <Eye className="h-3 w-3" /> Preview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const activeUrl = sessionFileCache.get(nicDoc) || sessionFileCache.get('nicDocumentUrl') || nicDoc || passportDoc;
                    downloadDocument({
                      title: 'National Identity Card (NIC)',
                      url: activeUrl,
                      participantName: participant?.displayName,
                      identifier: nicNo || participant?.identifier,
                    });
                  }}
                  className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                >
                  <Download className="h-3 w-3" /> Download
                </button>
                <label className="text-[11px] text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer">
                  <input
                    type="file"
                    className="hidden"
                    accept={DOCUMENT_ACCEPT}
                    onChange={handleUploadNicFile}
                    aria-label="Attach NIC or passport copy"
                  />
                  <UploadCloud className="h-3 w-3" /> {identityAttached ? 'Replace' : 'Attach NIC'}
                </label>
              </div>
            </div>
          </div>
          )}
        </div>
      </div>

      {/* 2. Supplementary Governance Documents Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            Supplementary Governance Documents ({docs.length})
          </h4>
          <span className="text-[11px] text-slate-500">
            Audited Accounts, Tax Clearance, Proposer Letters (Optional for General Members)
          </span>
        </div>

        {docs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-5 text-center space-y-2">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-cyan-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h5 className="text-xs font-bold text-slate-900 dark:text-white">
              No Supplementary Governance Documents Attached
            </h5>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
              Core statutory requirements (BR &amp; NIC) are satisfied from previous intake steps. You may attach supplementary filings below (Audited Accounts, Tax Clearance, Proposer Endorsements) or proceed directly to review.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 overflow-hidden shadow-xs">
            <Table>
              <TableHeader>
                <TableRow className="border-slate-200 dark:border-slate-800 hover:bg-transparent">
                  <TableHead className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">Document</TableHead>
                  <TableHead className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">Mandatory</TableHead>
                  <TableHead className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">File Reference</TableHead>
                  <TableHead className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">Status</TableHead>
                  <TableHead className="text-right text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {docs.map((d) => (
                  <TableRow key={d.id} className="border-slate-100 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <TableCell className="font-semibold text-slate-900 dark:text-white">
                      {DOCUMENT_TYPE_LABELS[d.type] || humanize(d.type)}
                    </TableCell>
                    <TableCell className="text-slate-600 dark:text-slate-300 text-xs">{d.isMandatory ? 'Yes' : 'No'}</TableCell>
                    <TableCell className="font-mono text-xs text-blue-600 dark:text-blue-400 truncate max-w-[200px]">
                      {d.fileReference || '-'}
                    </TableCell>
                    <TableCell>
                      <DocumentStatus doc={d} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {d.fileReference && (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                setPreviewDoc({
                                  title: DOCUMENT_TYPE_LABELS[d.type] || humanize(d.type),
                                  url: d.fileData || sessionFileCache.get(d.fileReference) || d.fileReference,
                                  participantName: participant?.displayName,
                                  identifier: d.fileReference || participant?.identifier,
                                  type: d.type,
                                })
                              }
                              className="h-8 gap-1.5 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Preview
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                downloadDocument({
                                  title: DOCUMENT_TYPE_LABELS[d.type] || humanize(d.type),
                                  url: d.fileData || sessionFileCache.get(d.fileReference) || d.fileReference,
                                  participantName: participant?.displayName,
                                  identifier: d.fileReference || participant?.identifier,
                                })
                              }
                              className="h-8 gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 cursor-pointer"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Download
                            </Button>
                          </>
                        )}
                        {editable && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              if (window.confirm(`Are you sure you want to delete document "${d.fileReference || humanize(d.type)}"?`)) {
                                deleteDocMutation.mutate(d.id);
                              }
                            }}
                            disabled={deleteDocMutation.isPending}
                            className="h-8 w-8 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 p-0 cursor-pointer"
                            title="Delete attached document"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Multiple Files Upload & Drag & Drop Area (Editable Mode) */}
      {editable && (
        <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <UploadCloud className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <div>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white tracking-wide">
                  Supporting Document Uploads (Simultaneous Multi-File Support)
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Upload multiple documents at once (Member Photo, NIC, Passport, Financials, etc.). File references are auto-populated.
                </p>
              </div>
            </div>
            {stagedFiles.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearAllStaged}
                className="text-xs text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                Clear All ({stagedFiles.length})
              </Button>
            )}
          </div>

          {/* Interactive Drag & Drop Area with Multiple File Selection */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleFileDrop}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              'relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-all duration-200 cursor-pointer select-none',
              isDragging
                ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30 scale-[1.01]'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/40 hover:border-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800/40',
            )}
          >
            <input
              type="file"
              multiple
              ref={fileInputRef}
              onChange={(e) => {
                if (e.target.files) handleFilesAdded(e.target.files);
              }}
              accept={DOCUMENT_ACCEPT}
              className="hidden"
            />

            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-sky-400">
              <UploadCloud className="h-6 w-6" />
            </div>

            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Drag &amp; drop multiple verification documents here, or{' '}
              <span className="text-blue-600 dark:text-sky-400 underline underline-offset-2">browse files</span>
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Select multiple files at once • Member Photo, NIC, Passport, Tax Receipts, BR (up to 10MB each)
            </p>
          </div>

          {/* Staged Multi-File List */}
          {stagedFiles.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Staged Documents to Attach ({stagedFiles.length})
                </p>
                <span className="text-[11px] text-slate-500">
                  Review document types and auto-filled file references before saving
                </span>
              </div>

              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {stagedFiles.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/70 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-sky-400 shrink-0">
                          <File className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {item.name}
                          </p>
                          <p className="text-[10px] text-slate-500 font-mono">
                            {formatBytes(item.size)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            const docUrl = item.fileData || item.previewUrl || sessionFileCache.get(item.fileReference) || sessionFileCache.get(item.name);
                            setPreviewDoc({
                              title: DOCUMENT_TYPE_LABELS[item.docType] || humanize(item.docType) || item.name,
                              url: docUrl,
                              previewUrl: docUrl,
                              participantName: participant?.displayName,
                              identifier: item.fileReference || item.name,
                              type: item.type || item.docType,
                              fileReference: item.fileReference || item.name,
                              name: item.name,
                              fileSize: item.size,
                              isMandatory: item.isMandatory,
                            });
                          }}
                          className="h-7 text-xs text-blue-600 dark:text-sky-400"
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" /> Preview
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => removeStagedItem(item.id)}
                          className="h-7 text-xs text-rose-500 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-3 pt-1">
                      {/* Document Type Dropdown */}
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400 mb-0.5">
                          Document Type
                        </label>
                        <select
                          value={item.docType}
                          onChange={(e) => updateStagedItem(item.id, 'docType', e.target.value)}
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-900 dark:text-white"
                        >
                          {DOCUMENT_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {DOCUMENT_TYPE_LABELS[t] || humanize(t)}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Auto-filled Editable File Reference */}
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400 mb-0.5">
                          File Reference (Editable)
                        </label>
                        <input
                          type="text"
                          value={item.fileReference}
                          onChange={(e) => updateStagedItem(item.id, 'fileReference', e.target.value)}
                          placeholder="e.g. nic_front.pdf"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-900 dark:text-white font-mono"
                        />
                      </div>

                      {/* Mandatory Checkbox */}
                      <div className="flex items-center pt-3.5">
                        <label className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.isMandatory}
                            onChange={(e) => updateStagedItem(item.id, 'isMandatory', e.target.checked)}
                            className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                          Mandatory Requirement
                        </label>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500">
                  Ready to upload {stagedFiles.length} file{stagedFiles.length > 1 ? 's' : ''}.
                </p>
                <LoadingButton
                  type="button"
                  onClick={handleUploadAllStaged}
                  loading={isBatchUploading || mutation.isPending}
                  className="gap-2 bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Upload All {stagedFiles.length} Documents
                </LoadingButton>
              </div>
            </div>
          )}

          {/* Or single file / manual reference form */}
          {stagedFiles.length === 0 && (
            <form
              onSubmit={form.handleSubmit((values) =>
                mutation.mutate(
                  omitEmpty({
                    type: values.type,
                    isMandatory: values.isMandatory,
                    fileReference: values.fileReference,
                    fileData: sessionFileCache.get(values.fileReference),
                  })
                )
              )}
              className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800"
              noValidate
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <SelectField
                  form={form}
                  name="type"
                  label="Supplementary Document Type"
                  options={DOCUMENT_TYPES.map((t) => ({
                    value: t,
                    label: DOCUMENT_TYPE_LABELS[t] || humanize(t),
                  }))}
                  required
                />
                <div className="flex items-center h-full pt-6">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <Controller
                      control={form.control}
                      name="isMandatory"
                      render={({ field }) => (
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          checked={field.value}
                          onChange={(e) => field.onChange(e.target.checked)}
                        />
                      )}
                    />
                    Mandatory for membership approval
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="fileReference" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  File Reference (Auto-filled on file drop / editable)
                </label>
                <input
                  id="fileReference"
                  type="text"
                  placeholder="e.g. member_photo.jpg or nic_doc.pdf"
                  className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-mono placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  {...form.register('fileReference')}
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <p className="text-[11px] text-slate-500">
                  One document per type: saving a type again replaces it.
                </p>
                <LoadingButton
                  type="submit"
                  loading={mutation.isPending}
                  className="gap-2"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Save Single Document
                </LoadingButton>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Document Preview & Fullscreen Modal */}
      <DocumentPreviewModal
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        doc={previewDoc}
      />
    </div>
  );
}
