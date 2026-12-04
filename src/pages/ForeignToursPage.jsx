import { useState, useMemo } from 'react';
import {
  Calendar,
  CheckCircle2,
  DollarSign,
  Eye,
  FileSpreadsheet,
  Filter,
  Globe,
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
import ForeignTourForm from '@/components/tours/ForeignTourForm';
import ForeignTourDetailModal from '@/components/tours/ForeignTourDetailModal';
import { useForeignTours, useDeleteForeignTour } from '@/hooks/useForeignTours';
import { formatDate } from '@/lib/formatters';

export default function ForeignToursPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | 'view'
  const [activeRecord, setActiveRecord] = useState(null);

  const { data: tours, isLoading, isError } = useForeignTours();
  const deleteMutation = useDeleteForeignTour();

  const filteredTours = useMemo(() => {
    if (!tours) return [];
    return tours.filter((t) => {
      const matchSearch =
        !searchTerm ||
        t.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.tourCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.countryVisited?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.cityRegion?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.hostOrganisation?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchType = !selectedType || t.tourType === selectedType;
      const matchCountry = !selectedCountry || t.countryVisited === selectedCountry;

      return matchSearch && matchType && matchCountry;
    });
  }, [tours, searchTerm, selectedType, selectedCountry]);

  // Aggregate Metrics
  const stats = useMemo(() => {
    if (!tours) return { totalTours: 0, totalDelegates: 0, totalDealValue: 0, totalSurplus: 0 };
    return tours.reduce(
      (acc, t) => {
        acc.totalTours += 1;
        acc.totalDelegates += Number(t.totalParticipants || (t.participants ? t.participants.length : 0));
        acc.totalDealValue += Number(t.estimatedBusinessValue || 0);
        acc.totalSurplus += Number(t.surplusDeficit || 0);
        return acc;
      },
      { totalTours: 0, totalDelegates: 0, totalDealValue: 0, totalSurplus: 0 }
    );
  }, [tours]);

  const countriesList = useMemo(() => {
    if (!tours) return [];
    return Array.from(new Set(tours.map((t) => t.countryVisited).filter(Boolean)));
  }, [tours]);

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to remove this foreign tour record? All delegate passport entries will also be permanently deleted.')) {
      deleteMutation.mutate(id);
    }
  };

  const handleExportCSV = () => {
    if (!filteredTours.length) return;
    const headers = [
      'Tour Code',
      'Mission Title',
      'Type',
      'Country Visited',
      'Departure Date',
      'Return Date',
      'Duration (Days)',
      'Delegates',
      'Total Income (LKR)',
      'Total Expense (LKR)',
      'Net Surplus (LKR)',
      'Est. Business Value (LKR)',
      'Status',
    ];
    const rows = filteredTours.map((t) => [
      `"${t.tourCode || ''}"`,
      `"${(t.title || '').replace(/"/g, '""')}"`,
      `"${t.tourType || ''}"`,
      `"${t.countryVisited || ''}"`,
      `"${t.departureDate || ''}"`,
      `"${t.returnDate || ''}"`,
      Number(t.totalDurationDays || 1),
      Number(t.totalParticipants || (t.participants ? t.participants.length : 0)),
      Number(t.totalIncome || 0),
      Number(t.totalExpense || 0),
      Number(t.surplusDeficit || 0),
      Number(t.estimatedBusinessValue || 0),
      `"${t.approvalStatus || ''}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `SCCI_Foreign_Tours_Registry_${new Date().toISOString().split('T')[0]}.csv`);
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
            <Globe className="w-6 h-6 text-indigo-500" />
            Foreign Tours & Trade Delegations MIS
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Section F Master Record: International buyer delegations, technical study tours, and executive trade missions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={!filteredTours.length}
            className="text-xs h-9 gap-1.5 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" /> Export Manifest CSV
          </Button>
          <Button
            onClick={() => {
              setActiveRecord(null);
              setModalMode('create');
            }}
            className="text-xs h-9 gap-1.5 font-medium shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Record New Mission
          </Button>
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Foreign Tours</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats.totalTours}</h3>
              <p className="text-[11px] text-indigo-600 dark:text-indigo-400 mt-0.5">Section F Registry</p>
            </div>
            <div className="p-3 bg-indigo-500/10 rounded-xl text-indigo-500">
              <Globe className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Traveling Delegates</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats.totalDelegates}</h3>
              <p className="text-[11px] text-cyan-600 dark:text-cyan-400 mt-0.5">Sabaragamuwa MSMEs</p>
            </div>
            <div className="p-3 bg-cyan-500/10 rounded-xl text-cyan-500">
              <Users className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Est. B2B Pipeline</p>
              <h3 className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                Rs. {(stats.totalDealValue / 1000000).toFixed(1)}M
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Export Contracts & MoUs</p>
            </div>
            <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-500">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Net Chamber Surplus</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                Rs. {Number(stats.totalSurplus).toLocaleString('en-LK', { maximumFractionDigits: 0 })}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Tour Financial Contribution</p>
            </div>
            <div className="p-3 bg-purple-500/10 rounded-xl text-purple-500">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
        </Card>
      </div>

      {/* Filters and Search Bar */}
      <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search by mission code, title, country, host organization, or city..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              <option value="">All Mission Types</option>
              <option value="BusinessTradeDelegation">Trade Delegation</option>
              <option value="StudyTour">Technical Study Tour</option>
              <option value="InvestmentVisit">Investment Mission</option>
              <option value="ExhibitionVisit">Exhibition / Expo</option>
              <option value="LeisureTour">Leisure & Cultural</option>
            </select>
          </div>

          <div>
            <select
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              <option value="">All Destination Countries</option>
              {countriesList.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Data Table */}
      {isLoading ? (
        <DetailSkeleton />
      ) : isError ? (
        <EmptyState title="Error Loading Missions" description="Failed to retrieve foreign tours from database." />
      ) : !filteredTours.length ? (
        <EmptyState
          title="No Foreign Tours Recorded"
          description="Register trade delegations, technical study tours, or foreign buyer missions in Section F."
          actionLabel="Record New Foreign Mission"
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
                  <th className="px-4 py-3 font-semibold">Tour Code</th>
                  <th className="px-4 py-3 font-semibold">Mission Title & Type</th>
                  <th className="px-4 py-3 font-semibold">Destination</th>
                  <th className="px-4 py-3 font-semibold">Dates & Days</th>
                  <th className="px-4 py-3 font-semibold text-center">Delegates</th>
                  <th className="px-4 py-3 font-semibold text-right">Income</th>
                  <th className="px-4 py-3 font-semibold text-right">Surplus</th>
                  <th className="px-4 py-3 font-semibold text-center">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTours.map((t) => (
                  <tr
                    key={t.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3.5 font-mono text-indigo-600 dark:text-indigo-400 font-semibold whitespace-nowrap">
                      {t.tourCode}
                    </td>
                    <td className="px-4 py-3.5 max-w-xs">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {t.title}
                      </div>
                      <div className="text-[11px] text-slate-500">{t.tourType}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {t.countryVisited}
                      </div>
                      <div className="text-[11px] text-slate-500">{t.cityRegion || 'National'}</div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="text-slate-700 dark:text-slate-300">
                        {formatDate(t.departureDate)}
                      </div>
                      <div className="text-[11px] text-slate-500">{t.totalDurationDays || 1} Days</div>
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-slate-800 dark:text-slate-200">
                      {t.totalParticipants || (t.participants ? t.participants.length : 0)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-medium text-slate-900 dark:text-slate-100">
                      Rs. {Number(t.totalIncome || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                      Rs. {Number(t.surplusDeficit || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          t.approvalStatus === 'Approved'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {t.approvalStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setActiveRecord(t);
                            setModalMode('view');
                          }}
                          className="h-7 w-7 p-0"
                          title="View Mission Dossier"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setActiveRecord(t);
                            setModalMode('edit');
                          }}
                          className="h-7 w-7 p-0"
                          title="Edit Mission"
                        >
                          <Pencil className="w-3.5 h-3.5 text-indigo-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(t.id)}
                          className="h-7 w-7 p-0 text-red-500 hover:text-red-700"
                          title="Delete Mission"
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
                <Globe className="w-5 h-5 text-indigo-500" />
                {modalMode === 'create' ? 'Record Foreign Mission / Delegation' : `Edit: ${activeRecord?.tourCode}`}
              </h2>
              <Button variant="ghost" size="sm" onClick={() => setModalMode(null)}>
                ✕
              </Button>
            </div>
            <ForeignTourForm
              initialData={modalMode === 'edit' ? activeRecord : null}
              onSuccess={() => setModalMode(null)}
            />
          </div>
        </div>
      )}

      {/* Modal for View */}
      {modalMode === 'view' && activeRecord && (
        <ForeignTourDetailModal
          tour={activeRecord}
          onClose={() => {
            setModalMode(null);
            setActiveRecord(null);
          }}
        />
      )}
    </div>
  );
}

