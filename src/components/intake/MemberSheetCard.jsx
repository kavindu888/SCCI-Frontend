import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Download, Eye, FileSpreadsheet, Loader2, Replace, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { askConfirm } from '@/components/common/AppDialog';
import { apiErrorMessage } from '@/api/client';
import * as registrationDocumentsApi from '@/api/registrationDocuments.api';
import { useDeleteMemberSheet, useMemberSheet, useReplaceMemberSheet, useUploadMemberSheet } from '@/hooks/useMemberSheet';
import { downloadAssociationExcelTemplate, downloadCorporateExcelTemplate } from '@/lib/exportTemplates';
import { formatBytes } from '@/lib/documentFiles';
import { MEMBER_SHEET_ACCEPT, WRONG_TEMPLATE_WARNING, checkMemberSheetFile, isInlineKind, isTableKind, memberSheetTemplateFor } from '@/lib/memberSheet';

// "Member / Organisation Details Sheet": the filled official template (Associate roster or Corporate intake sheet) kept
// with the registration. Shown for Association and Corporate registrations only, in Step 4, for both New Application
// and Existing Member Registration. Preview (table for Excel / CSV, inline for PDF / image), Download, Replace, Delete.

const saveBlob = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export function useMemberSheetActions(participantId, doc) {
  const [error, setError] = useState('');
  const download = async () => {
    try {
      setError('');
      saveBlob(await registrationDocumentsApi.fetchMemberSheetFile(participantId), doc.originalName);
    } catch (e) {
      setError(apiErrorMessage(e));
    }
  };
  return { download, error };
}

