import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Renders the REAL generated PDF bytes with pdf.js (loaded only when the report dialog is open).
let pdfjsPromise;
function loadPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = Promise.all([import('pdfjs-dist/build/pdf.min.mjs'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]).then(
      ([lib, worker]) => {
        lib.GlobalWorkerOptions.workerSrc = worker.default;
        return lib;
      },
    );
  }
  return pdfjsPromise;
}

export default function PdfPreview({ bytes }) {
  const canvasRef = useRef(null);
  const boxRef = useRef(null);
  const [doc, setDoc] = useState(null);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState('fit');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let task = null;
    setError('');
    (async () => {
      try {
        const lib = await loadPdfjs();
        task = lib.getDocument({ data: new Uint8Array(bytes.slice(0)), isEvalSupported: false }) /* SEC-R1: no eval, so the CSP needs no 'unsafe-eval' */;
        const loaded = await task.promise;
        if (cancelled) return;
        setDoc(loaded);
        setPage((p) => Math.min(p, loaded.numPages));
      } catch (e) {
        if (!cancelled) setError(e?.message || 'The preview could not be shown.');
      }
    })();
    return () => {
      cancelled = true;
      if (task) task.destroy();
    };
  }, [bytes]);

  useEffect(() => {
    if (!doc || !canvasRef.current) return undefined;
    let cancelled = false;
    let task = null;
    (async () => {
      const p = await doc.getPage(page);
      if (cancelled) return;
      const base = p.getViewport({ scale: 1 });
      const boxW = (boxRef.current?.clientWidth || 600) - 24;
      const scale = zoom === 'fit' ? boxW / base.width : 96 / 72;
      const dpr = window.devicePixelRatio || 1;
      const vp = p.getViewport({ scale: scale * dpr });
      const canvas = canvasRef.current;
      canvas.width = vp.width;
      canvas.height = vp.height;
      canvas.style.width = `${vp.width / dpr}px`;
      canvas.style.height = `${vp.height / dpr}px`;
      task = p.render({ canvasContext: canvas.getContext('2d'), viewport: vp });
      try {
        await task.promise;
      } catch {
        /* a newer render replaced this one */
      }
    })();
    return () => {
      cancelled = true;
      if (task) task.cancel();
    };
  }, [doc, page, zoom]);

  const pages = doc?.numPages || 0;
  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="report-pdf-preview">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 px-3 py-2 text-xs">
        <div className="flex items-center gap-1">
          <Button type="button" size="icon" variant="outline" className="h-7 w-7" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <span data-testid="report-page-indicator" className="min-w-[88px] text-center font-semibold tabular-nums">
            {pages ? `Page ${page} of ${pages}` : '...'}
          </span>
          <Button type="button" size="icon" variant="outline" className="h-7 w-7" aria-label="Next page" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
        <Button type="button" size="sm" variant="outline" className="h-7 gap-1" data-testid="report-zoom" onClick={() => setZoom((z) => (z === 'fit' ? '100' : 'fit'))}>
          <ZoomIn className="h-3.5 w-3.5" /> {zoom === 'fit' ? 'Fit width' : '100%'}
        </Button>
      </div>
      <div ref={boxRef} className="min-h-0 flex-1 overflow-auto bg-slate-200/70 dark:bg-slate-950 p-3">
        {error ? (
          <p role="alert" className="text-xs text-rose-600">{error}</p>
        ) : (
          <canvas ref={canvasRef} data-testid="report-pdf-canvas" className="mx-auto block bg-white shadow-md" />
        )}
      </div>
    </div>
  );
}
