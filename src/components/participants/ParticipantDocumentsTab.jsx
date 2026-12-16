import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Building2, CheckCircle2, Clock, Download, Eye, FileText, Plus, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import DocumentPreviewModal from '@/components/common/DocumentPreviewModal';
import ParticipantAvatar from '@/components/participants/ParticipantAvatar';
import { cn } from '@/lib/utils';
import { apiErrorMessage } from '@/api/client';
import * as participantsApi from '@/api/participants.api';
import {
  DOCUMENT_ACCEPT,
  PHOTO_ACCEPT,
  checkDocumentFile,
  describeDocument,
  documentLine,
  downloadDocument,
  readAsDataUrl,
} from '@/lib/documentFiles';
import { askConfirm } from '@/components/common/AppDialog';
import { chipTone } from '@/components/common/Chip';

// Mandatory before an application can be marked Eligible: the profile photo and the NIC copy (front, and the back if it is a
// second image) or passport copy of an individual, and the BR certificate of every business (a proposed / future venture may
// add it later). Up to 3 additional documents are optional, each with a typed name. For an existing member all are optional.

export const MAX_OTHER_DOCUMENTS = 3;

/** Named identity slots; they are not counted against the additional documents (the same list as the API). */
export const IDENTITY_SLOTS = ['NIC copy', 'NIC copy (back)', 'Passport copy'];
const identitySlotOf = (d) => IDENTITY_SLOTS.find((s) => s.toLowerCase() === String(d.label ?? '').trim().toLowerCase());

/** Same counts as the API's documentSummary: BR certificates + photo + other documents. */
export function documentSummaryOf(participant) {
  if (participant?.documentSummary) return participant.documentSummary;
  const br = (participant?.businessProfiles || []).filter((b) => b.brDocumentUrl).length;
  const photo = participant?.photoUrl ? 1 : 0;
  const other = (participant?.documents || []).length;
  return { total: br + photo + other, br, photo, other };
}

const BADGE = {
  Attached: chipTone('green'),
  Missing: chipTone('amber'),
  Pending: chipTone('blue'),
  Optional: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
};

function StateBadge({ state, children }) {
  const Icon = state === 'Attached' ? CheckCircle2 : state === 'Pending' ? Clock : state === 'Missing' ? AlertCircle : null;
  return (
    <span data-testid="slot-state" className={cn('inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0', BADGE[state])}>
      {Icon && <Icon className="h-3 w-3" aria-hidden />} {children ?? state}
    </span>
  );
}

/** Choose-file control with a real accessible name. */
function FilePick({ label, text, accept = DOCUMENT_ACCEPT, onFile, disabled }) {
  return (
    <label
      className={cn(
        'inline-flex h-7 items-center gap-1 rounded-md p-1 text-xs font-medium transition-colors',
        disabled ? 'text-slate-400 cursor-not-allowed' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer',
      )}
    >
      <input
        type="file"
        className="sr-only"
        accept={accept}
        aria-label={label}
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onFile(file);
        }}
      />
      <Upload className="h-3.5 w-3.5" aria-hidden /> {text}
    </label>
  );
}

function ViewButtons({ title, onPreview, onDownload }) {
  return (
    <>
      <Button size="sm" variant="ghost" onClick={onPreview} aria-label={`Preview ${title}`} className="h-7 text-xs text-blue-600 dark:text-cyan-400 gap-1 p-1">
        <Eye className="h-3.5 w-3.5" /> Preview
      </Button>
      <Button size="sm" variant="ghost" onClick={onDownload} aria-label={`Download ${title}`} className="h-7 text-xs text-emerald-600 dark:text-emerald-400 gap-1 p-1">
        <Download className="h-3.5 w-3.5" /> Download
      </Button>
    </>
  );
}

function RemoveButton({ label, onClick }) {
  return (
    <Button size="sm" variant="ghost" aria-label={label} onClick={onClick} className="h-7 text-xs text-rose-600 dark:text-rose-400 gap-1 p-1">
      <Trash2 className="h-3.5 w-3.5" /> Remove
    </Button>
  );
}

