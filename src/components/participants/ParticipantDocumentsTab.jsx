import { useState, useRef } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Image as ImageIcon,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import DocumentPreviewModal from '@/components/common/DocumentPreviewModal';
import { downloadDocument, DOCUMENT_TYPE_LABELS, sessionFileCache } from '@/components/applications/DocumentChecklist';
import { DOCUMENT_TYPES } from '@/lib/enums';
import { humanize, formatDate } from '@/lib/formatters';
import { useUpdateParticipant } from '@/hooks/useParticipants';
import { useAttachDocument, useDeleteDocument } from '@/hooks/useMembershipApplications';
import * as participantsApi from '@/api/participants.api';
import { registrationValue } from '@/lib/codes';

export default function ParticipantDocumentsTab({ participant, onUpdated }) {
  const [previewDoc, setPreviewDoc] = useState(null);
  const [editingTarget, setEditingTarget] = useState(null); // { type: 'BR'|'NIC'|'Photo', id?: string }
  const [isUploadingNew, setIsUploadingNew] = useState(false);
  const [newDocForm, setNewDocForm] = useState({
    type: 'AuditedFinancials',
    fileReference: '',
    fileData: null,
    isMandatory: false,
  });
  const [isSubmittingNew, setIsSubmittingNew] = useState(false);

  const fileInputRef = useRef(null);
  // One toast per update: the hook shows it (P4c-5; it used to be shown twice).
  const updateParticipantMutation = useUpdateParticipant(participant?.id, {
    success: 'Document updated.',
    onSuccess: () => {
      setEditingTarget(null);
      if (onUpdated) onUpdated();
    },
  });

  // Extract core business records
  const businesses = participant?.businessProfiles || [];
  const ind = participant?.individualProfile;
  const isIndividual = participant?.type === 'Individual';

  const nicDocUrl = ind?.nicDocumentUrl || participant?.nicDocumentUrl;
  const passportDocUrl = ind?.passportDocumentUrl || participant?.passportDocumentUrl;
  const memberPicUrl = ind?.memberPictureUrl;

  // Extract application supplementary documents
  const apps = participant?.membershipApplications || [];
  const latestApp = apps[0];
  const supplementaryDocs = apps.flatMap((a) =>
    (a.supportingDocuments || []).map((d) => ({
      ...d,
      applicationId: a.id,
      applicationCategory: a.categoryApplied,
      applicationStatus: a.status,
    }))
  );

  // Compute total documents
  let coreCount = 0;
  businesses.forEach((b) => {
    if (b.brDocumentUrl) coreCount++;
  });
  if (isIndividual && nicDocUrl) coreCount++;
  if (passportDocUrl) coreCount++;
  if (memberPicUrl) coreCount++;
  const totalCount = coreCount + supplementaryDocs.length;

  // Handle file replacement for core documents
  const handleCoreFileChange = async (e, target) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result;
      try {
        if (target.type === 'BR' && target.businessId) {
          // Update business profile BR
          await participantsApi.updateBusinessProfile(participant.id, target.businessId, {
            brDocumentUrl: dataUrl,
          });
          toast.success('Business Registration (BR) certificate updated successfully!');
          setEditingTarget(null);
          if (onUpdated) onUpdated();
        } else if (target.type === 'NIC') {
          updateParticipantMutation.mutate({
            nicDocumentUrl: dataUrl,
          });
        } else if (target.type === 'Photo') {
          updateParticipantMutation.mutate({
            memberPictureUrl: dataUrl,
          });
        }
      } catch (err) {
        toast.error('Failed to update document: ' + (err.message || 'Error occurred'));
      }
    };
    reader.readAsDataURL(file);
  };

  // Handle uploading supplementary document directly to latest application
  const handleSaveNewSupplementary = async () => {
    if (!latestApp) {
      toast.error('No active membership application found to attach supplementary documents to.');
      return;
    }
    if (!newDocForm.fileReference && !newDocForm.fileData) {
      toast.error('Please choose a file or enter a file reference.');
      return;
    }

    setIsSubmittingNew(true);
    try {
      const res = await fetch(`/api/membership-applications/${latestApp.id}/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: newDocForm.type,
          isMandatory: newDocForm.isMandatory,
          fileReference: newDocForm.fileReference || `${newDocForm.type}.pdf`,
          fileData: newDocForm.fileData,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err?.error?.message || 'Upload failed');
      }

      toast.success('Supplementary document attached successfully to application archive!');
      setIsUploadingNew(false);
      setNewDocForm({
        type: 'AuditedFinancials',
        fileReference: '',
        fileData: null,
        isMandatory: false,
      });
      if (onUpdated) onUpdated();
    } catch (err) {
      toast.error(err.message || 'Failed to attach document');
    } finally {
      setIsSubmittingNew(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Vault Banner & Metrics */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/40 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/10 border border-blue-500/30 text-blue-600 dark:text-cyan-400 shrink-0">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Document Vault &amp; Verification Repository
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                  <CheckCircle2 className="h-3 w-3" /> Chamber Archive Active
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Centralized digital vault for statutory registrations, identity KYC records, and Board governance filings.
              </p>
            </div>
          </div>

          {latestApp && (
            <Button
              type="button"
              size="sm"
              onClick={() => setIsUploadingNew(true)}
              className="gap-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white cursor-pointer self-start sm:self-auto"
            >
              <Plus className="h-3.5 w-3.5" />
              Upload Supplementary Document
            </Button>
          )}
        </div>

        {/* Vault Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl border border-slate-200 dark:border-white/5 bg-white dark:bg-slate-900/60">
            <span className="text-[10px] font-semibold uppercase text-slate-500 block">Total Documents</span>
            <span className="text-lg font-extrabold text-slate-900 dark:text-white">{totalCount} Record{totalCount === 1 ? '' : 's'}</span>
          </div>
          <div className="p-3 rounded-xl border border-slate-200 dark:border-white/5 bg-white dark:bg-slate-900/60">
            <span className="text-[10px] font-semibold uppercase text-slate-500 block">Core Registrations (BR/KYC)</span>
            <span className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">{coreCount} Attached</span>
          </div>
          <div className="p-3 rounded-xl border border-slate-200 dark:border-white/5 bg-white dark:bg-slate-900/60">
            <span className="text-[10px] font-semibold uppercase text-slate-500 block">Supplementary Filings</span>
            <span className="text-lg font-extrabold text-blue-600 dark:text-cyan-400">{supplementaryDocs.length} Attached</span>
          </div>
        </div>
      </div>

      {/* 2. Core Business Registration (BR) Records */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
          <Building2 className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          Business Registration (BR) Certificates ({businesses.length})
        </h4>

        <div className="grid gap-3 sm:grid-cols-2">
          {businesses.map((b) => {
            const hasBr = Boolean(b.brDocumentUrl);
            return (
              <div
                key={b.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/80 shadow-xs flex flex-col justify-between space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5">
                      <Building2 className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">
                        Enterprise Registration
                      </span>
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {b.businessName}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 truncate">
                        Reg No: <span className="font-semibold text-slate-700 dark:text-slate-300">{registrationValue(b.businessRegistrationNo)}</span> &bull; {b.scciCode || '—'}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                      hasBr
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800'
                        : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-800'
                    }`}
                  >
                    {hasBr ? <><CheckCircle2 className="h-3 w-3" /> BR Attached</> : 'Pending Upload'}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                  <span className="text-[11px] text-slate-400 font-mono truncate max-w-[150px]">
                    {hasBr ? (b.brDocumentUrl.startsWith('data:') ? 'Digital Image Record' : b.brDocumentUrl) : 'No file on record'}
                  </span>

                  <div className="flex items-center gap-2">
                    {hasBr && (
                      <>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setPreviewDoc({
                              title: `Business Registration (BR) - ${b.businessName}`,
                              url: b.brDocumentUrl,
                              participantName: b.businessName,
                              identifier: b.businessRegistrationNo || participant.identifier,
                              type: b.brDocumentUrl.startsWith('data:application/pdf') ? 'application/pdf' : 'image/png',
                            })
                          }
                          className="h-7 text-xs text-blue-600 dark:text-cyan-400 hover:underline gap-1 p-1 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" /> Preview
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            downloadDocument({
                              title: `BR_${b.businessName.replace(/\s+/g, '_')}`,
                              url: b.brDocumentUrl,
                              participantName: b.businessName,
                              identifier: b.businessRegistrationNo || participant.identifier,
                            })
                          }
                          className="h-7 text-xs text-emerald-600 dark:text-emerald-400 hover:underline gap-1 p-1 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" /> Download
                        </Button>
                      </>
                    )}

                    <label className="cursor-pointer">
                      <input
                        type="file"
                        className="hidden"
                        accept=".pdf,.png,.jpg,.jpeg,.webp"
                        onChange={(e) => handleCoreFileChange(e, { type: 'BR', businessId: b.id })}
                      />
                      <span className="text-xs text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white underline font-semibold cursor-pointer">
                        {hasBr ? 'Replace' : 'Upload'}
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Personal Identity & KYC Records (Individual) */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
          <FileCheck2 className="h-4 w-4 text-purple-600 dark:text-purple-400" />
          Personal Identity &amp; Statutory KYC Documents
        </h4>

        <div className="grid gap-3 sm:grid-cols-2">
          {/* NIC Document Card (individuals only: organisations have no personal NIC) */}
          {isIndividual && (
          <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/80 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5">
                  <FileText className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">
                    Identity Document (NIC)
                  </span>
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {participant?.displayName}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 truncate">
                    NIC: <span className="font-semibold text-slate-700 dark:text-slate-300">{ind?.nic || 'Not recorded'}</span>
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                  nicDocUrl
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800'
                    : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-800'
                }`}
              >
                {nicDocUrl ? <><CheckCircle2 className="h-3 w-3" /> NIC Attached</> : 'Pending Upload'}
              </span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
              <span className="text-[11px] text-slate-400 font-mono truncate max-w-[150px]">
                {nicDocUrl ? (nicDocUrl.startsWith('data:') ? 'Digital Identity Scan' : nicDocUrl) : 'No file on record'}
              </span>

              <div className="flex items-center gap-2">
                {nicDocUrl && (
                  <>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setPreviewDoc({
                          title: `National Identity Card (NIC) - ${participant.displayName}`,
                          url: nicDocUrl,
                          participantName: participant.displayName,
                          identifier: ind?.nic || participant.identifier,
                          type: nicDocUrl.startsWith('data:application/pdf') ? 'application/pdf' : 'image/png',
                        })
                      }
                      className="h-7 text-xs text-blue-600 dark:text-cyan-400 hover:underline gap-1 p-1 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" /> Preview
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        downloadDocument({
                          title: `NIC_${participant.displayName.replace(/\s+/g, '_')}`,
                          url: nicDocUrl,
                          participantName: participant.displayName,
                          identifier: ind?.nic || participant.identifier,
                        })
                      }
                      className="h-7 text-xs text-emerald-600 dark:text-emerald-400 hover:underline gap-1 p-1 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" /> Download
                    </Button>
                  </>
                )}

                <label className="cursor-pointer">
                  <input
                    type="file"
                    className="hidden"
                    accept=".pdf,.png,.jpg,.jpeg,.webp"
                    onChange={(e) => handleCoreFileChange(e, { type: 'NIC' })}
                  />
                  <span className="text-xs text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white underline font-semibold cursor-pointer">
                    {nicDocUrl ? 'Replace' : 'Upload'}
                  </span>
                </label>
              </div>
            </div>
          </div>
          )}

          {/* Member Official Picture */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/80 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5">
                  <ImageIcon className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">
                    Official Executive Photo
                  </span>
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {participant?.displayName}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 truncate">
                    Chamber Executive Badge Record
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                  memberPicUrl
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                }`}
              >
                {memberPicUrl ? <><CheckCircle2 className="h-3 w-3" /> Photo Recorded</> : 'Optional'}
              </span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
              <span className="text-[11px] text-slate-400 font-mono truncate max-w-[150px]">
                {memberPicUrl ? 'Digital Portrait Photo' : 'No photo uploaded'}
              </span>

              <div className="flex items-center gap-2">
                {memberPicUrl && (
                  <>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setPreviewDoc({
                          title: `Executive Portrait - ${participant.displayName}`,
                          url: memberPicUrl,
                          participantName: participant.displayName,
                          identifier: participant.identifier,
                          type: 'image/png',
                        })
                      }
                      className="h-7 text-xs text-blue-600 dark:text-cyan-400 hover:underline gap-1 p-1 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" /> Preview
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        downloadDocument({
                          title: `Photo_${participant.displayName.replace(/\s+/g, '_')}`,
                          url: memberPicUrl,
                          participantName: participant.displayName,
                          identifier: participant.identifier,
                        })
                      }
                      className="h-7 text-xs text-emerald-600 dark:text-emerald-400 hover:underline gap-1 p-1 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" /> Download
                    </Button>
                  </>
                )}

                <label className="cursor-pointer">
                  <input
                    type="file"
                    className="hidden"
                    accept=".png,.jpg,.jpeg,.webp"
                    onChange={(e) => handleCoreFileChange(e, { type: 'Photo' })}
                  />
                  <span className="text-xs text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white underline font-semibold cursor-pointer">
                    {memberPicUrl ? 'Replace' : 'Upload'}
                  </span>
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Supplementary Application Governance Documents */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <FileText className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
            Supplementary Governance &amp; Board Filings ({supplementaryDocs.length})
          </h4>
          <span className="text-[11px] text-slate-500">
            Audited Accounts, Tax Clearance, Proposer Letters across applications
          </span>
        </div>

        {supplementaryDocs.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-6 text-center space-y-2">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-cyan-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h5 className="text-xs font-bold text-slate-900 dark:text-white">
              No Supplementary Governance Documents Attached
            </h5>
            {latestApp && (
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
                You can upload additional documents (Tax Clearance, Audited Reports, Proposer Letters) using the button above.
              </p>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-2.5 px-3 rounded-l-lg">Document Type</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">File Reference</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right rounded-r-lg">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
                {supplementaryDocs.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                      {DOCUMENT_TYPE_LABELS[d.type] || humanize(d.type)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">
                      {humanize(d.applicationCategory || 'General')}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-blue-600 dark:text-cyan-400 truncate max-w-[200px]">
                      {d.fileReference || '-'}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        <CheckCircle2 className="h-3 w-3" /> Attached
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            const activeUrl = d.fileData || sessionFileCache.get(d.fileReference) || d.fileReference;
                            setPreviewDoc({
                              title: DOCUMENT_TYPE_LABELS[d.type] || humanize(d.type),
                              url: activeUrl,
                              participantName: participant.displayName,
                              identifier: d.fileReference || participant.identifier,
                              type: d.type,
                            });
                          }}
                          className="h-7 text-xs text-blue-600 dark:text-cyan-400 hover:underline gap-1 p-1 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" /> Preview
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            const activeUrl = d.fileData || sessionFileCache.get(d.fileReference) || d.fileReference;
                            downloadDocument({
                              title: DOCUMENT_TYPE_LABELS[d.type] || humanize(d.type),
                              url: activeUrl,
                              participantName: participant.displayName,
                              identifier: d.fileReference || participant.identifier,
                            });
                          }}
                          className="h-7 text-xs text-emerald-600 dark:text-emerald-400 hover:underline gap-1 p-1 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" /> Download
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 5. Modal Dialog: Upload New Supplementary Document */}
      {isUploadingNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <UploadCloud className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                Attach Supplementary Governance Document
              </h4>
              <button
                type="button"
                onClick={() => setIsUploadingNew(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Document Type
                </label>
                <select
                  value={newDocForm.type}
                  onChange={(e) => setNewDocForm((p) => ({ ...p, type: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  {DOCUMENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {DOCUMENT_TYPE_LABELS[t] || humanize(t)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Select File (PDF / Image)
                </label>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = () => {
                        setNewDocForm((p) => ({
                          ...p,
                          fileReference: file.name,
                          fileData: reader.result,
                        }));
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-950 dark:file:text-cyan-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  File Reference / Label
                </label>
                <input
                  type="text"
                  placeholder="e.g. Audited_Financials_2025.pdf"
                  value={newDocForm.fileReference}
                  onChange={(e) => setNewDocForm((p) => ({ ...p, fileReference: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsUploadingNew(false)}
                className="text-xs"
              >
                Cancel
              </Button>
              <LoadingButton
                type="button"
                size="sm"
                loading={isSubmittingNew}
                onClick={handleSaveNewSupplementary}
                className="text-xs bg-blue-600 hover:bg-blue-700 text-white"
              >
                <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Attach Document
              </LoadingButton>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Document Preview Modal */}
      <DocumentPreviewModal
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        doc={previewDoc}
      />
    </div>
  );
}

