import { useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Building2,
  Users,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  downloadAssociationExcelTemplate,
  downloadCorporateExcelTemplate,
} from '@/lib/exportTemplates';

export default function QuickFormTemplatesWidget() {
  const [downloadingKey, setDownloadingKey] = useState(null);
  const [error, setError] = useState('');

  const handleDownload = async (key, fn) => {
    try {
      setError('');
      setDownloadingKey(key);
      await fn();
    } catch (err) {
      setError(`The template could not be downloaded (${err?.response?.status ?? err?.message ?? 'error'}). Try again.`);
    } finally {
      setDownloadingKey(null);
    }
  };

  const templates = [
    {
      key: 'assoc-xlsx',
      title: 'Association & Workforce Roster Template',
      format: 'Microsoft Excel Spreadsheet (.xlsx)',
      badge: 'Association Bulk Template',
      badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
      icon: Users,
      iconColor: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800',
      description: 'Blank 9-column Excel roster: Full Name, NIC, Designation, Gender, Phone, Email, Address, DS Division and GN Division. The same columns the roster bulk import reads.',
      features: ['9 columns', 'Blank (header row only)', 'Bulk import column order'],
      fileName: 'SCCI_Association_Member_Roster_Template.xlsx',
      actionText: 'Download Association Excel (.xlsx)',
      action: downloadAssociationExcelTemplate,
    },
    {
      key: 'corp-xlsx',
      title: 'Corporate & Organisation Intake Template',
      format: 'Microsoft Excel Spreadsheet (.xlsx)',
      badge: 'Corporate / Org Template',
      badgeColor: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-sky-300 border-blue-300 dark:border-blue-800',
      icon: Building2,
      iconColor: 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-sky-400 border-blue-200 dark:border-blue-800',
      description: 'Blank 19-column Excel sheet with the Corporate & Organisation intake fields: registration, legal status, sector, address and divisions, contacts, the representative, employees and turnover.',
      features: ['19 intake fields', 'Blank (header row only)', 'Representative columns'],
      fileName: 'SCCI_Corporate_Organisation_Template.xlsx',
      actionText: 'Download Corporate Excel (.xlsx)',
      action: downloadCorporateExcelTemplate,
    },
  ];

  return (
    <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1423] shadow-sm dark:shadow-xl transition-colors">
      <CardContent className="pt-6 pb-6 space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <span className="h-5 w-1.5 rounded-full bg-emerald-500" />
            <div>
              <h3 className="text-sm font-bold font-roboto text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                Official Blank Excel Templates &amp; Quick Downloads
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 lowercase">
                  .xlsx only
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Standardized official Microsoft Excel (.xlsx) templates for Trade Associations and Corporate Enterprise onboarding
              </p>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800/80 w-fit flex items-center gap-1.5">
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            2 Official Sheets
          </span>
        </div>

        {/* Templates Grid - Exactly 2 Excel Sheets */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.map((t) => {
            const Icon = t.icon;
            const isLoading = downloadingKey === t.key;
            return (
              <div
                key={t.key}
                className="flex flex-col justify-between p-5 rounded-2xl border-2 border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-emerald-500/40 dark:hover:border-emerald-500/40 hover:shadow-md transition-all group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${t.iconColor}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          {t.format}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                          {t.title}
                        </h4>
                      </div>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${t.badgeColor} shrink-0`}>
                      {t.badge}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {t.features.map((feat) => (
                      <span
                        key={feat}
                        className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 px-2 py-0.5 rounded-md"
                      >
                        <CheckCircle2 className="h-2.5 w-2.5 text-emerald-500" />
                        {feat}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-200/80 dark:border-slate-800/80">
                  <Button
                    type="button"
                    variant="outline"
                    size="default"
                    disabled={isLoading}
                    data-testid={`download-${t.key}`}
                    onClick={() => handleDownload(t.key, t.action)}
                    className="w-full h-10 text-xs font-bold gap-2 cursor-pointer bg-white dark:bg-slate-800 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300 hover:border-emerald-300 dark:hover:border-emerald-700 shadow-xs transition-all"
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                    ) : (
                      <Download className="h-4 w-4 text-emerald-600" />
                    )}
                    <span>{isLoading ? 'Generating Excel File...' : t.actionText}</span>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
        {error && (
          <p role="alert" data-testid="template-error" className="mt-4 text-xs font-semibold text-rose-600">{error}</p>
        )}
      </CardContent>
    </Card>
  );
}
