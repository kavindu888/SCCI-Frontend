import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useCreateTrainingProgramme, useUpdateTrainingProgramme } from '@/hooks/useTrainingProgrammes';
import { todayDateOnly } from '@/lib/formatters';

const CATEGORIES = [
  { value: 'CertificateCourse', label: 'Certificate Course (Structured Modular)' },
  { value: 'Diploma', label: 'Executive Diploma' },
  { value: 'Workshop', label: 'Technical Workshop' },
  { value: 'Seminar', label: 'Specialist Seminar' },
  { value: 'SkillsDevelopment', label: 'Vocational / Skills Development' },
  { value: 'Entrepreneurship', label: 'Enterprise / Startup Acceleration' },
  { value: 'FinancialManagement', label: 'Financial & Tax Management' },
  { value: 'BusinessManagement', label: 'Business Management & Governance' },
  { value: 'Other', label: 'Other Training Track' },
];

const STATUSES = [
  { value: 'Upcoming', label: 'Upcoming (Enrolment Open)' },
  { value: 'Ongoing', label: 'Ongoing (In Progress)' },
  { value: 'Completed', label: 'Completed (Concluded)' },
  { value: 'Cancelled', label: 'Cancelled' },
];

export default function TrainingProgrammeForm({ initialData = null, onSuccess }) {
  const isEditing = Boolean(initialData?.id);
  const createMutation = useCreateTrainingProgramme({ onSuccess });
  const updateMutation = useUpdateTrainingProgramme(initialData?.id, { onSuccess });

  const [activeTab, setActiveTab] = useState('overview');

  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    category: initialData?.category || 'CertificateCourse',
    objective: initialData?.objective || '',
    outline: initialData?.outline || '',
    targetGroup: initialData?.targetGroup || '',
    startDate: initialData?.startDate || todayDateOnly(),
    completionDate: initialData?.completionDate || '',
    duration: initialData?.duration || '12 Weeks (Saturdays)',
    totalTrainingHours: initialData?.totalTrainingHours ?? 60,
    lectureHours: initialData?.lectureHours ?? 36,
    practicalHours: initialData?.practicalHours ?? 18,
    onlineHours: initialData?.onlineHours ?? 6,
    venue: initialData?.venue || 'Chamber Training Lab, SCCI Complex, Ratnapura',
    coordinatorName: initialData?.coordinatorName || '',
    coordinatorContact: initialData?.coordinatorContact || '',
    coordinatorEmail: initialData?.coordinatorEmail || '',
    resourcePersonName: initialData?.resourcePersonName || '',
    resourcePersonDesignation: initialData?.resourcePersonDesignation || '',
    ratePerHour: initialData?.ratePerHour ?? 5000,
    totalTeachingHours: initialData?.totalTeachingHours ?? 40,
    minParticipantsRequired: initialData?.minParticipantsRequired ?? 15,
    registeredParticipants: initialData?.registeredParticipants ?? 30,
    maleParticipants: initialData?.maleParticipants ?? 18,
    femaleParticipants: initialData?.femaleParticipants ?? 12,
    completedParticipants: initialData?.completedParticipants ?? 28,
    withdrawnParticipants: initialData?.withdrawnParticipants ?? 2,
    courseFeePerParticipant: initialData?.courseFeePerParticipant ?? 25000,
    totalCourseFeeIncome: initialData?.totalCourseFeeIncome ?? 750000,
    registrationFeeIncome: initialData?.registrationFeeIncome ?? 30000,
    sponsorshipIncome: initialData?.sponsorshipIncome ?? 100000,
    expenseVenueHire: initialData?.expenseVenueHire ?? 60000,
    expenseMaterials: initialData?.expenseMaterials ?? 45000,
    expenseRefreshments: initialData?.expenseRefreshments ?? 90000,
    expenseCertificates: initialData?.expenseCertificates ?? 20000,
    expenseAdminCost: initialData?.expenseAdminCost ?? 35000,
    evaluationSummary: initialData?.evaluationSummary || '',
    status: initialData?.status || 'Upcoming',
  });

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    if (type === 'number') {
      setFormData((prev) => ({ ...prev, [name]: value === '' ? 0 : Number(value) }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  // Real-time calculation engine
  const calculations = useMemo(() => {
    const ratePerHour = Number(formData.ratePerHour || 0);
    const totalTeachingHours = Number(formData.totalTeachingHours || 0);
    const totalResourceFee = ratePerHour * totalTeachingHours;

    const registered = Number(formData.registeredParticipants || 0);
    const completed = Number(formData.completedParticipants || 0);
    const completionRate = registered > 0 ? Number(((completed / registered) * 100).toFixed(2)) : 0;

    const courseFeePerParticipant = Number(formData.courseFeePerParticipant || 0);
    const totalCourseFeeIncome =
      Number(formData.totalCourseFeeIncome || 0) || courseFeePerParticipant * registered;
    const registrationFeeIncome = Number(formData.registrationFeeIncome || 0);
    const sponsorshipIncome = Number(formData.sponsorshipIncome || 0);
    const totalIncome = totalCourseFeeIncome + registrationFeeIncome + sponsorshipIncome;

    const expenseVenueHire = Number(formData.expenseVenueHire || 0);
    const expenseMaterials = Number(formData.expenseMaterials || 0);
    const expenseRefreshments = Number(formData.expenseRefreshments || 0);
    const expenseCertificates = Number(formData.expenseCertificates || 0);
    const expenseAdminCost = Number(formData.expenseAdminCost || 0);
    const totalExpense =
      expenseVenueHire + expenseMaterials + expenseRefreshments + expenseCertificates + expenseAdminCost + totalResourceFee;

    const surplusDeficit = totalIncome - totalExpense;
    const surplusPerParticipant = registered > 0 ? Number((surplusDeficit / registered).toFixed(2)) : 0;

    return {
      totalResourceFee,
      completionRate,
      totalIncome,
      totalExpense,
      surplusDeficit,
      surplusPerParticipant,
    };
  }, [
    formData.ratePerHour,
    formData.totalTeachingHours,
    formData.registeredParticipants,
    formData.completedParticipants,
    formData.courseFeePerParticipant,
    formData.totalCourseFeeIncome,
    formData.registrationFeeIncome,
    formData.sponsorshipIncome,
    formData.expenseVenueHire,
    formData.expenseMaterials,
    formData.expenseRefreshments,
    formData.expenseCertificates,
    formData.expenseAdminCost,
  ]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      ...formData,
      ...calculations,
    };
    if (isEditing) {
      updateMutation.mutate(payload);
    } else {
      createMutation.mutate(payload);
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Real-time KPI Metric Pills */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 text-xs shadow-inner">
        <div>
          <span className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400 block">Total Resource Fee</span>
          <span className="text-blue-600 dark:text-blue-400 text-lg font-bold">
            Rs. {calculations.totalResourceFee.toLocaleString('en-LK')}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Rate × Hours</span>
        </div>
        <div>
          <span className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400 block">Completion Rate</span>
          <span className="text-emerald-600 dark:text-emerald-400 text-lg font-bold">{calculations.completionRate}%</span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
            {formData.completedParticipants} / {formData.registeredParticipants} completed
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400 block">Net Surplus / Deficit</span>
          <span
            className={`text-lg font-bold ${
              calculations.surplusDeficit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            Rs. {calculations.surplusDeficit.toLocaleString('en-LK')}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Revenue minus all expenses</span>
        </div>
        <div>
          <span className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400 block">Surplus / Trainee</span>
          <span className="text-blue-600 dark:text-blue-400 text-lg font-bold">
            Rs. {calculations.surplusPerParticipant.toLocaleString('en-LK')}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Per registered seat</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2 text-xs">
        {[
          { id: 'overview', label: '1. Programme Overview' },
          { id: 'schedule', label: '2. Schedule & Venue' },
          { id: 'faculty', label: '3. Faculty & Teaching Fee' },
          { id: 'trainees', label: '4. Trainee Enrollment' },
          { id: 'finance', label: '5. Financial P&L' },
          { id: 'evaluation', label: '6. Impact & Evaluation' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-3 py-1.5 font-medium transition-all ${
              activeTab === tab.id
                ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30 font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Programme Title *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              placeholder="e.g. SCCI Certificate Course in Enterprise Financial Management 2026"
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Category *</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Current Status *</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Target Group</label>
            <input
              type="text"
              name="targetGroup"
              value={formData.targetGroup}
              onChange={handleChange}
              placeholder="e.g. SME Directors, Gem Dealers, Youth Innovators, Women Entrepreneurs"
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Programme Objectives</label>
            <textarea
              name="objective"
              value={formData.objective}
              onChange={handleChange}
              rows={2}
              placeholder="State the core competencies and skills to be delivered..."
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Curriculum Outline / Modules</label>
            <textarea
              name="outline"
              value={formData.outline}
              onChange={handleChange}
              rows={3}
              placeholder="Module 1: ...; Module 2: ...; Practical Sessions: ..."
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
      )}

      {/* Tab 2: Schedule & Venue */}
      {activeTab === 'schedule' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Commencement Date *</label>
              <input
                type="date"
                name="startDate"
                value={formData.startDate}
                onChange={handleChange}
                required
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Completion Date</label>
              <input
                type="date"
                name="completionDate"
                value={formData.completionDate}
                onChange={handleChange}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Duration Description</label>
              <input
                type="text"
                name="duration"
                value={formData.duration}
                onChange={handleChange}
                placeholder="12 Weeks (Saturdays)"
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 p-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-3">
              Training Hours Distribution
            </h4>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Total Hours</label>
                <input
                  type="number"
                  name="totalTrainingHours"
                  value={formData.totalTrainingHours}
                  onChange={handleChange}
                  min="0"
                  step="0.5"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Lecture / Theory</label>
                <input
                  type="number"
                  name="lectureHours"
                  value={formData.lectureHours}
                  onChange={handleChange}
                  min="0"
                  step="0.5"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Practical / Lab</label>
                <input
                  type="number"
                  name="practicalHours"
                  value={formData.practicalHours}
                  onChange={handleChange}
                  min="0"
                  step="0.5"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Online / LMS</label>
                <input
                  type="number"
                  name="onlineHours"
                  value={formData.onlineHours}
                  onChange={handleChange}
                  min="0"
                  step="0.5"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Venue / Location</label>
            <input
              type="text"
              name="venue"
              value={formData.venue}
              onChange={handleChange}
              placeholder="Chamber Training Lab, SCCI Complex, Ratnapura"
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
      )}

      {/* Tab 3: Faculty */}
      {activeTab === 'faculty' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 p-4 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Primary Lecturer / Resource Person
            </h4>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Resource Person Full Name</label>
                <input
                  type="text"
                  name="resourcePersonName"
                  value={formData.resourcePersonName}
                  onChange={handleChange}
                  placeholder="Dr. T. M. Wickramasinghe"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Designation & Qualifications</label>
                <input
                  type="text"
                  name="resourcePersonDesignation"
                  value={formData.resourcePersonDesignation}
                  onChange={handleChange}
                  placeholder="FCA, ACMA, Senior Lecturer"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 pt-2">
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Remuneration Rate / Hour (Rs.)</label>
                <input
                  type="number"
                  name="ratePerHour"
                  value={formData.ratePerHour}
                  onChange={handleChange}
                  min="0"
                  step="500"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white font-mono focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Total Teaching Hours</label>
                <input
                  type="number"
                  name="totalTeachingHours"
                  value={formData.totalTeachingHours}
                  onChange={handleChange}
                  min="0"
                  step="0.5"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white font-mono focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Total Resource Fee (Rs.)</label>
                <div className="mt-1 flex h-9 items-center rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 text-sm font-bold text-blue-600 dark:text-blue-400 font-mono">
                  Rs. {calculations.totalResourceFee.toLocaleString('en-LK')}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 p-4 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Chamber Coordinator Details
            </h4>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Coordinator Name</label>
                <input
                  type="text"
                  name="coordinatorName"
                  value={formData.coordinatorName}
                  onChange={handleChange}
                  placeholder="Damith Senaratne"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Contact Number</label>
                <input
                  type="text"
                  name="coordinatorContact"
                  value={formData.coordinatorContact}
                  onChange={handleChange}
                  placeholder="+94 77 445 6677"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Email Address</label>
                <input
                  type="email"
                  name="coordinatorEmail"
                  value={formData.coordinatorEmail}
                  onChange={handleChange}
                  placeholder="academy@saborachamber.lk"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Trainees */}
      {activeTab === 'trainees' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 p-4 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Enrolment & Completion Statistics
            </h4>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Min. Batch Quota</label>
                <input
                  type="number"
                  name="minParticipantsRequired"
                  value={formData.minParticipantsRequired}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Registered Trainees</label>
                <input
                  type="number"
                  name="registeredParticipants"
                  value={formData.registeredParticipants}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white font-bold focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Male Trainees</label>
                <input
                  type="number"
                  name="maleParticipants"
                  value={formData.maleParticipants}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Female Trainees</label>
                <input
                  type="number"
                  name="femaleParticipants"
                  value={formData.femaleParticipants}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Successfully Completed</label>
                <input
                  type="number"
                  name="completedParticipants"
                  value={formData.completedParticipants}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-emerald-600 dark:text-emerald-400 font-bold focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Withdrawn / Dropout</label>
                <input
                  type="number"
                  name="withdrawnParticipants"
                  value={formData.withdrawnParticipants}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-rose-600 dark:text-rose-400 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Live Computed Completion Rate:</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                {calculations.completionRate}%
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Finance */}
      {activeTab === 'finance' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Income */}
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Academy Revenue (Rs.)
              </h4>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Course Fee per Trainee (Rs.)</label>
                <input
                  type="number"
                  name="courseFeePerParticipant"
                  value={formData.courseFeePerParticipant}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Total Course Fee Income (Rs.)</label>
                <input
                  type="number"
                  name="totalCourseFeeIncome"
                  value={formData.totalCourseFeeIncome}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white font-mono focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Admission / Reg. Fees (Rs.)</label>
                <input
                  type="number"
                  name="registrationFeeIncome"
                  value={formData.registrationFeeIncome}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Sponsorship / Donor Subsidy (Rs.)</label>
                <input
                  type="number"
                  name="sponsorshipIncome"
                  value={formData.sponsorshipIncome}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between font-bold text-sm text-emerald-600 dark:text-emerald-400">
                <span>Calculated Total Income:</span>
                <span>Rs. {calculations.totalIncome.toLocaleString('en-LK')}</span>
              </div>
            </div>

            {/* Expenses */}
            <div className="rounded-xl border border-amber-500/20 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Course Expenses (Rs.)
              </h4>
              <div className="flex justify-between text-xs py-1 text-slate-700 dark:text-slate-300">
                <span className="font-medium">Faculty Honorarium:</span>
                <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                  Rs. {calculations.totalResourceFee.toLocaleString('en-LK')}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Venue Hire</label>
                  <input
                    type="number"
                    name="expenseVenueHire"
                    value={formData.expenseVenueHire}
                    onChange={handleChange}
                    min="0"
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Training Materials</label>
                  <input
                    type="number"
                    name="expenseMaterials"
                    value={formData.expenseMaterials}
                    onChange={handleChange}
                    min="0"
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Refreshments</label>
                  <input
                    type="number"
                    name="expenseRefreshments"
                    value={formData.expenseRefreshments}
                    onChange={handleChange}
                    min="0"
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Certificates & Folio</label>
                  <input
                    type="number"
                    name="expenseCertificates"
                    value={formData.expenseCertificates}
                    onChange={handleChange}
                    min="0"
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Admin & LMS Operating Cost</label>
                <input
                  type="number"
                  name="expenseAdminCost"
                  value={formData.expenseAdminCost}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between font-bold text-sm text-amber-600 dark:text-amber-400">
                <span>Calculated Total Expense:</span>
                <span>Rs. {calculations.totalExpense.toLocaleString('en-LK')}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 6: Evaluation */}
      {activeTab === 'evaluation' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Evaluation & Impact Synthesis</label>
            <textarea
              name="evaluationSummary"
              value={formData.evaluationSummary}
              onChange={handleChange}
              rows={4}
              placeholder="Highlight trainee feedback, key learning outcomes, knowledge assessment results, and recommendations for future intakes..."
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Tip: Rate × Hours and Completion Rate % auto-recalculate instantly.
        </div>
        <LoadingButton type="submit" loading={isPending} className="px-6 bg-blue-600 hover:bg-blue-700 text-white shadow-xs">
          {isEditing ? 'Save Changes' : 'Register Programme'}
        </LoadingButton>
      </div>
    </form>
  );
}

