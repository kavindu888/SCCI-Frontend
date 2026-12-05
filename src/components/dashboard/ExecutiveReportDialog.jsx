import { useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Download, FileText } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/formatters';
import { SCCI_LOGO_DATA_URL } from '@/lib/chamberLogo';
import { useChamber } from '@/hooks/useChamber';
import { useHistoricalReport } from '@/hooks/useDashboard';
import { chamberContactLine, chamberLegalLine, CHAMBER_NOT_CONFIGURED } from '@/lib/chamber';
import ChamberNotConfiguredNotice from '@/components/common/ChamberNotConfiguredNotice';
import { DashboardError, DashboardLoading } from './DashboardStates';

// P6-7: Date-Range Audit Report. The numbers come from GET /api/dashboard/historical-report for the chosen range
// (the metrics service; definitions in PHASE6_CHANGES.md). The chamber name and the signatories come from the
// settings. Nothing in here is sample data: if the API cannot answer, the report cannot be produced.

const iso = (d) => d.toISOString().slice(0, 10);

function presetRange(preset) {
  const today = new Date();
  if (preset === 'this-year') return [`${today.getFullYear()}-01-01`, iso(today)];
  if (preset === 'last-year') return [`${today.getFullYear() - 1}-01-01`, `${today.getFullYear() - 1}-12-31`];
  const start = new Date(today);
  start.setFullYear(today.getFullYear() - 1);
  return [iso(start), iso(today)];
}

/** The report as sections of [label, value] rows: one source for the preview, the PDF and the Word file. */
function reportSections(r) {
  const a = r.activity;
  const p = r.position;
  return [
    {
      title: `Activity from ${formatDate(r.period.startDate)} to ${formatDate(r.period.endDate)}`,
      rows: [
        ['Applications submitted', a.applicationsSubmitted, 'applicationsSubmitted'],
        ['Applications approved by the Board', a.boardApproved, 'boardApproved'],
        ['Applications not approved', a.notApproved, 'notApproved'],
        ['New members (joined in the period)', a.newMembers, 'newMembers'],
        ['Members deactivated', a.deactivated, 'deactivated'],
        ['Records deleted', a.deleted, 'deleted'],
        ['Net growth (new - deactivated - deleted)', a.netGrowth, 'netGrowth'],
      ],
    },
    {
      title: `Position on ${formatDate(p.asOf)}`,
      rows: [
        ['Chamber roll (Active + Grace)', p.chamberRoll, 'chamberRoll'],
        ['Active', p.active, 'active'],
        ['Grace', p.grace, 'grace'],
        ['Arrears', p.arrears, 'arrears'],
        ['Pending deactivation', p.pendingDeactivation, 'pendingDeactivation'],
        ['Deactivated', p.deactivated, 'positionDeactivated'],
        ['Intake pipeline (open applications)', p.intakePipeline, 'intakePipeline'],
        ['Next-gen youth (% of roll)', `${p.youthPercent}%`, 'youthPercent'],
        ["Women's wing (% of roll)", `${p.womenPercent}%`, 'womenPercent'],
      ],
    },
    { title: 'Sector composition (chamber-roll businesses)', rows: p.sectors.map((s) => [s.label, `${s.count} (${s.percent}%)`]) },
    { title: 'Enterprise scale distribution', rows: p.scales.map((s) => [s.label, `${s.count} (${s.percent}%)`]) },
    { title: 'Clubs (current enrolments)', rows: p.clubs.map((c) => [c.name, `${c.total} (male ${c.male}, female ${c.female})`]) },
  ];
}

const escapeHtml = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

