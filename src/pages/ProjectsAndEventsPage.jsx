import { useState, useMemo } from 'react';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  DollarSign,
  Eye,
  FileSpreadsheet,
  Filter,
  FolderKanban,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { PageHeader, EmptyState, DetailSkeleton } from '@/components/common/Common';
import ProjectAndEventForm from '@/components/projects/ProjectAndEventForm';
import ProjectAndEventDetailModal from '@/components/projects/ProjectAndEventDetailModal';
import { useProjectsAndEvents, useDeleteProjectAndEvent } from '@/hooks/useProjectsAndEvents';
import { formatDate } from '@/lib/formatters';

export default function ProjectsAndEventsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | 'view'
  const [activeRecord, setActiveRecord] = useState(null);

  const { data: projects, isLoading, isError } = useProjectsAndEvents();
  const deleteMutation = useDeleteProjectAndEvent();

  const filteredProjects = useMemo(() => {
    if (!projects) return [];
    return projects.filter((p) => {
      const matchSearch =
        !searchTerm ||
        p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.projectCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.donorName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.projectManagerName?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchType = !selectedType || p.type === selectedType;
      const matchStatus = !selectedStatus || p.status === selectedStatus;

      return matchSearch && matchType && matchStatus;
    });
  }, [projects, searchTerm, selectedType, selectedStatus]);

  // Aggregate Metrics
  const stats = useMemo(() => {
    if (!projects) return { totalProjects: 0, totalBudget: 0, totalDisbursed: 0, totalBeneficiaries: 0 };
    return projects.reduce(
      (acc, p) => {
        acc.totalProjects += 1;
        acc.totalBudget += Number(p.totalProjectBudget || 0);
        acc.totalDisbursed += Number(p.actualExpense || 0);
        acc.totalBeneficiaries += Number(p.actualBeneficiaries || 0);
        return acc;
      },
      { totalProjects: 0, totalBudget: 0, totalDisbursed: 0, totalBeneficiaries: 0 }
    );
  }, [projects]);

  const totalBalanceAvailable = stats.totalBudget - stats.totalDisbursed;

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to remove this project record? This will also remove all its milestone activities.')) {
      deleteMutation.mutate(id);
    }
  };

  const handleExportCSV = () => {
    if (!filteredProjects.length) return;
    const headers = [
      'Project Code',
      'Project Name',
      'Type',
      'Donor / Funding Agency',
      'Start Date',
      'End Date',
      'Total Budget (LKR)',
      'Actual Expense (LKR)',
      'Balance Available (LKR)',
      'Status',
    ];
    const rows = filteredProjects.map((p) => [
      `"${p.projectCode || ''}"`,
      `"${(p.name || '').replace(/"/g, '""')}"`,
      `"${p.type || ''}"`,
      `"${(p.donorName || '').replace(/"/g, '""')}"`,
      `"${p.startDate || ''}"`,
      `"${p.endDate || ''}"`,
      Number(p.totalProjectBudget || 0),
      Number(p.actualExpense || 0),
      Number(p.balanceAvailable || 0),
      `"${p.status || ''}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `SCCI_Projects_Registry_${new Date().toISOString().split('T')[0]}.csv`);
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
            <FolderKanban className="w-6 h-6 text-emerald-500" />
            Projects & Events Management System
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Section E Master Record: Donor-funded development projects, public initiatives, flagship expos, and business awards.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={!filteredProjects.length}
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
            <Plus className="w-3.5 h-3.5" /> Add Project or Event
          </Button>
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Portfolio Projects</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats.totalProjects}</h3>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">Section E Registry</p>
            </div>
            <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-500">
              <FolderKanban className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Budget Value</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                Rs. {(stats.totalBudget / 1000000).toFixed(2)}M
              </h3>
              <p className="text-[11px] text-cyan-600 dark:text-cyan-400 mt-0.5">Grants & Counterparts</p>
            </div>
            <div className="p-3 bg-cyan-500/10 rounded-xl text-cyan-500">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Available Balance</p>
              <h3 className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                Rs. {(totalBalanceAvailable / 1000000).toFixed(2)}M
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Liquidity to Disburse</p>
            </div>
            <div className="p-3 bg-purple-500/10 rounded-xl text-purple-500">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Actual Beneficiaries</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                {stats.totalBeneficiaries.toLocaleString()}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">MSMEs & Individuals</p>
            </div>
            <div className="p-3 bg-blue-500/10 rounded-xl text-blue-500">
              <Users className="w-5 h-5" />
            </div>
          </div>
        </Card>
      </div>

      {/* Search & Filters */}
      <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search by code, project name, donor/partner, lead manager..."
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
              <option value="">All Project Types</option>
              <option value="DevelopmentProject">Development Project</option>
              <option value="EventOrActivity">Flagship Event / Expo</option>
              <option value="GovernmentProject">Government Project</option>
              <option value="CorporateCSR">Corporate CSR</option>
              <option value="ExhibitionTradeFair">Exhibition & Trade Fair</option>
              <option value="AwardCeremony">Award Ceremony</option>
            </select>
          </div>

          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Planning">Planning</option>
              <option value="Completed">Completed</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Data Table */}
      {isLoading ? (
        <DetailSkeleton />
      ) : isError ? (
        <EmptyState title="Error Loading Projects" description="Failed to retrieve projects and events from database." />
      ) : !filteredProjects.length ? (
        <EmptyState
          title="No Projects or Events Recorded"
          description="Register donor-funded development projects, public initiatives, or industrial expos in Section E."
          actionLabel="Add First Project"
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
                  <th className="px-4 py-3 font-semibold">Project Code</th>
                  <th className="px-4 py-3 font-semibold">Name & Type</th>
                  <th className="px-4 py-3 font-semibold">Donor / Partner</th>
                  <th className="px-4 py-3 font-semibold">Duration & Area</th>
                  <th className="px-4 py-3 font-semibold text-right">Total Budget</th>
                  <th className="px-4 py-3 font-semibold text-right">Disbursed</th>
                  <th className="px-4 py-3 font-semibold text-right">Balance</th>
                  <th className="px-4 py-3 font-semibold text-center">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredProjects.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3.5 font-mono text-emerald-600 dark:text-emerald-400 font-semibold whitespace-nowrap">
                      {p.projectCode}
                    </td>
                    <td className="px-4 py-3.5 max-w-xs">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {p.name}
                      </div>
                      <div className="text-[11px] text-slate-500">{p.type}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {p.donorName || 'Chamber Funded'}
                      </div>
                      <div className="text-[11px] text-slate-500">{p.fundingMethod}</div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="text-slate-700 dark:text-slate-300">
                        {formatDate(p.startDate)} ({p.durationMonths || 1} mo)
                      </div>
                      <div className="text-[11px] text-slate-500">{p.district || 'Sabaragamuwa'}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-medium text-slate-900 dark:text-slate-100">
                      Rs. {Number(p.totalProjectBudget || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-slate-500 dark:text-slate-400">
                      Rs. {Number(p.actualExpense || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      Rs. {Number(p.balanceAvailable || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          p.status === 'Active'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : p.status === 'Completed'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setActiveRecord(p);
                            setModalMode('view');
                          }}
                          className="h-7 w-7 p-0"
                          title="View Project Dossier"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setActiveRecord(p);
                            setModalMode('edit');
                          }}
                          className="h-7 w-7 p-0"
                          title="Edit Project"
                        >
                          <Pencil className="w-3.5 h-3.5 text-emerald-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(p.id)}
                          className="h-7 w-7 p-0 text-red-500 hover:text-red-700"
                          title="Delete Project"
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
                <FolderKanban className="w-5 h-5 text-emerald-500" />
                {modalMode === 'create' ? 'Add New Project / Event Record' : `Edit: ${activeRecord?.projectCode}`}
              </h2>
              <Button variant="ghost" size="sm" onClick={() => setModalMode(null)}>
                ✕
              </Button>
            </div>
            <ProjectAndEventForm
              initialData={modalMode === 'edit' ? activeRecord : null}
              onSuccess={() => setModalMode(null)}
            />
          </div>
        </div>
      )}

      {/* Modal for View */}
      {modalMode === 'view' && activeRecord && (
        <ProjectAndEventDetailModal
          project={activeRecord}
          onClose={() => {
            setModalMode(null);
            setActiveRecord(null);
          }}
        />
      )}
    </div>
  );
}

