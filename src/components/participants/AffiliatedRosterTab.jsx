import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Upload,
  FileSpreadsheet,
  FileText,
  Download,
  ExternalLink,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { StatusBadge } from '@/components/common/Common';
import {
  downloadAssociationExcelTemplate,
  downloadAssociationBlankPdf,
} from '@/lib/exportTemplates';
import { notify } from '@/components/common/AppDialog';

export default function AffiliatedRosterTab({
  participant,
  onOpenImportModal,
  onExportRoster,
  isExportingRoster,
}) {
  const [isDownloadingExcel, setIsDownloadingExcel] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const roster = participant?.affiliatedRoster || [];

  const handleDownloadExcel = async () => {
    try {
      setIsDownloadingExcel(true);
      await downloadAssociationExcelTemplate();
    } catch (err) {
      notify('Failed to download template: ' + (err.message || 'Error'));
    } finally {
      setIsDownloadingExcel(false);
    }
  };

  const handleDownloadPdf = () => {
    try {
      setIsDownloadingPdf(true);
      downloadAssociationBlankPdf(participant);
    } catch (err) {
      notify('Failed to download PDF: ' + (err.message || 'Error'));
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-6 pt-2">
      {/* Top Banner & Quick Actions */}
      <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-sky-400 border border-blue-200 dark:border-blue-800">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {participant.type === 'Organisation' ? 'Company Employee & Staff Directory' : 'Affiliated Member Roster'}
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
                    {roster.length} {participant.type === 'Organisation' ? (roster.length === 1 ? 'Employee' : 'Employees') : (roster.length === 1 ? 'Member' : 'Members')}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {participant.type === 'Organisation'
                    ? <>Staff and employee records registered under <strong className="text-slate-700 dark:text-slate-300">{participant.displayName}</strong></>
                    : <>Constituent individuals and member businesses registered under <strong className="text-slate-700 dark:text-slate-300">{participant.displayName}</strong></>}
                </p>
              </div>
            </div>

            {/* Actions Toolbar */}
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadExcel}
                disabled={isDownloadingExcel}
                className="h-8 text-xs gap-1.5 font-semibold border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shadow-xs"
                title="Download blank Excel spreadsheet template"
              >
                <Download className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" />
                <span>Blank Excel</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadPdf}
                disabled={isDownloadingPdf}
                className="h-8 text-xs gap-1.5 font-semibold border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shadow-xs"
                title="Download printable blank registration form (PDF)"
              >
                <FileText className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" />
                <span>Blank PDF</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={onExportRoster}
                disabled={isExportingRoster || roster.length === 0}
                className="h-8 text-xs gap-1.5 font-semibold border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer shadow-xs"
                title="Export pre-filled Excel roster of current members"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{isExportingRoster ? 'Exporting...' : 'Export Current Roster'}</span>
              </Button>

              <Button
                size="sm"
                onClick={onOpenImportModal}
                className="h-8 text-xs gap-1.5 font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-xs"
                title="Upload filled Excel sheet to add members"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{participant.type === 'Organisation' ? 'Upload Staff (Excel)' : 'Import Members (Excel)'}</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Roster Data Table */}
      {roster.length > 0 ? (
        <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/75 dark:bg-slate-800/50">
                  <TableHead className="w-12 text-center text-xs font-bold text-slate-600 dark:text-slate-400">#</TableHead>
                  <TableHead className="text-xs font-bold text-slate-600 dark:text-slate-400">Member Name / NIC</TableHead>
                  <TableHead className="text-xs font-bold text-slate-600 dark:text-slate-400">Designation / Position</TableHead>
                  <TableHead className="text-xs font-bold text-slate-600 dark:text-slate-400">Gender</TableHead>
                  <TableHead className="text-xs font-bold text-slate-600 dark:text-slate-400">Phone / WhatsApp</TableHead>
                  <TableHead className="text-xs font-bold text-slate-600 dark:text-slate-400">Email Address</TableHead>
                  <TableHead className="text-xs font-bold text-slate-600 dark:text-slate-400">DS Division</TableHead>
                  <TableHead className="text-xs font-bold text-slate-600 dark:text-slate-400">
                    GN Division (Grama Niladhari Vasama)
                  </TableHead>
                  <TableHead className="text-xs font-bold text-slate-600 dark:text-slate-400">Status</TableHead>
                  <TableHead className="w-16 text-right text-xs font-bold text-slate-600 dark:text-slate-400">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roster.map((member, idx) => (
                  <TableRow
                    key={member.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <TableCell className="text-center text-xs font-semibold text-slate-500">
                      {idx + 1}
                    </TableCell>
                    <TableCell>
                      <Link
                        to={`/participants/${member.id}`}
                        className="font-semibold text-xs text-blue-600 dark:text-sky-400 hover:underline flex items-center gap-1.5"
                      >
                        <span>{member.displayName}</span>
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </Link>
                      {member.identifier && (
                        <span className="text-[11px] text-slate-400 block font-mono">
                          {member.identifier}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300 border border-blue-200 dark:border-blue-900/60">
                        {member.designation || 'Staff Member'}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-slate-600 dark:text-slate-400">
                      {member.gender || '—'}
                    </TableCell>
                    <TableCell className="text-xs text-slate-700 dark:text-slate-300 font-mono">
                      {member.mobile || member.whatsappOrViber || '—'}
                    </TableCell>
                    <TableCell className="text-xs text-slate-600 dark:text-slate-400">
                      {member.email || '—'}
                    </TableCell>
                    <TableCell className="text-xs text-slate-700 dark:text-slate-300">
                      {member.dsDivision || '—'}
                    </TableCell>
                    <TableCell className="text-xs text-slate-700 dark:text-slate-300">
                      {member.gnDivision || '—'}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={member.status || 'Active'} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-xs">
                        <Link to={`/participants/${member.id}`}>View</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      ) : (
        /* Empty State */
        <Card className="border border-dashed border-slate-300 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 text-center py-12 px-4">
          <div className="max-w-md mx-auto space-y-4">
            <div className="h-14 w-14 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-sky-400 border border-blue-200 dark:border-blue-800 flex items-center justify-center mx-auto">
              <Users className="h-7 w-7" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                No Constituent Members Registered Yet
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                You can download the official blank entry template (Excel or printable PDF) to gather member records, and then upload the completed Excel roster at any time.
              </p>
            </div>

            <div className="flex items-center justify-center gap-2.5 pt-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadExcel}
                className="gap-1.5 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Blank Excel</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadPdf}
                className="gap-1.5 text-xs font-semibold"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Download Blank PDF</span>
              </Button>
              <Button
                size="sm"
                onClick={onOpenImportModal}
                className="gap-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{participant.type === 'Organisation' ? 'Upload Staff (Excel)' : 'Import Members (Excel)'}</span>
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