function SlotCard({ testId, icon: Icon, kicker, title, state, stateText, fileLine, media, children }) {
  return (
    <div data-testid={testId} className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/80 shadow-xs flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          {media || (
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5">
              <Icon className="h-4 w-4" aria-hidden />
            </div>
          )}
          <div className="min-w-0">
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">{kicker}</span>
            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{title}</p>
          </div>
        </div>
        <StateBadge state={state}>{stateText}</StateBadge>
      </div>
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs space-y-1.5">
        <p data-testid="slot-file" className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
          {fileLine || 'No file on record'}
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
  const [newName, setNewName] = useState('');
  const [newFile, setNewFile] = useState(null);
  const [fileKey, setFileKey] = useState(0);
  const [newError, setNewError] = useState('');

  if (!participant) return null;
  const businesses = participant.businessProfiles || [];
  const slots = participant.documentSlots || [];
  const allDocuments = participant.documents || [];
  const isIndividual = participant.type === 'Individual';
  const identityDocs = isIndividual ? allDocuments.filter(identitySlotOf) : [];
  const others = allDocuments.filter((d) => !identityDocs.includes(d));
  const historical = participant.entryMode === 'Historical';
  const hasIdentity = allDocuments.some((d) => /\b(NIC|passport|national identity)\b/i.test(d.label ?? ''));
  const summary = documentSummaryOf(participant);
  const atLimit = others.length >= MAX_OTHER_DOCUMENTS;

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['participant', participant.id] }),
      queryClient.invalidateQueries({ queryKey: ['participants'] }),
      queryClient.invalidateQueries({ queryKey: ['participant-photo', participant.id] }),
      queryClient.invalidateQueries({ queryKey: ['application'] }),
      queryClient.invalidateQueries({ queryKey: ['applications'] }),
    ]);
    onUpdated?.();
  };

  // Every change shows exactly one toast.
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

  const withFile = async (file, what, photo, save) => {
    const problem = checkDocumentFile(file, { what, photo });
    if (problem) {
      toast.error(problem);
      return;
    }
    await save(await readAsDataUrl(file), file.name);
  };

  const preview = (title, url) =>
    setPreviewDoc({
      title,
      url,
      participantName: participant.displayName,
      identifier: participant.identifier,
      type: url?.startsWith('data:application/pdf') ? 'application/pdf' : 'image/png',
    });
  const download = (title, url) => downloadDocument({ title, url });

  const brSlotFor = (b) => slots.find((s) => s.kind === 'BusinessRegistration' && s.businessProfileId === b.id);
  const orgSlot = slots.find((s) => s.kind === 'BusinessRegistration' && !s.businessProfileId);
  const photoInfo = describeDocument(participant.photoUrl, participant.photoName || 'Photo');

  const addOther = async () => {
    const name = newName.trim();
    if (!name) {
      setNewError('Type a name for the document, e.g. "Bank statement" or "NIC front".');
      return;
    }
    if (!newFile) {
      setNewError('Choose the file (PDF, PNG or JPG, up to 10 MB).');
      return;
    }
    const problem = checkDocumentFile(newFile, { what: `"${name}"` });
    if (problem) {
      setNewError(problem);
      return;
    }
    setNewError('');
    const fileData = await readAsDataUrl(newFile);
    const ok = await run(
      () => participantsApi.addDocument(participant.id, { label: name, fileName: newFile.name, fileData }),
      `"${name}" attached.`,
    );
    if (ok) {
      setNewName('');
      setNewFile(null);
      setFileKey((k) => k + 1);
    }
  };

  return (
    <div className="space-y-5" data-testid="documents-panel">
      <div data-testid="documents-summary" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          ['Documents on file', 'documents-total', summary.total],
          ['BR certificates', 'documents-br', summary.br],
          ['Photo', 'documents-photo', summary.photo],
          [`Other documents (max ${MAX_OTHER_DOCUMENTS})`, 'documents-other', Math.max(0, summary.other - identityDocs.length)],
        ].map(([label, id, value]) => (
          <div key={id} className="p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/80">
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">{label}</span>
            <span data-testid={id} className="text-lg font-bold text-slate-900 dark:text-white">
              {value}
            </span>
          </div>
        ))}
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        {historical
          ? 'All documents are optional for an existing member. PDF, PNG or JPG, up to 10 MB each.'
          : `Mandatory before the application can be marked Eligible: ${isIndividual ? 'the profile photo, the NIC copy or passport copy, and ' : ''}the BR certificate of every business (a proposed / future venture may add it later). PDF, PNG or JPG, up to 10 MB each.`}
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        {businesses.map((b) => {
          const slot = brSlotFor(b);
          const info = describeDocument(b.brDocumentUrl, b.brDocumentName || 'BR certificate');
          const name = b.businessName || b.tradingName || 'the business';
          const state = slot?.state || (b.brDocumentUrl ? 'Attached' : b.isFuture ? 'Pending' : 'Missing');
          return (
            <SlotCard
              key={b.id}
              testId="br-slot"
              icon={Building2}
              kicker="BR certificate (required)"
              title={name}
              state={state}
              stateText={state === 'Pending' ? 'BR pending (future venture)' : state}
              fileLine={documentLine(info)}
            >
              {info && (
                <ViewButtons
                  title={`BR certificate for ${name}`}
                  onPreview={() => preview(`BR certificate - ${name}`, b.brDocumentUrl)}
                  onDownload={() => download(`BR_${name}`, b.brDocumentUrl)}
                />
              )}
              {canManage && (
                <FilePick
                  label={`${info ? 'Replace' : 'Upload'} BR certificate for ${name}`}
                  text={info ? 'Replace' : 'Upload'}
                  disabled={busy}
                  onFile={(file) =>
                    withFile(file, 'The BR certificate', false, (dataUrl, fileName) =>
                      run(
                        () => participantsApi.updateBusinessProfile(participant.id, b.id, { brDocumentUrl: dataUrl, brDocumentName: fileName }),
                        'BR certificate saved.',
                      ),
                    )
                  }
                />
              )}
              {canManage && info && (
                <RemoveButton
                  label={`Remove BR certificate for ${name}`}
                  onClick={async () =>
                    await askConfirm('Remove the BR certificate? It will show as missing until a new file is uploaded.') &&
                    run(
                      () => participantsApi.updateBusinessProfile(participant.id, b.id, { brDocumentUrl: null, brDocumentName: null }),
                      'BR certificate removed.',
                    )
                  }
                />
              )}
            </SlotCard>
          );
        })}
        {orgSlot && (
          <SlotCard testId="br-slot" icon={Building2} kicker="BR certificate (required)" title={orgSlot.label} state="Missing">
            <span className="text-[11px] text-slate-500">Add the business profile with its BR certificate.</span>
          </SlotCard>
        )}

        <SlotCard
          testId="photo-slot"
          kicker={isIndividual && !historical ? 'Profile photo (mandatory)' : 'Member photo (optional)'}
          title={photoInfo ? 'Photo on file' : 'No photo (placeholder shown)'}
          state={photoInfo ? 'Attached' : isIndividual && !historical ? 'Missing' : 'Optional'}
          fileLine={documentLine(photoInfo)}
          media={<ParticipantAvatar participant={participant} size="md" testId="documents-avatar" />}
        >
          {photoInfo && (
            <ViewButtons title="photo" onPreview={() => preview('Member photo', participant.photoUrl)} onDownload={() => download('Member_photo', participant.photoUrl)} />
          )}
          {canManage && (
            <FilePick
              label={photoInfo ? 'Replace photo' : 'Upload photo'}
              text={photoInfo ? 'Replace' : 'Upload'}
              accept={PHOTO_ACCEPT}
              disabled={busy}
              onFile={(file) =>
                withFile(file, 'The photo', true, (dataUrl, fileName) => run(() => participantsApi.setPhoto(participant.id, dataUrl, fileName), 'Photo saved.'))
              }
            />
          )}
          {canManage && photoInfo && (
            <RemoveButton
              label="Remove photo"
              onClick={async () =>
                await askConfirm('Remove the photo? The placeholder avatar will be shown.') && run(() => participantsApi.removePhoto(participant.id), 'Photo removed.')
              }
            />
          )}
        </SlotCard>

        {isIndividual && IDENTITY_SLOTS.map((label) => {
          const doc = identityDocs.find((d) => identitySlotOf(d) === label);
          const info = doc ? describeDocument(doc.fileData, doc.fileName || label) : null;
          const needed = !historical && label === 'NIC copy' && !hasIdentity;
          const kind = label === 'NIC copy' ? (historical ? 'NIC copy (optional)' : 'NIC copy (mandatory, or a passport copy)')
            : label === 'Passport copy' ? 'Passport copy (for a passport holder)' : 'NIC copy, back (second image)';
          return (
            <SlotCard key={label} testId={`identity-slot-${label}`} icon={FileText} kicker={kind} title={label}
              state={doc ? 'Attached' : needed ? 'Missing' : 'Optional'} fileLine={documentLine(info)}>
              {info && <ViewButtons title={label} onPreview={() => preview(label, doc.fileData)} onDownload={() => download(label, doc.fileData)} />}
              {canManage && (
                <FilePick label={`${doc ? 'Replace' : 'Upload'} ${label}`} text={doc ? 'Replace' : 'Upload'} disabled={busy}
                  onFile={(file) =>
                    withFile(file, `The ${label}`, false, (fileData, fileName) =>
                      run(() => (doc
                        ? participantsApi.updateDocument(participant.id, doc.id, { label, fileData, fileName })
                        : participantsApi.addDocument(participant.id, { label, fileData, fileName })), `${label} saved.`),
                    )} />
              )}
              {canManage && doc && (
                <RemoveButton label={`Remove ${label}`}
                  onClick={async () => await askConfirm(`Remove "${label}"?`) && run(() => participantsApi.removeDocument(participant.id, doc.id), `${label} removed.`)} />
              )}
            </SlotCard>
          );
        })}
      </div>

      <section className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/80 p-4 space-y-3" aria-labelledby="other-docs-title">
        <div className="flex items-center justify-between">
          <h4 id="other-docs-title" className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wide flex items-center gap-2">
            <FileText className="h-4 w-4" aria-hidden /> Other documents
          </h4>
          <span data-testid="other-count" className="text-[11px] text-slate-500">
            {Math.min(others.length, MAX_OTHER_DOCUMENTS)} of {MAX_OTHER_DOCUMENTS} used (optional)
            {others.length > MAX_OTHER_DOCUMENTS ? `, ${others.length - MAX_OTHER_DOCUMENTS} more kept from before the limit` : ''}
          </span>
        </div>
        <p data-testid="other-count-note" className="text-[11px] text-slate-500">
          {isIndividual
            ? 'The limit counts the uploads on this list. The NIC copy, the passport copy, the BR certificate and the photo have their own places and are not counted.'
            : 'The limit counts every upload on this list. The BR certificate and the photo are not counted.'}
        </p>
        {others.length > 0 ? (
          <table data-testid="other-documents-table" className="w-full text-xs">
            <thead className="text-slate-500 text-left">
              <tr>
                <th className="py-1">Name</th>
                <th className="py-1">File</th>
                <th className="py-1">Size</th>
                <th className="py-1 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {others.map((d) => {
                const info = describeDocument(d.fileData, d.fileName || d.label);
                return (
                  <tr key={d.id} data-testid="other-document-row" className="border-t border-slate-100 dark:border-slate-800">
                    <td className="py-1.5 font-semibold text-slate-900 dark:text-white">{d.label}</td>
                    <td className="py-1.5 text-slate-600 dark:text-slate-400">{info ? `${info.name} · ${info.type}` : '—'}</td>
                    <td className="py-1.5 text-slate-600 dark:text-slate-400">{info?.sizeLabel}</td>
                    <td className="py-1.5">
                      <div className="flex flex-wrap justify-end items-center gap-1">
                        {info && <ViewButtons title={d.label} onPreview={() => preview(d.label, d.fileData)} onDownload={() => download(d.label, d.fileData)} />}
                        {canManage && (
                          <FilePick
                            label={`Replace ${d.label}`}
                            text="Replace"
                            disabled={busy}
                            onFile={(file) =>
                              withFile(file, `"${d.label}"`, false, (fileData, fileName) =>
                                run(() => participantsApi.updateDocument(participant.id, d.id, { label: d.label, fileData, fileName }), `"${d.label}" replaced.`),
                              )
                            }
                          />
                        )}
                        {canManage && (
                          <RemoveButton
                            label={`Remove ${d.label}`}
                            onClick={async () => await askConfirm(`Remove "${d.label}"?`) && run(() => participantsApi.removeDocument(participant.id, d.id), `"${d.label}" removed.`)}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p className="text-[11px] text-slate-500">No other documents. None are required.</p>
        )}

        {canManage &&
          (atLimit ? (
            <p data-testid="other-limit" className="text-xs text-amber-700 dark:text-amber-300">
              {MAX_OTHER_DOCUMENTS} of {MAX_OTHER_DOCUMENTS} used. Remove or replace one to add another.
            </p>
          ) : (
            <div data-testid="add-other-document" className="flex flex-wrap items-end gap-2 pt-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Document name
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  maxLength={100}
                  placeholder='e.g. "Bank statement"'
                  className="mt-1 block w-60 rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Document file
                <input key={fileKey} type="file" accept={DOCUMENT_ACCEPT} onChange={(e) => setNewFile(e.target.files?.[0] || null)} className="mt-1 block text-xs" />
              </label>
              <Button size="sm" onClick={addOther} disabled={busy} className="h-8 text-xs gap-1">
                <Plus className="h-3.5 w-3.5" aria-hidden /> Add document
              </Button>
            </div>
          ))}
        {newError && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {newError}
          </p>
        )}
      </section>

      <DocumentPreviewModal isOpen={Boolean(previewDoc)} onClose={() => setPreviewDoc(null)} doc={previewDoc} />
    </div>
  );
}
