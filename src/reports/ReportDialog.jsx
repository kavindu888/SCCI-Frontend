import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Loader2, Printer, RefreshCw } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useReportContext } from './useReportContext';
import client from '@/api/client';
import { todayDate } from '@/lib/dates';

// SEC-R1: reports are built in the browser, so the server is told when one is downloaded or printed (who / which report / format,
// never the content). Fire and forget: a failure here must never block the report.
const recordExport = (report, format, action) => {
  client.post('/audit/export', { report, format, action }).catch(() => {});
};

// One shared report dialog for every Print / Export button: options on the left, LIVE PREVIEW on the right.
// The preview is the real generated file (same generator, same bytes as Download and Print). pdf.js / ExcelJS / jsPDF /
// fonts load only when this dialog opens, because this whole module is lazy-loaded by ReportButton.

const PdfPreview = lazy(() => import('./preview/PdfPreview'));
const XlsxPreview = lazy(() => import('./preview/XlsxPreview'));

const DEBOUNCE_MS = 600;
const MIME = {
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  doc: 'application/msword',
};
const FORMAT_LABEL = { pdf: 'PDF', xlsx: 'Excel', doc: 'Word' };

const pad2 = (n) => String(n).padStart(2, '0');
const today = () => {
  const d = todayDate();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};

const storageKey = (id) => `scci.report.options.${id}`;
function loadSaved(report) {
  const base = {
    sections: report.sections.map((s) => s.id),
    format: report.formats[0],
    mode: 'colour',
    signatureMode: 'blank',
    sealMode: 'blank',
    includeSignature: report.signatureOptional ? false : true,
    includeCharts: false,
    ...(report.defaults || {}),
  };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(report.id)) || 'null');
    if (!saved) return base;
    const valid = new Set(report.sections.map((s) => s.id));
    return {
      ...base,
      ...saved,
      sections: (saved.sections || base.sections).filter((s) => valid.has(s)),
      format: report.formats.includes(saved.format) ? saved.format : base.format,
      ...(report.persistKeys ? {} : {}),
    };
  } catch {
    return base;
  }
}

function Radio({ name, value, current, onChange, children, disabled, testId }) {
  return (
    <label className={`flex items-center gap-2 text-xs ${disabled ? 'opacity-50' : 'cursor-pointer'}`}>
      <input type="radio" name={name} value={value} checked={current === value} disabled={disabled} onChange={() => onChange(value)} data-testid={testId} />
      {children}
    </label>
  );
}

function Group({ title, children, hint }) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{title}</legend>
      {children}
      {hint && <p className="text-[11px] text-amber-700 dark:text-amber-400">{hint}</p>}
    </fieldset>
  );
}

/**
 * report: see src/reports/definitions/*.js. data: whatever that report needs from the page (rows, filters ...);
 * loadData(options) in the definition may fetch more (date range reports).
 */
