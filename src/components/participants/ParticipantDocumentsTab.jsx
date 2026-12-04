import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Image as ImageIcon,
  Landmark,
  Plus,
  RefreshCw,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import DocumentPreviewModal from '@/components/common/DocumentPreviewModal';
import { downloadDocument, DOCUMENT_TYPE_LABELS } from '@/components/applications/DocumentChecklist';
import { DOCUMENT_TYPES } from '@/lib/enums';
import { humanize } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { apiErrorMessage } from '@/api/client';
import * as participantsApi from '@/api/participants.api';
import * as applicationsApi from '@/api/membershipApplications.api';
import { registrationValue } from '@/lib/codes';
import {
  DOCUMENT_ACCEPT,
  PHOTO_ACCEPT,
  checkDocumentFile,
  describeDocument,
  documentLine,
  readAsDataUrl,
} from '@/lib/documentFiles';

const MAX_BANK_STATEMENTS = 3;
const label = (type) => DOCUMENT_TYPE_LABELS[type] || humanize(type);

/** Same counts as the API's documentSummary (used for the tab label), for older responses without it. */
export function documentSummaryOf(participant) {
  if (participant?.documentSummary) return participant.documentSummary;
  const ind = participant?.individualProfile;
  const apps = participant?.membershipApplications || [];
  const core =
    (participant?.businessProfiles || []).filter((b) => b.brDocumentUrl).length +
    [ind?.nicDocumentUrl, ind?.passportDocumentUrl, ind?.memberPictureUrl].filter(Boolean).length;
  const all = apps.flatMap((a) => a.supportingDocuments || []).filter((d) => d.fileReference || d.fileData);
  const bank = (apps[0]?.supportingDocuments || []).filter((d) => d.type === 'BankStatement' && (d.fileReference || d.fileData)).length;
  return { total: core + all.length, core: core + bank, supplementary: all.length - bank };
}

function StateBadge({ state, children }) {
  const styles = {
    Attached: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800',
    Missing: 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800',
    Pending: 'bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border-sky-300 dark:border-sky-800',
    Optional: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  };
  const Icon = state === 'Attached' ? CheckCircle2 : state === 'Pending' ? Clock : state === 'Missing' ? AlertCircle : null;
  return (
    <span data-testid="slot-state" className={cn('inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0', styles[state])}>
      {Icon && <Icon className="h-3 w-3" aria-hidden />} {children ?? state}
    </span>
  );
}

/** Choose-file control with a real accessible name (used by the browser tests). */
function FilePick({ label: ariaLabel, text, accept = DOCUMENT_ACCEPT, onFile, disabled }) {
  return (
    <label className={cn('text-xs font-semibold underline', disabled ? 'text-slate-400 cursor-not-allowed' : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white cursor-pointer')}>
      <input
        type="file"
        className="sr-only"
        accept={accept}
        aria-label={ariaLabel}
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onFile(file);
        }}
      />
      {text}
    </label>
  );
}

function FileActions({ info, onPreview, onDownload, onRemove, removeLabel }) {
  if (!info) return null;
  return (
    <>
      <Button size="sm" variant="ghost" onClick={onPreview} className="h-7 text-xs text-blue-600 dark:text-cyan-400 gap-1 p-1 cursor-pointer">
        <Eye className="h-3.5 w-3.5" /> Preview
      </Button>
      <Button size="sm" variant="ghost" onClick={onDownload} className="h-7 text-xs text-emerald-600 dark:text-emerald-400 gap-1 p-1 cursor-pointer">
        <Download className="h-3.5 w-3.5" /> Download
      </Button>
      {onRemove && (
        <Button size="sm" variant="ghost" onClick={onRemove} aria-label={removeLabel} className="h-7 text-xs text-rose-600 dark:text-rose-400 gap-1 p-1 cursor-pointer">
          <Trash2 className="h-3.5 w-3.5" /> Remove
        </Button>
      )}
    </>
  );
}

function SlotCard({ testId, icon: Icon, kicker, title, subtitle, state, stateText, info, children }) {
  return (
    <div
      data-testid={testId}
      className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/80 shadow-xs flex flex-col justify-between gap-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5">
            <Icon className="h-4.5 w-4.5" aria-hidden />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">{kicker}</span>
            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{title}</p>
            {subtitle && <p className="text-[11px] font-mono text-slate-500 truncate">{subtitle}</p>}
          </div>
        </div>
        <StateBadge state={state}>{stateText}</StateBadge>
      </div>
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs space-y-1.5">
        <p data-testid="slot-file" className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
          {info ? documentLine(info) : 'No file on record'}
        </p>
        <div className="flex flex-wrap items-center gap-2">{children}</div>
      </div>
    </div>
  );
}