/** Preview: Excel / CSV as a table, PDF and images inline. */
export function MemberSheetPreview({ participantId, doc, onClose }) {
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    if (!doc) return undefined;
    let url = null;
    let cancelled = false;
    setState({ loading: true });
    (async () => {
      try {
        if (isTableKind(doc.kind)) {
          const table = await registrationDocumentsApi.previewMemberSheet(participantId);
          if (!cancelled) setState({ table });
        } else if (isInlineKind(doc.kind)) {
          const blob = await registrationDocumentsApi.fetchMemberSheetFile(participantId, true);
          url = URL.createObjectURL(blob);
          if (!cancelled) setState({ url, image: doc.kind !== 'pdf' });
        } else {
          setState({ error: 'This file type cannot be previewed here. Use Download to open it.' });
        }
      } catch (e) {
        if (!cancelled) setState({ error: apiErrorMessage(e) });
      }
    })();
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [doc, participantId]);

  if (!doc) return null;
  const { table } = state;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden flex flex-col gap-3" data-testid="member-sheet-preview">
        <DialogTitle className="text-sm font-bold">{doc.originalName}</DialogTitle>
        <DialogDescription className="text-xs">
          {table ? `${table.totalRows} data row${table.totalRows === 1 ? '' : 's'}${table.truncated ? ` (first ${table.rows.length} shown)` : ''}` : 'Details sheet preview'}
        </DialogDescription>
        {table?.warning && (
          <p role="alert" className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4" /> {table.warning}
          </p>
        )}
        <div className="min-h-[200px] flex-1 overflow-auto rounded-lg border border-slate-200 dark:border-slate-800">
          {state.loading && <p className="flex items-center gap-2 p-4 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading...</p>}
          {state.error && <p role="alert" className="p-4 text-sm text-rose-600">{state.error}</p>}
          {table && (
            <table className="w-full text-xs" data-testid="member-sheet-table">
              <thead className="sticky top-0 bg-slate-100 dark:bg-slate-900">
                <tr>{table.headers.map((h, i) => <th key={i} className="whitespace-nowrap px-2 py-1.5 text-left font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody>
                {table.rows.map((row, r) => (
                  <tr key={r} className="border-t border-slate-100 dark:border-slate-800">
                    {table.headers.map((_, c) => <td key={c} className="whitespace-nowrap px-2 py-1">{row[c] ?? ''}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {state.url && (state.image
            ? <img src={state.url} alt={doc.originalName} className="mx-auto max-h-[70vh] max-w-full object-contain" />
            : <iframe src={state.url} title={doc.originalName} className="h-[70vh] w-full bg-white" />)}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SheetLine({ doc }) {
  const rows = doc.rowCount != null ? `${doc.rowCount} row${doc.rowCount === 1 ? '' : 's'}` : null;
  return [doc.originalName, (doc.kind ?? '').toUpperCase(), formatBytes(doc.sizeBytes), rows].filter(Boolean).join(' · ');
}

export default function MemberSheetCard({ participant, canManage = true }) {
  const template = memberSheetTemplateFor(participant?.type);
  const participantId = participant?.id;
  const { data: doc, isLoading } = useMemberSheet(participantId, Boolean(template));
  const [error, setError] = useState('');
  const [previewing, setPreviewing] = useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const input = useRef(null);
  const upload = useUploadMemberSheet(participantId);
  const replace = useReplaceMemberSheet(participantId);
  const remove = useDeleteMemberSheet(participantId);
  const { download, error: downloadError } = useMemberSheetActions(participantId, doc);
  if (!template) return null;
  const busy = upload.isPending || replace.isPending || remove.isPending;

  const pick = (file) => {
    if (input.current) input.current.value = '';
    const problem = checkMemberSheetFile(file);
    setError(problem ?? '');
    if (problem) return;
    (doc ? replace : upload).mutate(file, { onError: (e) => { setError(apiErrorMessage(e)); return true; } });
  };

  const downloadTemplate = async () => {
    try {
      setDownloadingTemplate(true);
      await (template === 'Associate' ? downloadAssociationExcelTemplate : downloadCorporateExcelTemplate)();
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const del = async () => {
    if (!await askConfirm(`Delete the details sheet "${doc.originalName}"? The file is removed.`)) return;
    remove.mutate();
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-900/30" data-testid="member-sheet-card">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200/80 pb-2 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Member / Organisation Details Sheet</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              The filled {template} template. Excel, CSV, PDF, PNG or JPG, up to 10 MB. Optional.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={downloadTemplate}
          disabled={downloadingTemplate}
          data-testid="member-sheet-template-link"
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 underline-offset-2 hover:underline disabled:opacity-60 dark:text-cyan-300"
        >
          <Download className="h-3.5 w-3.5" /> Download blank template ({template})
        </button>
      </div>

      {isLoading && <p className="text-xs text-slate-500">Loading...</p>}

      {doc ? (
        <div className="space-y-2" data-testid="member-sheet-saved">
          <p className="text-sm font-semibold text-slate-900 dark:text-white" data-testid="member-sheet-line"><SheetLine doc={doc} /></p>
          {doc.warning && (
            <p role="alert" data-testid="member-sheet-warning" className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4" /> {doc.warning || WRONG_TEMPLATE_WARNING}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => setPreviewing(true)}><Eye className="h-3.5 w-3.5" /> Preview</Button>
            <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={download}><Download className="h-3.5 w-3.5" /> Download</Button>
            {canManage && (
              <>
                <Button type="button" size="sm" variant="outline" className="gap-1.5" disabled={busy} onClick={() => input.current?.click()}><Replace className="h-3.5 w-3.5" /> Replace</Button>
                <Button type="button" size="sm" variant="outline" className="gap-1.5 text-rose-600" disabled={busy} onClick={del}><Trash2 className="h-3.5 w-3.5" /> Delete</Button>
              </>
            )}
          </div>
        </div>
      ) : (
        !isLoading && canManage && (
          <Button type="button" size="sm" variant="outline" className="gap-1.5" disabled={busy} onClick={() => input.current?.click()}>
            {upload.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />} Upload details sheet
          </Button>
        )
      )}
      {!doc && !isLoading && !canManage && <p className="text-xs text-slate-500">No details sheet uploaded.</p>}

      <input
        ref={input}
        type="file"
        accept={MEMBER_SHEET_ACCEPT}
        className="sr-only"
        aria-label="Details sheet file"
        data-testid="member-sheet-input"
        onChange={(e) => pick(e.target.files?.[0] ?? null)}
      />
      {(error || downloadError) && <p role="alert" data-testid="member-sheet-error" className="text-xs font-medium text-rose-600 dark:text-rose-400">{error || downloadError}</p>}
      {previewing && doc && <MemberSheetPreview participantId={participantId} doc={doc} onClose={() => setPreviewing(false)} />}
    </div>
  );
}

/** One line for the Step 5 review: the saved file name with a Preview link (nothing when no sheet applies / is saved). */
export function MemberSheetReview({ participant }) {
  const template = memberSheetTemplateFor(participant?.type);
  const { data: doc } = useMemberSheet(participant?.id, Boolean(template));
  const [previewing, setPreviewing] = useState(false);
  if (!template) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60 sm:col-span-2" data-testid="member-sheet-review">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Member / Organisation Details Sheet</p>
      {doc ? (
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          <span data-testid="member-sheet-review-name">{doc.originalName}</span>{' '}
          <button type="button" onClick={() => setPreviewing(true)} data-testid="member-sheet-review-preview" className="text-xs font-semibold text-blue-700 underline dark:text-cyan-300">Preview</button>
          {doc.warning && <span className="ml-2 text-xs font-semibold text-amber-700 dark:text-amber-300">{doc.warning}</span>}
        </p>
      ) : (
        <p className="text-sm text-slate-600 dark:text-slate-300">None uploaded (optional)</p>
      )}
      {previewing && doc && <MemberSheetPreview participantId={participant.id} doc={doc} onClose={() => setPreviewing(false)} />}
    </div>
  );
}