export default function ReportDialog({ open, onOpenChange, report, pageData }) {
  const ctx = useReportContext();
  const [options, setOptions] = useState(() => loadSaved(report));
  const [state, setState] = useState({ status: 'idle', result: null, error: '' });
  const seq = useRef(0);
  const dataCache = useRef(new Map());
  const frameRef = useRef(null);

  const hasSignatureImage = ctx.signatories.some((s) => s.signature);
  const hasSeal = Boolean(ctx.sealImage);
  const set = useCallback((patch) => setOptions((o) => ({ ...o, ...patch })), []);

  // keep options valid when settings change (no seal -> a seal print cannot stay selected)
  const effective = useMemo(
    () => ({
      ...options,
      sealMode: options.sealMode === 'print' && !hasSeal ? 'blank' : options.sealMode,
      signatureMode: options.signatureMode === 'digital' && !hasSignatureImage ? 'blank' : options.signatureMode,
    }),
    [options, hasSeal, hasSignatureImage],
  );

  useEffect(() => {
    if (!open) return;
    try {
      localStorage.setItem(storageKey(report.id), JSON.stringify(options));
    } catch {
      /* storage unavailable: options just are not remembered */
    }
  }, [open, options, report.id]);

  const optionsKey = JSON.stringify(effective);
  const runBuild = useCallback(
    async (id) => {
      setState((s) => ({ ...s, status: 'loading', error: '' }));
      try {
        let data = pageData;
        if (report.loadData) {
          const key = report.dataKey ? report.dataKey(effective) : 'default';
          if (!dataCache.current.has(key)) dataCache.current.set(key, report.loadData(effective, pageData));
          data = await dataCache.current.get(key).catch((e) => {
            dataCache.current.delete(key);
            throw e;
          });
        }
        if (effective.sections.length === 0 && report.sections.length > 0) throw Object.assign(new Error(`Tick at least one ${report.sectionNoun || 'section'}.`), { soft: true });
        const bytes = await report.build({ format: effective.format, ctx, data, options: effective, pageData });
        if (id !== seq.current) return; // a newer request replaced this one
        setState({ status: 'ready', result: { bytes, format: effective.format, optionsKey }, error: '' });
      } catch (e) {
        if (id !== seq.current) return;
        setState({ status: e?.soft ? 'empty' : 'error', result: null, error: e?.message || 'The report could not be generated.' });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [optionsKey, ctx.chamber, ctx.signatories, ctx.sealImage, ctx.generatedBy, pageData, report],
  );

  // live preview: renders when the dialog opens and re-renders (debounced) when any option changes; stale responses ignored
  useEffect(() => {
    if (!open || ctx.isLoading) return undefined;
    seq.current += 1;
    const id = seq.current;
    setState((s) => ({ ...s, status: 'loading' }));
    const timer = setTimeout(() => runBuild(id), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [open, ctx.isLoading, runBuild]);

  useEffect(() => {
    if (!open) {
      seq.current += 1;
      dataCache.current.clear();
      setState({ status: 'idle', result: null, error: '' });
    }
  }, [open]);

  const result = state.result;
  const fileName = `SCCI_${report.fileName}_${today()}.${effective.format}`;
  const download = () => {
    if (!result) return;
    const blob = new Blob([result.bytes], { type: MIME[result.format] });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SCCI_${report.fileName}_${today()}.${result.format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    recordExport(report.fileName, result.format, 'download');
  };
  const print = () => {
    if (!result || result.format !== 'pdf') return;
    // prints the previewed PDF in the browser's PDF viewer, never the app screen
    const url = URL.createObjectURL(new Blob([result.bytes], { type: MIME.pdf }));
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    frame.src = url;
    frame.onload = () => {
      try {
        frame.contentWindow.focus();
        frame.contentWindow.print();
      } catch {
        window.open(url, '_blank');
      }
      setTimeout(() => {
        frame.remove();
        URL.revokeObjectURL(url);
      }, 60_000);
    };
    frameRef.current = frame;
    document.body.appendChild(frame);
    recordExport(report.fileName, 'pdf', 'print');
  };

  const allIds = report.sections.map((s) => s.id);
  const allSelected = options.sections.length === allIds.length;
  const toggleSection = (id) =>
    set({ sections: allIds.filter((s) => (s === id ? !options.sections.includes(s) : options.sections.includes(s))) });
  const loading = state.status === 'loading';
  const stale = result && result.optionsKey !== optionsKey;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex h-[90vh] max-w-6xl flex-col gap-3 overflow-hidden p-0 sm:rounded-2xl"
        data-testid="report-dialog"
        aria-describedby="report-dialog-desc"
      >
        <DialogHeader className="border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-blue-600" /> {report.title}
          </DialogTitle>
          <DialogDescription id="report-dialog-desc">Choose what to include. The preview is the real file that Print and Download use.</DialogDescription>
        </DialogHeader>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-0 md:grid-cols-[320px_1fr]">
          {/* options */}
          <div className="space-y-4 overflow-y-auto border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 px-6 py-4" data-testid="report-options">
            {report.renderOptions && report.renderOptions({ options, set, pageData })}

            {report.sections.length > 0 && (
              <Group title={report.sectionsLabel || 'Sections'}>
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input type="checkbox" checked={allSelected} onChange={() => set({ sections: allSelected ? [] : allIds })} data-testid="report-select-all" />
                  Select all
                </label>
                {report.sections.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 pl-4 text-xs">
                    <input type="checkbox" checked={options.sections.includes(s.id)} onChange={() => toggleSection(s.id)} data-testid={`report-section-${s.id}`} />
                    {s.label}
                  </label>
                ))}
              </Group>
            )}

            <Group title="Format">
              {report.formats.map((f) => (
                <Radio key={f} name="format" value={f} current={options.format} onChange={(v) => set({ format: v })} testId={`report-format-${f}`}>
                  {f === 'xlsx' ? <FileSpreadsheet className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />} {FORMAT_LABEL[f]}
                </Radio>
              ))}
            </Group>

            <Group title="Colour mode">
              <Radio name="mode" value="colour" current={options.mode} onChange={(v) => set({ mode: v })} testId="report-mode-colour">Colour</Radio>
              <Radio name="mode" value="bw" current={options.mode} onChange={(v) => set({ mode: v })} testId="report-mode-bw">Black &amp; white</Radio>
            </Group>

            {report.charts && (
              <label className="flex items-center gap-2 text-xs font-semibold">
                <input type="checkbox" checked={Boolean(options.includeCharts)} onChange={(e) => set({ includeCharts: e.target.checked })} data-testid="report-include-charts" />
                Include charts
              </label>
            )}

            {report.signatureOptional && (
              <label className="flex items-center gap-2 text-xs font-semibold">
                <input type="checkbox" checked={options.includeSignature} onChange={(e) => set({ includeSignature: e.target.checked })} data-testid="report-include-signature" />
                Include signature block
              </label>
            )}

            {(!report.signatureOptional || options.includeSignature) && (
              <>
                <Group title="Signature" hint={!hasSignatureImage ? 'Upload a signature image in Settings to print it digitally.' : ''}>
                  <Radio name="signature" value="digital" current={effective.signatureMode} disabled={!hasSignatureImage} onChange={(v) => set({ signatureMode: v })} testId="report-signature-digital">
                    Digital signature image
                  </Radio>
                  <Radio name="signature" value="blank" current={effective.signatureMode} onChange={(v) => set({ signatureMode: v })} testId="report-signature-blank">
                    Leave blank for manual signing
                  </Radio>
                </Group>
                <Group title="Seal" hint={!hasSeal ? 'Upload a seal image in Settings to print it.' : ''}>
                  <Radio name="seal" value="print" current={effective.sealMode} disabled={!hasSeal} onChange={(v) => set({ sealMode: v })} testId="report-seal-print">
                    Print seal image
                  </Radio>
                  <Radio name="seal" value="blank" current={effective.sealMode} onChange={(v) => set({ sealMode: v })} testId="report-seal-blank">
                    Leave a blank circle for a manual stamp
                  </Radio>
                </Group>
              </>
            )}
          </div>

          {/* live preview */}
          <div className="relative flex min-h-[320px] min-w-0 flex-col" data-testid="report-preview-pane">
            {state.status === 'error' && (
              <div role="alert" className="m-4 rounded-lg border border-rose-200 bg-rose-50 dark:bg-rose-950/30 p-4 text-xs text-rose-700 dark:text-rose-300" data-testid="report-preview-error">
                <p className="font-semibold">The preview could not be generated.</p>
                <p className="mt-1">{state.error}</p>
                <Button type="button" size="sm" variant="outline" className="mt-3 gap-1" data-testid="report-retry" onClick={() => runBuild(seq.current)}>
                  <RefreshCw className="h-3.5 w-3.5" /> Retry
                </Button>
              </div>
            )}
            {state.status === 'empty' && (
              <p className="m-4 text-xs text-slate-600 dark:text-slate-300" data-testid="report-preview-empty">{state.error}</p>
            )}
            {result && state.status !== 'error' && state.status !== 'empty' && (
              <Suspense fallback={null}>
                {result.format === 'pdf' && <PdfPreview bytes={result.bytes} />}
                {result.format === 'xlsx' && <XlsxPreview bytes={result.bytes} />}
                {result.format === 'doc' && (
                  <p className="m-4 text-xs text-slate-600 dark:text-slate-300" data-testid="report-doc-notice">Preview not available for Word. Download to view it.</p>
                )}
              </Suspense>
            )}
            {(loading || (stale && state.status === 'ready')) && state.status !== 'error' && (
              <div className="absolute inset-0 flex items-start justify-center bg-white/55 dark:bg-slate-900/55 pt-24" data-testid="report-preview-loading" role="status">
                <span className="flex items-center gap-2 rounded-full bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold shadow">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Updating preview...
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-800 px-6 py-3">
          <span className="mr-auto truncate text-[11px] text-slate-500" data-testid="report-filename">{fileName}</span>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} data-testid="report-close">Close</Button>
          <Button type="button" variant="outline" className="gap-1.5" disabled={!result || stale || loading || effective.format !== 'pdf'} onClick={print} data-testid="report-print" title={effective.format !== 'pdf' ? 'Printing uses the PDF. Choose PDF to print.' : undefined}>
            <Printer className="h-3.5 w-3.5" /> Print
          </Button>
          <Button type="button" className="gap-1.5" disabled={!result || stale || loading} onClick={download} data-testid="report-download">
            <Download className="h-3.5 w-3.5" /> Download
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
