import { useState, useMemo } from 'react';
import {
  CheckCircle2,
  DollarSign,
  Eye,
  FileSpreadsheet,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState, DetailSkeleton } from '@/components/common/Common';
import LobbyingActivityForm from '@/components/lobbying/LobbyingActivityForm';
import LobbyingActivityDetailModal from '@/components/lobbying/LobbyingActivityDetailModal';
import { useLobbyingActivities, useDeleteLobbyingActivity } from '@/hooks/useLobbyingActivities';
import { formatDate } from '@/lib/formatters';
import { askConfirm } from '@/components/common/AppDialog';

export default function LobbyingActivitiesPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedImportance, setSelectedImportance] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | 'view'
  const [activeRecord, setActiveRecord] = useState(null);

  const { data: activities, isLoading, isError } = useLobbyingActivities();
  const deleteMutation = useDeleteLobbyingActivity();

  const filteredActivities = useMemo(() => {
    if (!activities) return [];
    return activities.filter((a) => {
      const matchSearch =
        !searchTerm ||
        a.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.recordingCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.stakeholderOrgName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.stakeholderRepName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.policyArea?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchType = !selectedType || a.activityType === selectedType;
      const matchImportance = !selectedImportance || a.importanceLevel === selectedImportance;

      return matchSearch && matchType && matchImportance;
    });
  }, [activities, searchTerm, selectedType, selectedImportance]);

  // Aggregate Metrics
  const stats = useMemo(() => {
    if (!activities) return { totalActivities: 0, criticalCount: 0, approvedCount: 0, totalExpenditure: 0 };
    return activities.reduce(
      (acc, a) => {
        acc.totalActivities += 1;
        if (a.importanceLevel === 'Critical' || a.importanceLevel === 'High') acc.criticalCount += 1;
        if (a.approvalStatus === 'Approved') acc.approvedCount += 1;
        acc.totalExpenditure += Number(a.totalCost || 0);
        return acc;
      },
      { totalActivities: 0, criticalCount: 0, approvedCount: 0, totalExpenditure: 0 }
    );
  }, [activities]);

  const handleDelete = async (id) => {
    if (await askConfirm('Are you sure you want to remove this lobbying record? This will permanently delete its agenda and follow-up entries.')) {
      deleteMutation.mutate(id);
    }
  };

  const handleExportCSV = () => {
    if (!filteredActivities.length) return;
    const headers = [
      'Recording Code',
      'Activity Type',
      'Meeting Title',
      'Date',
      'Stakeholder Org',
      'Lead Representative',
      'Policy Area',
      'Importance',
      'Total Cost (LKR)',
      'Approval Status',
    ];
    const rows = filteredActivities.map((a) => [
      `"${a.recordingCode || ''}"`,
      `"${a.activityType || ''}"`,
      `"${(a.title || '').replace(/"/g, '""')}"`,
      `"${a.date || ''}"`,
      `"${(a.stakeholderOrgName || '').replace(/"/g, '""')}"`,
      `"${(a.stakeholderRepName || '').replace(/"/g, '""')}"`,
      `"${(a.policyArea || '').replace(/"/g, '""')}"`,
      `"${a.importanceLevel || ''}"`,
      Number(a.totalCost || 0),
      `"${a.approvalStatus || ''}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `SCCI_Lobbying_Registry_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-amber-500" />
            Lobbying & Strategic Networking MIS
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Section D Master Record: Track government lobbying, regulatory advocacy dialogues, and stakeholder bilateral engagements.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={!filteredActivities.length}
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
            <Plus className="w-3.5 h-3.5" /> Record Lobbying Activity
          </Button>
        </div>
      </div>

      {/* 4 Aggregate Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Recorded Activities</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats.totalActivities}</h3>
              <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">Section D Registry</p>
            </div>
            <div className="p-3 bg-amber-500/10 rounded-xl text-amber-500">
              <MessageSquare className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">High / Critical Priority</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats.criticalCount}</h3>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">Key Regulatory Focus</p>
            </div>
            <div className="p-3 bg-red-500/10 rounded-xl text-red-500">
              <ShieldAlert className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">CEO / Governance Approved</p>
              <h3 className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{stats.approvedCount}</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Fully Verified</p>
            </div>
            <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-500">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Direct Advocacy Spend</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                Rs. {Number(stats.totalExpenditure).toLocaleString('en-LK', { maximumFractionDigits: 0 })}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Meeting, Travel & Hospitality</p>
            </div>
            <div className="p-3 bg-cyan-500/10 rounded-xl text-cyan-500">
              <DollarSign className="w-5 h-5" />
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
              placeholder="Search by code, title, counterpart organisation, lead representative..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <div>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              <option value="">All Activity Types</option>
              <option value="PolicyAdvocacy">Policy Advocacy</option>
              <option value="LobbyingMeeting">Lobbying Meeting</option>
              <option value="NetworkingMeeting">Networking Meeting</option>
              <option value="PublicPrivateDialogue">Public-Private Dialogue</option>
              <option value="GovernmentDelegation">Government Delegation</option>
              <option value="StakeholderForum">Stakeholder Forum</option>
            </select>
          </div>

          <div>
            <select
              value={selectedImportance}
              onChange={(e) => setSelectedImportance(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              <option value="">All Importance Levels</option>
              <option value="Critical">Critical Priority</option>
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Data Table / List */}
      {isLoading ? (
        <DetailSkeleton />
      ) : isError ? (
        <EmptyState title="Error Loading Lobbying Data" description="Failed to retrieve lobbying records from PostgreSQL backend." />
      ) : !filteredActivities.length ? (
        <EmptyState
          title="No Lobbying Records Found"
          description="Record policy advocacy meetings, ministerial delegations, or stakeholder dialogues to populate Section D."
          actionLabel="Record New Lobbying Activity"
          onAction={() => {
            setActiveRecord(null);
            setModalMode('create');
          }}
        />
      ) : (
        <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase tracking-wider text-[11px]">
                  <th className="px-4 py-3 font-semibold">Recording Code</th>
                  <th className="px-4 py-3 font-semibold">Meeting Title & Type</th>
                  <th className="px-4 py-3 font-semibold">Stakeholder Counterpart</th>
                  <th className="px-4 py-3 font-semibold">Date & Venue</th>
                  <th className="px-4 py-3 font-semibold">Strategic Area</th>
                  <th className="px-4 py-3 font-semibold text-right">Direct Cost</th>
                  <th className="px-4 py-3 font-semibold text-center">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredActivities.map((act) => (
                  <tr
                    key={act.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3.5 font-mono text-amber-600 dark:text-amber-400 font-semibold whitespace-nowrap">
                      {act.recordingCode}
                    </td>
                    <td className="px-4 py-3.5 max-w-xs">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {act.title}
                      </div>
                      <div className="text-[11px] text-slate-500">{act.activityType}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {act.stakeholderOrgName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {act.stakeholderRepName} {act.stakeholderRepDesignation ? `(${act.stakeholderRepDesignation})` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="text-slate-700 dark:text-slate-300">{formatDate(act.date)}</div>
                      <div className="text-[11px] text-slate-500">{act.venuePlatform}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant="outline" className="text-[10px] bg-slate-100 dark:bg-slate-800">
                        {act.strategicAreaLinked || 'General Advocacy'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-medium text-slate-900 dark:text-slate-100">
                      Rs. {Number(act.totalCost || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          act.approvalStatus === 'Approved'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {act.approvalStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setActiveRecord(act);
                            setModalMode('view');
                          }}
                          className="h-7 w-7 p-0"
                          title="View Details & Agenda"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setActiveRecord(act);
                            setModalMode('edit');
                          }}
                          className="h-7 w-7 p-0"
                          title="Edit Activity"
                        >
                          <Pencil className="w-3.5 h-3.5 text-amber-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(act.id)}
                          className="h-7 w-7 p-0 text-red-500 hover:text-red-700"
                          title="Delete Activity"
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
                <MessageSquare className="w-5 h-5 text-amber-500" />
                {modalMode === 'create' ? 'Record New Lobbying & Advocacy Dialogue' : `Edit Dialogue: ${activeRecord?.recordingCode}`}
              </h2>
              <Button variant="ghost" size="sm" onClick={() => setModalMode(null)}>
                ✕
              </Button>
            </div>
            <LobbyingActivityForm
              initialData={modalMode === 'edit' ? activeRecord : null}
              onSuccess={() => setModalMode(null)}
            />
          </div>
        </div>
      )}

      {/* Modal for View */}
      {modalMode === 'view' && activeRecord && (
        <LobbyingActivityDetailModal
          activity={activeRecord}
          onClose={() => {
            setModalMode(null);
            setActiveRecord(null);
          }}
        />
      )}
    </div>
  );
}

