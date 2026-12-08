import { lazy, Suspense, useState } from 'react';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';

// The ONLY entry point pages use. The dialog (and with it jsPDF, pdf.js, ExcelJS and the fonts) is a separate chunk
// that loads the first time the dialog opens, so no report code ships with the normal page bundles.
const ReportDialog = lazy(() => import('./ReportDialog'));

/**
 * <ReportButton report={definition} pageData={...} label="Print / Export" />
 * `report` comes from src/reports/definitions (they are small: only metadata; the heavy builders are imported lazily inside).
 */
export default function ReportButton({ report, pageData, label = 'Print / Export', variant = 'outline', size = 'sm', className = '', testId = 'report-button', disabled = false }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        className={`gap-1.5 ${className}`}
        disabled={disabled}
        data-testid={testId}
        onClick={() => {
          setMounted(true);
          setOpen(true);
        }}
      >
        <Printer className="h-3.5 w-3.5" /> {label}
      </Button>
      {mounted && (
        <Suspense fallback={null}>
          <ReportDialog open={open} onOpenChange={setOpen} report={report} pageData={pageData} />
        </Suspense>
      )}
    </>
  );
}