export default function ParticipantDocumentsTab({ participant, onUpdated, canManage = true }) {
  const queryClient = useQueryClient();
  const [previewDoc, setPreviewDoc] = useState(null);
  const [busy, setBusy] = useState(false);
  const [isUploadingNew, setIsUploadingNew] = useState(false);
  const [newDoc, setNewDoc] = useState({ type: 'AuditedFinancials', file: null, error: '' });

  const businesses = participant?.businessProfiles || [];
  const ind = participant?.individualProfile;
  const isIndividual = participant?.type === 'Individual';
  const slots = participant?.documentSlots || [];
  const summary = documentSummaryOf(participant);
  const apps = participant?.membershipApplications || [];
  const latestApp = apps[0];
  // In upload order, so "bank statement 1" stays the same file when another is replaced or removed.
  const bankDocs = (latestApp?.supportingDocuments || [])
    .filter((d) => d.type === 'BankStatement')
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const bankIds = new Set(bankDocs.map((d) => d.id));
  const supplementary = apps.flatMap((a) =>
    (a.supportingDocuments || [])
      .filter((d) => !bankIds.has(d.id))
      .map((d) => ({ ...d, applicationId: a.id, applicationCategory: a.categoryApplied })),
  );

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['participant', participant.id] }),
      queryClient.invalidateQueries({ queryKey: ['participants'] }),
      queryClient.invalidateQueries({ queryKey: ['application'] }),
    ]);
    onUpdated?.();
  };

  // Every change shows exactly one toast (P4c-5).
  const run = async (work, message) => {
    setBusy(true);
    try {
      await work();
      await refresh();
      toast.success(message);
      return true;
    } catch (err) {
      toast.error(apiErrorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  /** Checks the file first (type, 10 MB) and shows the reason when it is refused. */
  const withFile = async (file, what, photo, save) => {
    const problem = checkDocumentFile(file, { what, photo });
    if (problem) {
      toast.error(problem);
      return;
    }
    const dataUrl = await readAsDataUrl(file);
    await save(dataUrl, file.name);
  };

  const confirmRemove = (what) => window.confirm(`Remove ${what}? It will show as missing until a new file is uploaded.`);

  const preview = (title, url, identifier) =>
    setPreviewDoc({
      title,
      url,
      participantName: participant.displayName,
      identifier: identifier || participant.identifier,
      type: url?.startsWith('data:application/pdf') ? 'application/pdf' : 'image/png',
    });
  const download = (title, url, identifier) =>
    downloadDocument({ title: title.replace(/\s+/g, '_'), url, participantName: participant.displayName, identifier: identifier || participant.identifier });

  // ---- slot data
  const brSlotFor = (b) => slots.find((s) => s.kind === 'BusinessRegistration' && s.businessProfileId === b.id);
  const orgWithoutBusiness = !isIndividual && businesses.length === 0;
  const nicInfo = describeDocument(ind?.nicDocumentUrl, ind?.nicDocumentName || 'NIC copy');
  const passportInfo = describeDocument(ind?.passportDocumentUrl, ind?.passportDocumentName || 'Passport copy');
  const photoInfo = describeDocument(ind?.memberPictureUrl, ind?.memberPictureName || 'Photo');
  const identityAttached = Boolean(ind?.nicDocumentUrl || ind?.passportDocumentUrl);

  const CHECK_NAMES = { 'NIC copy': 'The NIC copy', 'Passport copy': 'The passport copy', Photo: 'The photo' };
  const saveParticipantFile = (field, nameField, what, photo) => (file) =>
    withFile(file, CHECK_NAMES[what] || what, photo, (dataUrl, name) =>
      run(() => participantsApi.updateParticipant(participant.id, { [field]: dataUrl, [nameField]: name }), `${what} saved.`),
    );
  const removeParticipantFile = (field, nameField, what) => () =>
    confirmRemove(what.toLowerCase()) &&
    run(() => participantsApi.updateParticipant(participant.id, { [field]: null, [nameField]: null }), `${what} removed.`);

  const addBankStatement = (file) =>
    withFile(file, 'The bank statement', false, (dataUrl, name) =>
      run(() => applicationsApi.attachDocument(latestApp.id, { type: 'BankStatement', isMandatory: false, fileReference: name, fileData: dataUrl }), 'Bank statement attached.'),
    );

  const saveNewDocument = async () => {
    if (!newDoc.file) {
      setNewDoc((p) => ({ ...p, error: 'Choose a file.' }));
      return;
    }
    const problem = checkDocumentFile(newDoc.file, { what: 'The document' });
    if (problem) {
      setNewDoc((p) => ({ ...p, error: problem }));
      return;
    }
    const dataUrl = await readAsDataUrl(newDoc.file);
    const ok = await run(
      () => applicationsApi.attachDocument(latestApp.id, { type: newDoc.type, isMandatory: false, fileReference: newDoc.file.name, fileData: dataUrl }),
      `${label(newDoc.type)} attached.`,
    );
    if (ok) {
      setIsUploadingNew(false);
      setNewDoc({ type: 'AuditedFinancials', file: null, error: '' });
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Summary counts */}
      <div className="grid grid-cols-3 gap-3 text-xs" data-testid="documents-summary">
        {[
          ['Total documents', summary.total, 'documents-total'],
          ['Core registrations', summary.core, 'documents-core'],
          ['Supplementary', summary.supplementary, 'documents-supplementary'],
        ].map(([title, value, id]) => (
          <div key={id} className="p-3 rounded-xl border border-slate-200 dark:border-white/5 bg-white dark:bg-slate-900/60">
            <span className="text-[10px] font-semibold uppercase text-slate-500 block">{title}</span>
            <span data-testid={id} className="text-lg font-extrabold text-slate-900 dark:text-white">{value}</span>
          </div>
        ))}
      </div>

      {/* 2. Slot cards: BR per business, identity, executive photo, bank statements */}
      <section className="space-y-3" aria-labelledby="slot-cards-title">
        <h4 id="slot-cards-title" className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
          <FileCheck2 className="h-4 w-4 text-blue-600 dark:text-cyan-400" aria-hidden />
          Required documents
        </h4>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          PDF, PNG or JPG, up to 10 MB each. Every business needs its BR certificate; a proposed / future venture may add it later.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {businesses.map((b) => {
            const slot = brSlotFor(b);
            const info = describeDocument(b.brDocumentUrl, b.brDocumentName || 'BR certificate');
            const state = slot?.state || (b.brDocumentUrl ? 'Attached' : b.isFuture ? 'Pending' : 'Missing');
            const name = b.businessName || b.tradingName || 'Business';
            return (
              <SlotCard
                key={b.id}
                testId="br-slot"
                icon={Building2}
                kicker="Business registration (BR) certificate"
                title={name}
                subtitle={`BR No: ${registrationValue(b.businessRegistrationNo) || '—'}`}
                state={state}
                stateText={state === 'Pending' ? 'BR pending (future venture)' : state}
                info={info}
              >
                <FileActions
                  info={info}
                  onPreview={() => preview(`BR certificate - ${name}`, b.brDocumentUrl, b.businessRegistrationNo)}
                  onDownload={() => download(`BR_${name}`, b.brDocumentUrl, b.businessRegistrationNo)}
                  onRemove={
                    canManage
                      ? () =>
                          confirmRemove(`the BR certificate of ${name}`) &&
                          run(() => participantsApi.updateBusinessProfile(participant.id, b.id, { brDocumentUrl: null, brDocumentName: null }), 'BR certificate removed.')
                      : null
                  }
                  removeLabel={`Remove BR certificate for ${name}`}
                />
                {canManage && (
                  <FilePick
                    label={`${info ? 'Replace' : 'Upload'} BR certificate for ${name}`}
                    text={info ? 'Replace' : 'Upload'}
                    disabled={busy}
                    onFile={(file) =>
                      withFile(file, 'The BR certificate', false, (dataUrl, fileName) =>
                        run(() => participantsApi.updateBusinessProfile(participant.id, b.id, { brDocumentUrl: dataUrl, brDocumentName: fileName }), 'BR certificate saved.'),
                      )
                    }
                  />
                )}
              </SlotCard>
            );
          })}

          {orgWithoutBusiness && (
            <SlotCard testId="br-slot" icon={Building2} kicker="Business registration (BR) certificate" title="No business profile yet" state="Missing" info={null}>
              <span className="text-[11px] text-slate-500">Add the business (with its BR certificate) in the Businesses tab.</span>
            </SlotCard>
          )}

          {isIndividual && (
            <SlotCard
              testId="identity-slot"
              icon={FileText}
              kicker="Identity document (NIC or passport)"
              title={participant.displayName}
              subtitle={`NIC: ${ind?.nic || 'Not recorded'}`}
              state={identityAttached ? 'Attached' : 'Missing'}
              info={nicInfo || passportInfo}
            >
              {nicInfo && (
                <FileActions
                  info={nicInfo}
                  onPreview={() => preview(`NIC - ${participant.displayName}`, ind.nicDocumentUrl, ind?.nic)}
                  onDownload={() => download(`NIC_${participant.displayName}`, ind.nicDocumentUrl, ind?.nic)}
                  onRemove={canManage ? removeParticipantFile('nicDocumentUrl', 'nicDocumentName', 'NIC copy') : null}
                  removeLabel="Remove NIC copy"
                />
              )}
              {passportInfo && (
                <FileActions
                  info={passportInfo}
                  onPreview={() => preview(`Passport - ${participant.displayName}`, ind.passportDocumentUrl)}
                  onDownload={() => download(`Passport_${participant.displayName}`, ind.passportDocumentUrl)}
                  onRemove={canManage ? removeParticipantFile('passportDocumentUrl', 'passportDocumentName', 'Passport copy') : null}
                  removeLabel="Remove passport copy"
                />
              )}
              {canManage && (
                <>
                  <FilePick
                    label={nicInfo ? 'Replace NIC copy' : 'Upload NIC copy'}
                    text={nicInfo ? 'Replace NIC' : 'Upload NIC'}
                    disabled={busy}
                    onFile={saveParticipantFile('nicDocumentUrl', 'nicDocumentName', 'NIC copy')}
                  />
                  <FilePick
                    label={passportInfo ? 'Replace passport copy' : 'Upload passport copy'}
                    text={passportInfo ? 'Replace passport' : 'Upload passport'}
                    disabled={busy}
                    onFile={saveParticipantFile('passportDocumentUrl', 'passportDocumentName', 'Passport copy')}
                  />
                </>
              )}
            </SlotCard>
          )}

          {isIndividual && (
            <SlotCard
              testId="photo-slot"
              icon={ImageIcon}
              kicker="Executive photo"
              title={participant.displayName}
              state={photoInfo ? 'Attached' : 'Optional'}
              info={photoInfo}
            >
              <FileActions
                info={photoInfo}
                onPreview={() => preview(`Photo - ${participant.displayName}`, ind.memberPictureUrl)}
                onDownload={() => download(`Photo_${participant.displayName}`, ind.memberPictureUrl)}
                onRemove={canManage ? removeParticipantFile('memberPictureUrl', 'memberPictureName', 'Photo') : null}
                removeLabel="Remove photo"
              />
              {canManage && (
                <FilePick
                  label={photoInfo ? 'Replace photo' : 'Upload photo'}
                  text={photoInfo ? 'Replace' : 'Upload'}
                  accept={PHOTO_ACCEPT}
                  disabled={busy}
                  onFile={saveParticipantFile('memberPictureUrl', 'memberPictureName', 'Photo', true)}
                />
              )}
            </SlotCard>
          )}

          <SlotCard
            testId="bank-slot"
            icon={Landmark}
            kicker="Bank statements (BR-015)"
            title={`Bank statements ${bankDocs.length} of ${MAX_BANK_STATEMENTS}`}
            subtitle={latestApp ? 'At least 1, up to 3' : 'Attached to the membership application'}
            state={bankDocs.length > 0 ? 'Attached' : 'Missing'}
            info={null}
          >
            <ul className="w-full space-y-1.5" aria-label="Bank statements">
              {bankDocs.map((d, i) => {
                const info = describeDocument(d.fileData, d.fileReference) || { name: d.fileReference, type: 'File', sizeLabel: '' };
                return (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 px-2 py-1">
                    <span className="text-[11px] text-slate-700 dark:text-slate-300 truncate">{`${i + 1}. ${documentLine(info)}`}</span>
                    <span className="flex items-center gap-1">
                      <FileActions
                        info={info}
                        onPreview={() => preview('Bank statement', d.fileData || d.fileReference)}
                        onDownload={() => download(`Bank_statement_${i + 1}`, d.fileData || d.fileReference)}
                        onRemove={
                          canManage
                            ? () => confirmRemove('this bank statement') && run(() => applicationsApi.deleteDocument(latestApp.id, d.id), 'Bank statement removed.')
                            : null
                        }
                        removeLabel={`Remove bank statement ${i + 1}`}
                      />
                      {canManage && (
                        <FilePick
                          label={`Replace bank statement ${i + 1}`}
                          text="Replace"
                          disabled={busy}
                          onFile={(file) =>
                            withFile(file, 'The bank statement', false, (dataUrl, name) =>
                              run(() => applicationsApi.replaceDocument(latestApp.id, d.id, { fileReference: name, fileData: dataUrl }), 'Bank statement replaced.'),
                            )
                          }
                        />
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
            {!latestApp ? (
              <span className="text-[11px] text-slate-500">Bank statements are attached to a membership application. None exists yet.</span>
            ) : bankDocs.length >= MAX_BANK_STATEMENTS ? (
              <span data-testid="bank-limit" className="text-[11px] text-slate-600 dark:text-slate-400">
                3 of 3 attached. Remove or replace one to add another.
              </span>
            ) : (
              canManage && <FilePick label="Add bank statement" text="Add bank statement" disabled={busy} onFile={addBankStatement} />
            )}
          </SlotCard>
        </div>
      </section>

      {/* 3. Supplementary documents table */}
      <section className="space-y-3" aria-labelledby="supplementary-title">
        <div className="flex items-center justify-between gap-3">
          <h4 id="supplementary-title" className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <FileText className="h-4 w-4 text-blue-600 dark:text-cyan-400" aria-hidden />
            Supplementary documents ({supplementary.length})
          </h4>
          {latestApp && canManage && (
            <Button type="button" size="sm" onClick={() => setIsUploadingNew(true)} className="gap-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" /> Upload document
            </Button>
          )}
        </div>

        {supplementary.length === 0 ? (
          <p className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-5 text-center text-xs text-slate-500">
            No supplementary documents.{latestApp ? ' Tax receipts, EPF/ETF, VAT or NBT forms and other papers can be uploaded here.' : ''}
          </p>
        ) : (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 overflow-x-auto">
            <table className="w-full text-left text-xs" data-testid="supplementary-table">
              <thead className="bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-2.5 px-3">Document</th>
                  <th className="py-2.5 px-3">File</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Size</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
                {supplementary.map((d) => {
                  const info = describeDocument(d.fileData, d.fileReference) || describeDocument(d.fileReference, d.fileReference);
                  const url = d.fileData || d.fileReference;
                  return (
                    <tr key={d.id}>
                      <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{label(d.type)}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] truncate max-w-[220px]">{info?.name || '-'}</td>
                      <td className="py-2.5 px-3">{info?.type || '-'}</td>
                      <td className="py-2.5 px-3">{info?.sizeLabel || '-'}</td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center justify-end gap-1">
                          <FileActions
                            info={info}
                            onPreview={() => preview(label(d.type), url, d.fileReference)}
                            onDownload={() => download(label(d.type), url, d.fileReference)}
                            onRemove={
                              canManage
                                ? () => confirmRemove(label(d.type)) && run(() => applicationsApi.deleteDocument(d.applicationId, d.id), 'Document removed.')
                                : null
                            }
                            removeLabel={`Remove ${label(d.type)}`}
                          />
                          {canManage && (
                            <FilePick
                              label={`Replace ${label(d.type)}`}
                              text="Replace"
                              disabled={busy}
                              onFile={(file) =>
                                withFile(file, 'The document', false, (dataUrl, name) =>
                                  run(() => applicationsApi.replaceDocument(d.applicationId, d.id, { fileReference: name, fileData: dataUrl }), 'Document replaced.'),
                                )
                              }
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Upload a document to the latest application */}
      {isUploadingNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-labelledby="upload-doc-title">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h4 id="upload-doc-title" className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <UploadCloud className="h-4 w-4 text-blue-600 dark:text-cyan-400" aria-hidden />
                Upload document
              </h4>
              <button type="button" onClick={() => setIsUploadingNew(false)} aria-label="Close" className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Document type</span>
                <select
                  value={newDoc.type}
                  onChange={(e) => setNewDoc((p) => ({ ...p, type: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                >
                  {DOCUMENT_TYPES.map((t) => (
                    <option key={t} value={t}>{label(t)}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">File (PDF, PNG or JPG, up to 10 MB)</span>
                <input
                  type="file"
                  accept={DOCUMENT_ACCEPT}
                  onChange={(e) => setNewDoc((p) => ({ ...p, file: e.target.files?.[0] || null, error: '' }))}
                  className="w-full text-xs"
                />
              </label>
              {newDoc.error && (
                <p role="alert" className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-medium">
                  <AlertCircle className="h-4 w-4 shrink-0" /> {newDoc.error}
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsUploadingNew(false)}>Cancel</Button>
              <LoadingButton type="button" size="sm" loading={busy} onClick={saveNewDocument}>
                <RefreshCw className="h-3.5 w-3.5 mr-1" /> Attach
              </LoadingButton>
            </div>
          </div>
        </div>
      )}

      <DocumentPreviewModal isOpen={Boolean(previewDoc)} onClose={() => setPreviewDoc(null)} doc={previewDoc} />
    </div>
  );
}
