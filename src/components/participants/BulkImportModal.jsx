import { useState, useRef } from 'react';
import {
  Upload,
  FileSpreadsheet,
  Download,
  AlertCircle,
  CheckCircle2,
  X,
  Building2,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useBulkImportParticipants } from '@/hooks/useParticipants';
import { downloadAssociationExcelTemplate } from '@/lib/exportTemplates';
import { cn } from '@/lib/utils';
import { notify } from '@/components/common/AppDialog';

export default function BulkImportModal({
  isOpen,
  onClose,
  parentParticipant = null,
  onSuccess,
}) {
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isDownloadingExcel, setIsDownloadingExcel] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const fileInputRef = useRef(null);

  const bulkImportMutation = useBulkImportParticipants({
    onSuccess: (data) => {
      setImportResult(data);
      if (onSuccess) onSuccess(data);
    },
  });

  if (!isOpen) return null;

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (
        droppedFile.name.endsWith('.xlsx') ||
        droppedFile.type ===
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      ) {
        setFile(droppedFile);
        setImportResult(null);
      } else {
        notify('Please upload a valid Excel spreadsheet (.xlsx)');
      }
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setImportResult(null);
    }
  };

  const handleDownloadExcelTemplate = async () => {
    try {
      setIsDownloadingExcel(true);
      await downloadAssociationExcelTemplate();
    } catch (err) {
      notify('Failed to download Excel template: ' + (err.message || 'Server error'));
    } finally {
      setIsDownloadingExcel(false);
    }
  };

  const handleUpload = () => {
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    if (parentParticipant?.id) {
      formData.append('parentParticipantId', parentParticipant.id);
    }
    bulkImportMutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-in fade-in"
        onClick={onClose}
      />

      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in zoom-in-95 duration-200">
          {/* Header */}
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-900/60">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {parentParticipant?.type === 'Organisation'
                    ? 'Upload Company Employee & Staff Details (Excel)'
                    : parentParticipant?.type === 'Association'
                    ? 'Upload Association Member Roster (Excel)'
                    : 'Bulk Database Import & Templates'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {parentParticipant?.type === 'Organisation'
                    ? `Upload spreadsheet with employee and staff details for ${parentParticipant.displayName}`
                    : parentParticipant?.type === 'Association'
                    ? `Upload spreadsheet with affiliated members under ${parentParticipant.displayName}`
                    : 'Import multiple participant records or download official blank templates'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="p-6 space-y-6">
            {/* Parent Organization Context if available */}
            {parentParticipant && (
              <div className="p-3.5 rounded-xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Building2 className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                  <span className="text-xs font-semibold text-blue-900 dark:text-blue-300">
                    {parentParticipant.type === 'Organisation' ? 'Target Company / Organisation:' : 'Target Association:'}
                  </span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {parentParticipant.displayName}
                  </span>
                </div>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200 font-mono">
                  {parentParticipant.identifier}
                </span>
              </div>
            )}

            {/* Template Download Section */}
            <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <Download className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                    Download Standard Excel Template
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {parentParticipant?.type === 'Organisation'
                      ? 'Download the formatted Excel sheet to fill employee and staff records'
                      : 'Download the formatted Excel sheet to fill member records'}
                  </p>
                </div>
              </div>

              <div className="pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleDownloadExcelTemplate}
                  disabled={isDownloadingExcel}
                  className="gap-2 text-xs font-semibold h-10 w-full sm:w-auto px-4 border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 cursor-pointer shadow-xs"
                >
                  {isDownloadingExcel ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                  )}
                  <span>Download Blank Standard Excel Template (.xlsx)</span>
                </Button>
              </div>

              {/* Required Columns Guide */}
              <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
                <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  Mandatory Template Columns:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Full Name *',
                    'NIC / ID',
                    'Designation / Position *',
                    'Gender (Male/Female)',
                    'Phone/WhatsApp *',
                    'Email',
                    'Address',
                    'DS Division',
                    'GN Division (Grama Niladhari Vasama)',
                  ].map((col) => (
                    <span
                      key={col}
                      className={cn(
                        'px-2 py-0.5 rounded-md text-[10px] font-semibold border',
                        col.includes('*')
                          ? 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      )}
                    >
                      {col}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Drag and Drop File Upload Area */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                'relative flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed transition-all cursor-pointer text-center',
                isDragging
                  ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                  : file
                  ? 'border-emerald-500 bg-emerald-50/30 dark:bg-emerald-950/20'
                  : 'border-slate-300 dark:border-slate-700 hover:border-slate-400 bg-slate-50/40 dark:bg-slate-900/30'
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={handleFileChange}
                className="hidden"
              />

              {file ? (
                <div className="space-y-2">
                  <div className="h-12 w-12 rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 mx-auto flex items-center justify-center shadow-xs">
                    <FileSpreadsheet className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {file.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {(file.size / 1024).toFixed(1)} KB &bull; Ready to process
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFile(null);
                      setImportResult(null);
                    }}
                    className="text-xs text-rose-500 hover:text-rose-700"
                  >
                    Remove File
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="h-12 w-12 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-sky-400 mx-auto flex items-center justify-center border border-blue-200 dark:border-blue-800">
                    <Upload className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Drag &amp; drop filled Excel file here, or{' '}
                      <span className="text-blue-600 dark:text-sky-400 underline">browse</span>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Only .xlsx spreadsheets created using the SCCI template format are accepted
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Results / Feedback */}
            {importResult && (
              <div
                className={cn(
                  'p-4 rounded-xl border space-y-2',
                  importResult.importedCount > 0
                    ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40'
                    : 'border-rose-200 bg-rose-50 dark:border-rose-800 dark:bg-rose-950/40'
                )}
              >
                <div className="flex items-center gap-2">
                  {importResult.importedCount > 0 ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
                  )}
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    {importResult.message}
                  </h4>
                </div>

                {importResult.errors?.length > 0 && (
                  <div className="text-xs space-y-1 pl-7 text-rose-700 dark:text-rose-300">
                    <p className="font-semibold">Skipped Rows:</p>
                    <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                      {importResult.errors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 flex items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="text-xs cursor-pointer"
            >
              {importResult?.importedCount > 0 ? 'Done' : 'Cancel'}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!file || bulkImportMutation.isPending}
              onClick={handleUpload}
              className="gap-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer"
            >
              {bulkImportMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Processing Records...</span>
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  <span>Import &amp; Insert Records</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

