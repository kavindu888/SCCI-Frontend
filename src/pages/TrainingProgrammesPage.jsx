import { useState, useMemo } from 'react';
import {
  Award,
  Eye,
  GraduationCap,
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
import TrainingProgrammeForm from '@/components/training/TrainingProgrammeForm';
import TrainingProgrammeDetailModal from '@/components/training/TrainingProgrammeDetailModal';
import { useTrainingProgrammes, useDeleteTrainingProgramme } from '@/hooks/useTrainingProgrammes';
import { formatDate } from '@/lib/formatters';
import { askConfirm } from '@/components/common/AppDialog';

export default function TrainingProgrammesPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | 'view'
  const [activeProgramme, setActiveProgramme] = useState(null);

  const { data: programmes, isLoading } = useTrainingProgrammes();
  const deleteMutation = useDeleteTrainingProgramme();

  const filteredProgrammes = useMemo(() => {
    if (!programmes) return [];
    return programmes.filter((p) => {
      const matchSearch =
        !searchTerm ||
        p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.programmeCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.coordinatorName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.resourcePersonName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.venue?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchCategory = !selectedCategory || p.category === selectedCategory;
      const matchStatus = !selectedStatus || p.status === selectedStatus;

      return matchSearch && matchCategory && matchStatus;
    });
  }, [programmes, searchTerm, selectedCategory, selectedStatus]);

  // Aggregate Metrics
  const stats = useMemo(() => {
    if (!programmes || programmes.length === 0) {
      return { totalCourses: 0, totalTrainees: 0, avgCompletionRate: 0, totalSurplus: 0 };
    }
    const totalCourses = programmes.length;
    let totalTrainees = 0;
    let totalCompleted = 0;
    let totalSurplus = 0;

    programmes.forEach((p) => {
      totalTrainees += Number(p.registeredParticipants || 0);
      totalCompleted += Number(p.completedParticipants || 0);
      totalSurplus += Number(p.surplusDeficit || 0);
    });

    const avgCompletionRate =
      totalTrainees > 0 ? Number(((totalCompleted / totalTrainees) * 100).toFixed(1)) : 0;

    return { totalCourses, totalTrainees, avgCompletionRate, totalSurplus };
  }, [programmes]);

  const handleDelete = async (id) => {
    if (await askConfirm('Are you sure you want to delete this training programme master record?')) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) return <DetailSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Training Academy Master Register (Section C)"
        description="Comprehensive directory of enterprise management diplomas, technical certifications, and specialized skills development courses."
        actions={
          <Button
            onClick={() => {
              setActiveProgramme(null);
              setModalMode('create');
            }}
            className="gap-2 font-medium shadow-xs"
          >
            <Plus className="h-4 w-4" /> Register Training Programme
          </Button>
        }
      />

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Courses</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30">
              <GraduationCap className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{stats.totalCourses}</div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Conducted & ongoing tracks</div>
        </Card>

        <Card className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Trainees</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{stats.totalTrainees}</div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Enrolled participants</div>
        </Card>

        <Card className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Completion Rate</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30">
              <Award className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">{stats.avgCompletionRate}%</div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Average graduation rate</div>
        </Card>

        <Card className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Academy Net Surplus</span>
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
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">After teaching & venue costs</div>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by course name, code, resource person, or venue..."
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
            <option value="CertificateCourse">Certificate Course</option>
            <option value="Diploma">Diploma</option>
            <option value="SkillsDevelopment">Skills Development</option>
            <option value="Workshop">Workshop</option>
            <option value="Seminar">Seminar</option>
          </select>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/80 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          >
            <option value="">All Statuses</option>
            <option value="Upcoming">Upcoming</option>
            <option value="Ongoing">Ongoing</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Programmes Table */}
      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
        {filteredProgrammes.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1150px] text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Course Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Duration & Hours</th>
                  <th className="py-3 px-4">Resource Person</th>
                  <th className="py-3 px-4 text-center">Trainees (Pass %)</th>
                  <th className="py-3 px-4 text-right">Revenue (Rs.)</th>
                  <th className="py-3 px-4 text-right">Cost (Rs.)</th>
                  <th className="py-3 px-4 text-right">Surplus (Rs.)</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredProgrammes.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">{p.programmeCode}</span>
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-semibold text-slate-900 dark:text-white truncate">{p.name}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{p.venue || 'SCCI Training Complex'}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px]">
                        {p.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      <div>{p.duration || formatDate(p.startDate)}</div>
                      <div className="text-[10px] text-slate-400 dark:text-slate-500">{p.totalTrainingHours} Total Hours</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-[140px] truncate">
                      <div className="truncate font-semibold text-slate-900 dark:text-white">{p.resourcePersonName || '-'}</div>
                      <div className="text-[10px] text-blue-600 dark:text-blue-400 font-mono">
                        Fee: Rs. {Number(p.totalResourceFee || 0).toLocaleString('en-LK')}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {p.completedParticipants} / {p.registeredParticipants}
                      </div>
                      <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.2 text-[10px] text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-200 dark:border-emerald-800/40">
                        {p.completionRate}%
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-emerald-600 dark:text-emerald-400">
                      {Number(p.totalIncome || 0).toLocaleString('en-LK')}
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-amber-600 dark:text-amber-400">
                      {Number(p.totalExpense || 0).toLocaleString('en-LK')}
                    </td>
                    <td className="py-3 px-4 text-right font-bold">
                      <div
                        className={
                          Number(p.surplusDeficit || 0) >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-rose-600 dark:text-rose-400'
                        }
                      >
                        {Number(p.surplusDeficit || 0).toLocaleString('en-LK')}
                      </div>
                      <div className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">
                        Rs. {Number(p.surplusPerParticipant || 0).toLocaleString('en-LK')}/trainee
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <Badge
                        variant={p.status === 'Completed' ? 'success' : 'info'}
                      >
                        {p.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setActiveProgramme(p);
                            setModalMode('view');
                          }}
                          className="h-7 w-7 p-0 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
                          title="View Course Syllabus & Financials"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setActiveProgramme(p);
                            setModalMode('edit');
                          }}
                          className="h-7 w-7 p-0 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                          title="Edit Programme Record"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDelete(p.id)}
                          className="h-7 w-7 p-0 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                          title="Delete Programme"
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
            icon={GraduationCap}
            title="No Training Programmes Registered"
            description="Start registering courses, certificates, and capacity building tracks."
          />
        )}
      </div>

      {/* Modal Dialog for Create / Edit Form */}
      {(modalMode === 'create' || modalMode === 'edit') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-6 shadow-2xl space-y-6 text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 mb-5">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {modalMode === 'create'
                  ? 'Register Training Academy Programme (Section C)'
                  : 'Edit Training Programme Record'}
              </h3>
              <Button size="sm" variant="ghost" onClick={() => setModalMode(null)}>
                Cancel
              </Button>
            </div>
            <TrainingProgrammeForm
              initialData={activeProgramme}
              onSuccess={() => setModalMode(null)}
            />
          </div>
        </div>
      )}

      {/* Modal Dialog for View */}
      {modalMode === 'view' && activeProgramme && (
        <TrainingProgrammeDetailModal
          programme={activeProgramme}
          onClose={() => setModalMode(null)}
        />
      )}
    </div>
  );
}