export default function ExecutiveReportDialog({ open, onOpenChange, user }) {
  const { chamber } = useChamber();
  const [preset, setPreset] = useState('last-12');
  const [[startDate, endDate], setRange] = useState(() => presetRange('last-12'));
  const rangeError = startDate && endDate && startDate > endDate ? 'The start date must be on or before the end date.' : '';
  const query = useHistoricalReport({ startDate, endDate }, { enabled: open && !rangeError && Boolean(startDate && endDate) });
  const report = query.data;
  const name = report?.chamber?.name?.trim() || CHAMBER_NOT_CONFIGURED;
  const signatories = (report?.signatories ?? []).filter((s) => s.name?.trim());
  const fileBase = `Audit_Report_${startDate}_to_${endDate}`;
  const velocity = report?.activity?.velocity ?? [];

  const choosePreset = (value) => {
    setPreset(value);
    if (value !== 'custom') setRange(presetRange(value));
  };

  const handleDownloadPdf = () => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    try {
      doc.addImage(SCCI_LOGO_DATA_URL, 'JPEG', 10, 6, 18, 18);
    } catch {
      /* the logo is optional */
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(name.toUpperCase(), 115, 12, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(chamberLegalLine(chamber), 115, 17, { align: 'center' });
    doc.text(chamberContactLine(chamber), 115, 21, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`Date-Range Audit Report: ${formatDate(startDate)} to ${formatDate(endDate)}`, 105, 31, { align: 'center' });
    let y = 36;
    for (const section of reportSections(report)) {
      autoTable(doc, {
        startY: y,
        head: [[section.title, '']],
        body: section.rows.map(([label, value]) => [label, String(value)]),
        theme: 'grid',
        styles: { fontSize: 8 },
        headStyles: { fillColor: [30, 58, 138] },
        columnStyles: { 1: { halign: 'right', cellWidth: 55 } },
      });
      y = doc.lastAutoTable.finalY + 5;
    }
    autoTable(doc, {
      startY: y,
      head: [['Month', 'Submitted', 'Board approved']],
      body: velocity.map((m) => [`${m.month} ${m.year}`, String(m.submitted), String(m.approved)]),
      theme: 'grid',
      styles: { fontSize: 8 },
      headStyles: { fillColor: [30, 58, 138] },
    });
    y = doc.lastAutoTable.finalY + 22;
    if (y > 270) {
      doc.addPage();
      y = 30;
    }
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    signatories.forEach((s, i) => {
      const x = i === 0 ? 20 : 130;
      if (s.signature) {
        try {
          doc.addImage(s.signature, 'PNG', x, y - 12, 30, 10);
        } catch {
          /* an unreadable signature image is skipped */
        }
      }
      doc.line(x, y, x + 55, y);
      doc.text(s.name, x, y + 5);
      doc.text(s.title || '', x, y + 9);
    });
    if (signatories.length === 0) doc.text('Signatories not configured (Admin Settings, Signatories).', 20, y);
    doc.setFontSize(7);
    doc.text(`Generated ${new Date().toLocaleString('en-GB')} by ${user?.name ?? 'user'}`, 14, 290);
    doc.save(`${fileBase}.pdf`);
  };

  const handleDownloadWord = () => {
    const sections = reportSections(report)
      .map(
        (s) =>
          `<h3>${escapeHtml(s.title)}</h3><table border="1" cellpadding="4" cellspacing="0" width="100%">${s.rows
            .map(([l, v]) => `<tr><td>${escapeHtml(l)}</td><td align="right">${escapeHtml(v)}</td></tr>`)
            .join('')}</table>`
      )
      .join('');
    const months = `<h3>Month by month</h3><table border="1" cellpadding="4" cellspacing="0" width="100%"><tr><th>Month</th><th>Submitted</th><th>Board approved</th></tr>${velocity
      .map((m) => `<tr><td>${escapeHtml(`${m.month} ${m.year}`)}</td><td>${m.submitted}</td><td>${m.approved}</td></tr>`)
      .join('')}</table>`;
    const sigs = signatories.length
      ? `<table width="100%"><tr>${signatories
          .map((s) => `<td><br/><br/>______________________<br/>${escapeHtml(s.name)}<br/>${escapeHtml(s.title)}</td>`)
          .join('')}</tr></table>`
      : '<p>Signatories not configured (Admin Settings, Signatories).</p>';
    const html = `<html><head><meta charset="utf-8"><title>${escapeHtml(fileBase)}</title></head><body style="font-family:Arial">
<h2 style="text-align:center">${escapeHtml(name.toUpperCase())}</h2>
<p style="text-align:center;font-size:9pt">${escapeHtml(chamberLegalLine(chamber))}<br/>${escapeHtml(chamberContactLine(chamber))}</p>
<h3 style="text-align:center">Date-Range Audit Report: ${escapeHtml(formatDate(startDate))} to ${escapeHtml(formatDate(endDate))}</h3>
${sections}${months}${sigs}<p style="font-size:8pt">Generated ${escapeHtml(new Date().toLocaleString('en-GB'))}</p></body></html>`;
    const blob = new Blob(['﻿', html], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileBase}.doc`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" data-testid="audit-report-dialog">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-blue-600" /> Date-Range Audit Report
          </DialogTitle>
          <DialogDescription>Choose the range. The numbers are counted by the server for exactly that range.</DialogDescription>
        </DialogHeader>
        <ChamberNotConfiguredNotice needSignatories />

        <div className="flex flex-wrap items-end gap-3 text-xs">
          <label className="flex flex-col gap-1 font-semibold">
            Period
            <select
              data-testid="report-preset"
              value={preset}
              onChange={(e) => choosePreset(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5"
            >
              <option value="last-12">Last 12 months</option>
              <option value="this-year">This calendar year</option>
              <option value="last-year">Last calendar year</option>
              <option value="custom">Custom range</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 font-semibold">
            From
            <input
              type="date"
              data-testid="report-start"
              value={startDate}
              onChange={(e) => {
                setPreset('custom');
                setRange([e.target.value, endDate]);
              }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5"
            />
          </label>
          <label className="flex flex-col gap-1 font-semibold">
            To
            <input
              type="date"
              data-testid="report-end"
              value={endDate}
              onChange={(e) => {
                setPreset('custom');
                setRange([startDate, e.target.value]);
              }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5"
            />
          </label>
        </div>

        {rangeError ? (
          <p role="alert" className="text-xs text-rose-600">{rangeError}</p>
        ) : query.isLoading ? (
          <DashboardLoading rows={3} />
        ) : query.isError || !report ? (
          <DashboardError message="The report could not be produced for this range." onRetry={query.refetch} />
        ) : (
          <div className="space-y-4 text-xs" data-testid="report-preview">
            <p className="text-center font-bold text-sm" data-testid="report-chamber">{name}</p>
            {reportSections(report).map((s) => (
              <div key={s.title}>
                <h3 className="font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">{s.title}</h3>
                <table className="w-full">
                  <tbody>
                    {s.rows.map(([label, value, key]) => (
                      <tr key={label} className="border-t border-slate-100 dark:border-slate-800">
                        <td className="py-1">{label}</td>
                        <td className="py-1 text-right font-bold tabular-nums" data-testid={key ? `report-${key}` : undefined}>
                          {value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
            <div>
              <h3 className="font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">Signatories</h3>
              {signatories.length ? (
                <p data-testid="report-signatories">{signatories.map((s) => `${s.name}${s.title ? `, ${s.title}` : ''}`).join(' • ')}</p>
              ) : (
                <p className="text-amber-700">Signatories not configured (Admin Settings, Signatories).</p>
              )}
            </div>
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button type="button" data-testid="report-word" disabled={!report || Boolean(rangeError) || query.isFetching} onClick={handleDownloadWord} className="gap-1.5">
            <Download className="h-3.5 w-3.5" /> Word
          </Button>
          <Button type="button" data-testid="report-pdf" disabled={!report || Boolean(rangeError) || query.isFetching} onClick={handleDownloadPdf} className="gap-1.5">
            <Download className="h-3.5 w-3.5" /> PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
