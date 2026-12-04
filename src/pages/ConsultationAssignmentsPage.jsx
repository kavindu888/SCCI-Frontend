import { useState, useMemo } from 'react';
import {
  Activity,
  Calendar,
  CheckCircle2,
  DollarSign,
  Eye,
  FileSpreadsheet,
  Filter,
  Pencil,
  Plus,
  Search,
  Star,
  Stethoscope,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { PageHeader, EmptyState, DetailSkeleton } from '@/components/common/Common';
import ConsultationAssignmentForm from '@/components/consultation/ConsultationAssignmentForm';
import ConsultationAssignmentDetailModal from '@/components/consultation/ConsultationAssignmentDetailModal';
import { useConsultationAssignments, useDeleteConsultationAssignment } from '@/hooks/useConsultationAssignments';
import { formatDate } from '@/lib/formatters';

export default function ConsultationAssignmentsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | 'view'
  const [activeRecord, setActiveRecord] = useState(null);

  const { data: assignments, isLoading, isError } = useConsultationAssignments();
  const deleteMutation = useDeleteConsultationAssignment();

  const filteredAssignments = useMemo(() => {
    if (!assignments) return [];
    return assignments.filter((a) => {
      const matchSearch =
        !searchTerm ||
        a.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.recordingCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.clientBusinessName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.clientContactPerson?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.leadConsultantName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.sector?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchType = !selectedType || a.assignmentType === selectedType;
      const matchStatus = !selectedStatus || a.status === selectedStatus;

      return matchSearch && matchType && matchStatus;
    });
  }, [assignments, searchTerm, selectedType, selectedStatus]);

  // Aggregate Metrics
  const stats = useMemo(() => {
    if (!assignments) return { totalAssignments: 0, completedCount: 0, totalChamberMargin: 0, avgRating: 5 };
    let ratingSum = 0;
    const totals = assignments.reduce(
      (acc, a) => {
        acc.totalAssignments += 1;
        if (a.status === 'Completed') acc.completedCount += 1;
        acc.totalChamberMargin += Number(a.chamberServiceChargeMargin || a.grossSurplusDeficit || 0);
        ratingSum += Number(a.clientSatisfactionRating || 5);
        return acc;
      },
      { totalAssignments: 0, completedCount: 0, totalChamberMargin: 0 }
    );
    const avgRating = totals.totalAssignments > 0 ? (ratingSum / totals.totalAssignments).toFixed(1) : '5.0';
    return { ...totals, avgRating };
  }, [assignments]);

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this consultation assignment? All diagnostic logs and follow-up matrix records will be deleted.')) {
      deleteMutation.mutate(id);
    }
  };

  const handleExportCSV = () => {
    if (!filteredAssignments.length) return;
    const headers = [
      'Recording Code',
      'Assignment Title',
      'Type',
      'Client Enterprise',
      'District',
      'Lead Consultant',
      'Start Date',
      'Completion Date',
      'Invoiced Fee (LKR)',
      'Consultant Cost (LKR)',
      'Chamber Margin (LKR)',
      'Margin %',
      'Status',
    ];
    const rows = filteredAssignments.map((a) => [
      `"${a.recordingCode || ''}"`,
      `"${(a.title || '').replace(/"/g, '""')}"`,
      `"${a.assignmentType || ''}"`,
      `"${(a.clientBusinessName || '').replace(/"/g, '""')}"`,
      `"${a.district || ''}"`,
      `"${(a.leadConsultantName || '').replace(/"/g, '""')}"`,
      `"${a.startDate || ''}"`,
      `"${a.completionDate || ''}"`,
      Number(a.totalIncome || 0),
      Number(a.totalProfessionalFee || a.totalExpense || 0),
      Number(a.chamberServiceChargeMargin || a.grossSurplusDeficit || 0),
      Number(a.profitMarginPercent || 0),
      `"${a.status || ''}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `SCCI_Consultation_Assignments_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Stethoscope className="w-6 h-6 text-emerald-500" />
            Business Consultation & Diagnostics MIS
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Section G Master Record: Enterprise diagnostic assessments, lean manufacturing overhauls, and financial advisory assignments.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={!filteredAssignments.length}
            className="text-xs h-9 gap-1.5 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" /> Export CSV
          </Button>
          <Button
            onClick={() => {
              setActiveRecord(null);
              setModalMode('create');
            }}
            className="text-xs h-9 gap-1.5 font-medium shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" /> New Diagnostic Assignment
          </Button>
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Consultations</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats.totalAssignments}</h3>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">Section G Registry</p>
            </div>
            <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-500">
              <Stethoscope className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Completed Roadmaps</p>
              <h3 className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">{stats.completedCount}</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Full 16-Area Audit</p>
            </div>
            <div className="p-3 bg-blue-500/10 rounded-xl text-blue-500">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Retained Chamber Margin</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                Rs. {Number(stats.totalChamberMargin).toLocaleString('en-LK', { maximumFractionDigits: 0 })}
              </h3>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">Net Service Contribution</p>
            </div>
            <div className="p-3 bg-cyan-500/10 rounded-xl text-cyan-500">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Client Satisfaction</p>
              <h3 className="text-2xl font-bold text-amber-500 dark:text-amber-400 mt-1 flex items-center gap-1">
                {stats.avgRating} <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">5-Star Feedback Index</p>
            </div>
            <div className="p-3 bg-amber-500/10 rounded-xl text-amber-500">
              <Star className="w-5 h-5" />
            </div>
          </div>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search by code, title, client enterprise, lead consultant, or sector..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              <option value="">All Diagnostic Types</option>
              <option value="BusinessDiagnostic">Business Health Diagnostic</option>
              <option value="LeanManufacturing">Lean Operations</option>
              <option value="FinancialRestructuring">Financial Advisory</option>
              <option value="MarketStrategy">Export Market Strategy</option>
              <option value="QualityCertification">Quality & Standards</option>
              <option value="TaxComplianceAdvisory">Tax & Compliance</option>
              <option value="BusinessPlanDevelopment">Business Plan Feasibility</option>
            </select>
          </div>

          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              <option value="">All Statuses</option>
              <option value="Completed">Completed</option>
              <option value="InProgress">In Progress</option>
              <option value="DiagnosticPhase">Diagnostic Phase</option>
              <option value="Implementation">Implementation</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Data Table */}
      {isLoading ? (
        <DetailSkeleton />
      ) : isError ? (
        <EmptyState title="Error Loading Assignments" description="Failed to retrieve consultation records from database." />
      ) : !filteredAssignments.length ? (
        <EmptyState
          title="No Diagnostic Assignments Found"
          description="Register business consultation, lean manufacturing audits, or financial advisory assignments in Section G."
          actionLabel="Record Diagnostic Assignment"
          onAction={() => {
            setActiveRecord(null);
            setModalMode('create');
          }}
        />
      ) : (
        <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase tracking-wider text-[11px]">
                  <th className="px-4 py-3 font-semibold">Recording Code</th>
                  <th className="px-4 py-3 font-semibold">Assignment Title & Type</th>
                  <th className="px-4 py-3 font-semibold">Client Enterprise</th>
                  <th className="px-4 py-3 font-semibold">Consultant Lead</th>
                  <th className="px-4 py-3 font-semibold">Dates & Area</th>
                  <th className="px-4 py-3 font-semibold text-right">Invoiced Fee</th>
                  <th className="px-4 py-3 font-semibold text-right">Chamber Margin</th>
                  <th className="px-4 py-3 font-semibold text-center">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredAssignments.map((a) => (
                  <tr
                    key={a.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3.5 font-mono text-emerald-600 dark:text-emerald-400 font-semibold whitespace-nowrap">
                      {a.recordingCode}
                    </td>
                    <td className="px-4 py-3.5 max-w-xs">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {a.title}
                      </div>
                      <div className="text-[11px] text-slate-500">{a.assignmentType}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {a.clientBusinessName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {a.clientContactPerson} ({a.clientDesignation || 'Lead'})
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {a.leadConsultantName || 'SCCI Panel'}
                      </div>
                      <div className="text-[11px] text-slate-500">{a.consultantDesignation}</div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="text-slate-700 dark:text-slate-300">
                        {formatDate(a.startDate)}
                      </div>
                      <div className="text-[11px] text-slate-500">{a.district || 'Ratnapura'}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-medium text-slate-900 dark:text-slate-100">
                      Rs. {Number(a.totalIncome || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      Rs. {Number(a.chamberServiceChargeMargin || a.grossSurplusDeficit || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          a.status === 'Completed'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : a.status === 'InProgress'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {a.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setActiveRecord(a);
                            setModalMode('view');
                          }}
                          className="h-7 w-7 p-0"
                          title="View 16-Area Diagnostic Matrix"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setActiveRecord(a);
                            setModalMode('edit');
                          }}
                          className="h-7 w-7 p-0"
                          title="Edit Assignment"
                        >
                          <Pencil className="w-3.5 h-3.5 text-emerald-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(a.id)}
                          className="h-7 w-7 p-0 text-red-500 hover:text-red-700"
                          title="Delete Assignment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Modal for Create / Edit */}
      {(modalMode === 'create' || modalMode === 'edit') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-emerald-500" />
                {modalMode === 'create' ? 'Record Business Diagnostic Consultation' : `Edit: ${activeRecord?.recordingCode}`}
              </h2>
              <Button variant="ghost" size="sm" onClick={() => setModalMode(null)}>
                ✕
              </Button>
            </div>
            <ConsultationAssignmentForm
              initialData={modalMode === 'edit' ? activeRecord : null}
              onSuccess={() => setModalMode(null)}
            />
          </div>
        </div>
      )}

      {/* Modal for View */}
      {modalMode === 'view' && activeRecord && (
        <ConsultationAssignmentDetailModal
          assignment={activeRecord}
          onClose={() => {
            setModalMode(null);
            setActiveRecord(null);
          }}
        />
      )}
    </div>
  );
}

