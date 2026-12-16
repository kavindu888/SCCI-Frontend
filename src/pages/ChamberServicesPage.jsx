import { useState, useMemo } from 'react';
import {
  Briefcase,
  DollarSign,
  Eye,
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
import ChamberServiceForm from '@/components/chamberServices/ChamberServiceForm';
import ChamberServiceDetailModal from '@/components/chamberServices/ChamberServiceDetailModal';
import { useChamberServices, useDeleteChamberService } from '@/hooks/useChamberServices';
import { formatDate } from '@/lib/formatters';
import { askConfirm } from '@/components/common/AppDialog';

export default function ChamberServicesPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | 'view'
  const [activeRecord, setActiveRecord] = useState(null);

  const { data: services, isLoading, isError } = useChamberServices();
  const deleteMutation = useDeleteChamberService();

  const filteredServices = useMemo(() => {
    if (!services) return [];
    return services.filter((s) => {
      const matchSearch =
        !searchTerm ||
        s.programmeName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.recordingCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.venue?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.coordinatorName?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchCategory = !selectedCategory || s.category === selectedCategory;
      const matchDistrict = !selectedDistrict || s.district === selectedDistrict;

      return matchSearch && matchCategory && matchDistrict;
    });
  }, [services, searchTerm, selectedCategory, selectedDistrict]);

  // Aggregate Metrics
  const stats = useMemo(() => {
    if (!services) return { totalServices: 0, totalParticipants: 0, totalIncome: 0, totalSurplus: 0 };
    return services.reduce(
      (acc, s) => {
        acc.totalServices += 1;
        acc.totalParticipants += Number(s.totalParticipants || 0);
        acc.totalIncome += Number(s.totalIncome || 0);
        acc.totalSurplus += Number(s.surplusDeficit || 0);
        return acc;
      },
      { totalServices: 0, totalParticipants: 0, totalIncome: 0, totalSurplus: 0 }
    );
  }, [services]);

  const handleDelete = async (id) => {
    if (await askConfirm('Are you sure you want to delete this chamber service record?')) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) return <DetailSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Chamber Services MIS (Section B)"
        description="Comprehensive master register for business development activities, B2B matching sessions, and MSME support initiatives."
        actions={
          <Button
            onClick={() => {
              setActiveRecord(null);
              setModalMode('create');
            }}
            className="gap-2 font-medium shadow-xs"
          >
            <Plus className="h-4 w-4" /> Record New Service
          </Button>
        }
      />

      {/* Overview Analytics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Services</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30">
              <Briefcase className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{stats.totalServices}</div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Recorded activities</div>
        </Card>

        <Card className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Beneficiaries</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{stats.totalParticipants}</div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">MSME entrepreneurs served</div>
        </Card>

        <Card className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Revenue</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            Rs. {stats.totalIncome.toLocaleString('en-LK', { maximumFractionDigits: 0 })}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Grants & participant fees</div>
        </Card>

        <Card className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Net Surplus</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/30">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div
            className={`mt-2 text-2xl font-bold ${
              stats.totalSurplus >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            Rs. {stats.totalSurplus.toLocaleString('en-LK', { maximumFractionDigits: 0 })}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Surplus retained by SCCI</div>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by programme name, code, venue or coordinator..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/80 pl-9 pr-4 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/80 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          >
            <option value="">All Categories</option>
            <option value="Workshop">Workshop</option>
            <option value="Seminar">Seminar</option>
            <option value="TradeFair">Trade Fair</option>
            <option value="B2BMatching">B2B Matching</option>
            <option value="Consultation">Consultation</option>
          </select>
          <select
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/80 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          >
            <option value="">All Districts</option>
            <option value="Ratnapura">Ratnapura</option>
            <option value="Kegalle">Kegalle</option>
          </select>
        </div>
      </div>

      {/* Services Register Table */}
      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
        {filteredServices.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Programme Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Date & Venue</th>
                  <th className="py-3 px-4 text-center">Attendees</th>
                  <th className="py-3 px-4 text-right">Income (Rs.)</th>
                  <th className="py-3 px-4 text-right">Expense (Rs.)</th>
                  <th className="py-3 px-4 text-right">Surplus (Rs.)</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredServices.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">{s.recordingCode}</span>
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-semibold text-slate-900 dark:text-white truncate">{s.programmeName}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{s.projectName || s.fundingMethod}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px]">
                        {s.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      <div>{formatDate(s.date)}</div>
                      <div className="text-[10px] text-slate-400 dark:text-slate-500">{s.venue || s.district}</div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
                        <Users className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                        {s.totalParticipants}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-emerald-600 dark:text-emerald-400">
                      {Number(s.totalIncome || 0).toLocaleString('en-LK')}
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-amber-600 dark:text-amber-400">
                      {Number(s.totalExpense || 0).toLocaleString('en-LK')}
                    </td>
                    <td className="py-3 px-4 text-right font-bold">
                      <span
                        className={
                          Number(s.surplusDeficit || 0) >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-rose-600 dark:text-rose-400'
                        }
                      >
                        {Number(s.surplusDeficit || 0).toLocaleString('en-LK')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <Badge
                        variant={s.approvalStatus === 'Approved' ? 'success' : 'warning'}
                      >
                        {s.approvalStatus}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setActiveRecord(s);
                            setModalMode('view');
                          }}
                          className="h-7 w-7 p-0 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
                          title="View Details & Attach Attendees"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setActiveRecord(s);
                            setModalMode('edit');
                          }}
                          className="h-7 w-7 p-0 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                          title="Edit Service Record"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDelete(s.id)}
                          className="h-7 w-7 p-0 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                          title="Delete Service Record"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={Briefcase}
            title="No Chamber Services Recorded"
            description="Start recording business development programmes, workshops, and exhibitions."
          />
        )}
      </div>

      {/* Modal Dialog for Create / Edit Form */}
      {(modalMode === 'create' || modalMode === 'edit') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-6 shadow-2xl space-y-6 text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 mb-5">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {modalMode === 'create' ? 'Record New Chamber Service (MIS)' : 'Edit Chamber Service Record'}
              </h3>
              <Button size="sm" variant="ghost" onClick={() => setModalMode(null)}>
                Cancel
              </Button>
            </div>
            <ChamberServiceForm
              initialData={activeRecord}
              onSuccess={() => setModalMode(null)}
            />
          </div>
        </div>
      )}

      {/* Modal Dialog for View & Participant Management */}
      {modalMode === 'view' && activeRecord && (
        <ChamberServiceDetailModal
          service={activeRecord}
          onClose={() => setModalMode(null)}
        />
      )}
    </div>
  );
}
