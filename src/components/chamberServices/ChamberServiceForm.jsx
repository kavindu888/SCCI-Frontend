import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useCreateChamberService, useUpdateChamberService } from '@/hooks/useChamberServices';
import { todayDateOnly } from '@/lib/formatters';

const CATEGORIES = [
  { value: 'Workshop', label: 'Workshop' },
  { value: 'Seminar', label: 'Seminar' },
  { value: 'TradeFair', label: 'Trade Fair / Exhibition' },
  { value: 'Consultation', label: 'Business Clinic / Consultation' },
  { value: 'B2BMatching', label: 'B2B Buyer-Seller Meeting' },
  { value: 'Delegation', label: 'Trade Delegation' },
  { value: 'AwardScheme', label: 'Awards / Recognition Scheme' },
  { value: 'Training', label: 'Training Session' },
  { value: 'Other', label: 'Other Chamber Service' },
];

const DISTRICTS = [
  { value: 'Ratnapura', label: 'Ratnapura District' },
  { value: 'Kegalle', label: 'Kegalle District' },
];

const FUNDING_METHODS = [
  { value: 'ChamberFund', label: 'SCCI Chamber Fund' },
  { value: 'DonorFunded', label: 'Donor / Development Partner Grant' },
  { value: 'MemberFinanced', label: 'Member Financed' },
  { value: 'SponsorFunded', label: 'Corporate Sponsorship' },
  { value: 'GovernmentGrant', label: 'Government / Ministry Grant' },
];

const CHECKLIST_ITEMS = [
  { key: 'attendanceSheet', label: '1. Participant Attendance Register' },
  { key: 'budgetApproval', label: '2. Budget Approval & Sanction Memo' },
  { key: 'paymentReceipts', label: '3. Invoices & Expense Receipts' },
  { key: 'photographs', label: '4. High-Res Event Photographs' },
  { key: 'participantFeedback', label: '5. Participant Feedback Forms' },
  { key: 'evaluationSummary', label: '6. Post-Activity Evaluation Report' },
  { key: 'resourceMaterial', label: '7. Resource / Training Handouts' },
  { key: 'eventReport', label: '8. Comprehensive Service Completion Report' },
  { key: 'certificatesCopy', label: '9. Copy of Issued Certificates' },
  { key: 'letterOfThanks', label: '10. Resource Person Thank You Letters' },
];

export default function ChamberServiceForm({ initialData = null, onSuccess }) {
  const isEditing = Boolean(initialData?.id);
  const createMutation = useCreateChamberService({ onSuccess });
  const updateMutation = useUpdateChamberService(initialData?.id, { onSuccess });

  const [activeTab, setActiveTab] = useState('basic');

  const [formData, setFormData] = useState({
    programmeName: initialData?.programmeName || '',
    category: initialData?.category || 'Workshop',
    objective: initialData?.objective || '',
    date: initialData?.date || todayDateOnly(),
    time: initialData?.time || '09:00 AM - 04:30 PM',
    duration: initialData?.duration || '1 Full Day',
    venue: initialData?.venue || '',
    district: initialData?.district || 'Ratnapura',
    divisionalSecretariat: initialData?.divisionalSecretariat || '',
    coordinatorName: initialData?.coordinatorName || '',
    coordinatorContact: initialData?.coordinatorContact || '',
    coordinatorEmail: initialData?.coordinatorEmail || '',
    fundingMethod: initialData?.fundingMethod || 'ChamberFund',
    donorSponsorName: initialData?.donorSponsorName || '',
    projectName: initialData?.projectName || '',
    budgetAllocation: initialData?.budgetAllocation ?? 0,
    participantFee: initialData?.participantFee ?? 0,
    totalParticipants: initialData?.totalParticipants ?? 0,
    maleParticipants: initialData?.maleParticipants ?? 0,
    femaleParticipants: initialData?.femaleParticipants ?? 0,
    youthParticipants: initialData?.youthParticipants ?? 0,
    pwdParticipants: initialData?.pwdParticipants ?? 0,
    memberParticipants: initialData?.memberParticipants ?? 0,
    nonMemberParticipants: initialData?.nonMemberParticipants ?? 0,
    microCount: initialData?.microCount ?? 0,
    smallCount: initialData?.smallCount ?? 0,
    mediumCount: initialData?.mediumCount ?? 0,
    largeCount: initialData?.largeCount ?? 0,
    resourcePersonName: initialData?.resourcePersonName || '',
    resourcePersonDesignation: initialData?.resourcePersonDesignation || '',
    resourcePersonOrg: initialData?.resourcePersonOrg || '',
    resourcePersonContact: initialData?.resourcePersonContact || '',
    incomeParticipantFees: initialData?.incomeParticipantFees ?? 0,
    incomeSponsorship: initialData?.incomeSponsorship ?? 0,
    incomeOther: initialData?.incomeOther ?? 0,
    expenseVenue: initialData?.expenseVenue ?? 0,
    expenseRefreshments: initialData?.expenseRefreshments ?? 0,
    expenseResourcePerson: initialData?.expenseResourcePerson ?? 0,
    expenseMaterials: initialData?.expenseMaterials ?? 0,
    expenseAdmin: initialData?.expenseAdmin ?? 0,
    sessionsConducted: initialData?.sessionsConducted ?? 1,
    topicsCovered: initialData?.topicsCovered ?? 1,
    materialsDistributed: initialData?.materialsDistributed ?? 0,
    certificatesIssued: initialData?.certificatesIssued ?? 0,
    consultationsDone: initialData?.consultationsDone ?? 0,
    businessPlansAssisted: initialData?.businessPlansAssisted ?? 0,
    b2bMeetingsHeld: initialData?.b2bMeetingsHeld ?? 0,
    referralsMade: initialData?.referralsMade ?? 0,
    outcomes: initialData?.outcomes || '',
    documentChecklist: initialData?.documentChecklist || {},
    preparedByName: initialData?.preparedByName || '',
    preparedByDate: initialData?.preparedByDate || todayDateOnly(),
    reviewedByName: initialData?.reviewedByName || '',
    reviewedByDate: initialData?.reviewedByDate || '',
    approvedByName: initialData?.approvedByName || '',
    approvedByDate: initialData?.approvedByDate || '',
    approvalStatus: initialData?.approvalStatus || 'Draft',
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === 'checkbox') {
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else if (type === 'number') {
      setFormData((prev) => ({ ...prev, [name]: value === '' ? 0 : Number(value) }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleChecklistToggle = (key) => {
    setFormData((prev) => ({
      ...prev,
      documentChecklist: {
        ...prev.documentChecklist,
        [key]: !prev.documentChecklist[key],
      },
    }));
  };

  // Real-time calculation engine
  const financials = useMemo(() => {
    const incomeParticipantFees = Number(formData.incomeParticipantFees || 0);
    const incomeSponsorship = Number(formData.incomeSponsorship || 0);
    const incomeOther = Number(formData.incomeOther || 0);
    const totalIncome = incomeParticipantFees + incomeSponsorship + incomeOther;

    const expenseVenue = Number(formData.expenseVenue || 0);
    const expenseRefreshments = Number(formData.expenseRefreshments || 0);
    const expenseResourcePerson = Number(formData.expenseResourcePerson || 0);
    const expenseMaterials = Number(formData.expenseMaterials || 0);
    const expenseAdmin = Number(formData.expenseAdmin || 0);
    const totalExpense = expenseVenue + expenseRefreshments + expenseResourcePerson + expenseMaterials + expenseAdmin;

    const surplusDeficit = totalIncome - totalExpense;
    return { totalIncome, totalExpense, surplusDeficit };
  }, [
    formData.incomeParticipantFees,
    formData.incomeSponsorship,
    formData.incomeOther,
    formData.expenseVenue,
    formData.expenseRefreshments,
    formData.expenseResourcePerson,
    formData.expenseMaterials,
    formData.expenseAdmin,
  ]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      ...formData,
      ...financials,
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
      {/* Live Financial Summary Banner */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 text-xs shadow-inner">
        <div className="flex flex-col gap-1 border-b sm:border-b-0 sm:border-r border-slate-200 dark:border-slate-800 pb-2 sm:pb-0 sm:pr-4">
          <span className="text-slate-500 dark:text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[10px]">Total Revenue</span>
          <span className="text-emerald-400 text-lg font-bold">
            Rs. {financials.totalIncome.toLocaleString('en-LK', { minimumFractionDigits: 2 })}
          </span>
        </div>
        <div className="flex flex-col gap-1 border-b sm:border-b-0 sm:border-r border-white/10 pb-2 sm:pb-0 sm:pr-4">
          <span className="text-slate-500 dark:text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[10px]">Total Expenses</span>
          <span className="text-amber-400 text-lg font-bold">
            Rs. {financials.totalExpense.toLocaleString('en-LK', { minimumFractionDigits: 2 })}
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-slate-500 dark:text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[10px]">Net Result (Surplus / Deficit)</span>
          <span
            className={`text-lg font-bold ${
              financials.surplusDeficit >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-rose-400'
            }`}
          >
            Rs. {financials.surplusDeficit.toLocaleString('en-LK', { minimumFractionDigits: 2 })}
            {financials.surplusDeficit >= 0 ? ' (Surplus)' : ' (Deficit)'}
          </span>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2 text-xs">
        {[
          { id: 'basic', label: '1. Event & Objective' },
          { id: 'funding', label: '2. Coordination & Budget' },
          { id: 'demographics', label: '3. Demographics & Speaker' },
          { id: 'financials', label: '4. Financial Accounts' },
          { id: 'outputs', label: '5. Outputs & Outcomes' },
          { id: 'checklist', label: '6. Document Checklist' },
          { id: 'approvals', label: '7. Sign-off & Approvals' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-3 py-1.5 font-medium transition-all ${
              activeTab === tab.id ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30 font-semibold' : 'text-slate-600 dark:text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Event & Objective */}
      {activeTab === 'basic' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">Programme / Activity Name *</label>
            <input
              type="text"
              name="programmeName"
              value={formData.programmeName}
              onChange={handleChange}
              required
              placeholder="e.g. Sabaragamuwa Gem & Jewellery Modern Lapidary Seminar"
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">Category *</label>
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
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">District *</label>
              <select
                name="district"
                value={formData.district}
                onChange={handleChange}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                {DISTRICTS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">Event Date *</label>
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                required
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">Time Duration</label>
              <input
                type="text"
                name="time"
                value={formData.time}
                onChange={handleChange}
                placeholder="09:00 AM - 04:30 PM"
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">Duration (Days/Hours)</label>
              <input
                type="text"
                name="duration"
                value={formData.duration}
                onChange={handleChange}
                placeholder="1 Full Day (7.5 Hours)"
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">Venue</label>
              <input
                type="text"
                name="venue"
                value={formData.venue}
                onChange={handleChange}
                placeholder="SCCI Auditorium, Ratnapura"
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">Divisional Secretariat (DS)</label>
              <input
                type="text"
                name="divisionalSecretariat"
                value={formData.divisionalSecretariat}
                onChange={handleChange}
                placeholder="Ratnapura / Balangoda / Kegalle"
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">Programme Objective & Purpose</label>
            <textarea
              name="objective"
              value={formData.objective}
              onChange={handleChange}
              rows={3}
              placeholder="State the primary goals and intended business community impact..."
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
      )}

      {/* Tab 2: Coordination & Budget */}
      {activeTab === 'funding' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">Coordinator Name</label>
              <input
                type="text"
                name="coordinatorName"
                value={formData.coordinatorName}
                onChange={handleChange}
                placeholder="e.g. Chandana Jayasuriya"
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">Coordinator Contact No.</label>
              <input
                type="text"
                name="coordinatorContact"
                value={formData.coordinatorContact}
                onChange={handleChange}
                placeholder="+94 77 123 4567"
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">Coordinator Email</label>
              <input
                type="email"
                name="coordinatorEmail"
                value={formData.coordinatorEmail}
                onChange={handleChange}
                placeholder="coordinator@saborachamber.lk"
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">Funding Method *</label>
              <select
                name="fundingMethod"
                value={formData.fundingMethod}
                onChange={handleChange}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                {FUNDING_METHODS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">Donor / Sponsor Name</label>
              <input
                type="text"
                name="donorSponsorName"
                value={formData.donorSponsorName}
                onChange={handleChange}
                placeholder="e.g. Export Development Board / USAID"
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">Project / Grant Name</label>
              <input
                type="text"
                name="projectName"
                value={formData.projectName}
                onChange={handleChange}
                placeholder="e.g. Sabaragamuwa SME Horizon 2026"
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">Approved Budget Allocation (Rs.)</label>
              <input
                type="number"
                name="budgetAllocation"
                value={formData.budgetAllocation}
                onChange={handleChange}
                min="0"
                step="1000"
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">Participant Ticket / Fee (Rs.)</label>
              <input
                type="number"
                name="participantFee"
                value={formData.participantFee}
                onChange={handleChange}
                min="0"
                step="100"
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Demographics & Speaker */}
      {activeTab === 'demographics' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 p-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-3">
              Participant Demographics Breakdown
            </h4>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="text-[11px] text-slate-500 dark:text-slate-400">Total Participants</label>
                <input
                  type="number"
                  name="totalParticipants"
                  value={formData.totalParticipants}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 dark:text-slate-400">Male Attendees</label>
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
                <label className="text-[11px] text-slate-500 dark:text-slate-400">Female Attendees</label>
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
                <label className="text-[11px] text-slate-500 dark:text-slate-400">Youth (18 - 35 Yrs)</label>
                <input
                  type="number"
                  name="youthParticipants"
                  value={formData.youthParticipants}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 dark:text-slate-400">Persons w/ Disabilities</label>
                <input
                  type="number"
                  name="pwdParticipants"
                  value={formData.pwdParticipants}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 dark:text-slate-400">Chamber Members</label>
                <input
                  type="number"
                  name="memberParticipants"
                  value={formData.memberParticipants}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 dark:text-slate-400">Non-Members</label>
                <input
                  type="number"
                  name="nonMemberParticipants"
                  value={formData.nonMemberParticipants}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <h5 className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-4 mb-2">Enterprise Scale Classification:</h5>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="text-[10px] text-slate-500">Micro Enterprises</label>
                <input
                  type="number"
                  name="microCount"
                  value={formData.microCount}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-500">Small Enterprises</label>
                <input
                  type="number"
                  name="smallCount"
                  value={formData.smallCount}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-500">Medium Enterprises</label>
                <input
                  type="number"
                  name="mediumCount"
                  value={formData.mediumCount}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-500">Large Enterprises</label>
                <input
                  type="number"
                  name="largeCount"
                  value={formData.largeCount}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 p-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-3">
              Resource Person / Keynote Speaker
            </h4>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Speaker / Trainer Full Name</label>
                <input
                  type="text"
                  name="resourcePersonName"
                  value={formData.resourcePersonName}
                  onChange={handleChange}
                  placeholder="Prof. K. A. L. Perera"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Designation / Title</label>
                <input
                  type="text"
                  name="resourcePersonDesignation"
                  value={formData.resourcePersonDesignation}
                  onChange={handleChange}
                  placeholder="Head of Digital Transformation"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Organisation / Affiliation</label>
                <input
                  type="text"
                  name="resourcePersonOrg"
                  value={formData.resourcePersonOrg}
                  onChange={handleChange}
                  placeholder="Digital Commerce Institute"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Contact Number</label>
                <input
                  type="text"
                  name="resourcePersonContact"
                  value={formData.resourcePersonContact}
                  onChange={handleChange}
                  placeholder="+94 71 888 9900"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Financial Accounts */}
      {activeTab === 'financials' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Income Panel */}
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.03] p-4 space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Income Breakdown (Rs.)
              </h4>
              <div>
                <label className="text-xs text-slate-700 dark:text-slate-300">Participant Fees Collected</label>
                <input
                  type="number"
                  name="incomeParticipantFees"
                  value={formData.incomeParticipantFees}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-slate-700 dark:text-slate-300">Sponsorship / Donor Grants</label>
                <input
                  type="number"
                  name="incomeSponsorship"
                  value={formData.incomeSponsorship}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-slate-700 dark:text-slate-300">Other Miscellaneous Income</label>
                <input
                  type="number"
                  name="incomeOther"
                  value={formData.incomeOther}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between font-bold text-sm text-emerald-600 dark:text-emerald-400">
                <span>Calculated Total Income:</span>
                <span>Rs. {financials.totalIncome.toLocaleString('en-LK', { minimumFractionDigits: 2 })}</span>
              </div>
            </div>

            {/* Expenses Panel */}
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.03] p-4 space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                Expense Breakdown (Rs.)
              </h4>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-700 dark:text-slate-300">Venue & AV</label>
                  <input
                    type="number"
                    name="expenseVenue"
                    value={formData.expenseVenue}
                    onChange={handleChange}
                    min="0"
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-700 dark:text-slate-300">Catering & Meals</label>
                  <input
                    type="number"
                    name="expenseRefreshments"
                    value={formData.expenseRefreshments}
                    onChange={handleChange}
                    min="0"
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-700 dark:text-slate-300">Speaker / Trainer Honorarium</label>
                  <input
                    type="number"
                    name="expenseResourcePerson"
                    value={formData.expenseResourcePerson}
                    onChange={handleChange}
                    min="0"
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-700 dark:text-slate-300">Materials / Stationery</label>
                  <input
                    type="number"
                    name="expenseMaterials"
                    value={formData.expenseMaterials}
                    onChange={handleChange}
                    min="0"
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-700 dark:text-slate-300">Admin & Logistics Cost</label>
                <input
                  type="number"
                  name="expenseAdmin"
                  value={formData.expenseAdmin}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between font-bold text-sm text-amber-600 dark:text-amber-400">
                <span>Calculated Total Expense:</span>
                <span>Rs. {financials.totalExpense.toLocaleString('en-LK', { minimumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Outputs & Outcomes */}
      {activeTab === 'outputs' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 p-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-3">
              Direct Quantifiable Service Outputs
            </h4>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400">Sessions Conducted</label>
                <input
                  type="number"
                  name="sessionsConducted"
                  value={formData.sessionsConducted}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400">Topics Covered</label>
                <input
                  type="number"
                  name="topicsCovered"
                  value={formData.topicsCovered}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400">Materials Distributed</label>
                <input
                  type="number"
                  name="materialsDistributed"
                  value={formData.materialsDistributed}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400">Certificates Awarded</label>
                <input
                  type="number"
                  name="certificatesIssued"
                  value={formData.certificatesIssued}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400">Consultations Provided</label>
                <input
                  type="number"
                  name="consultationsDone"
                  value={formData.consultationsDone}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400">Business Plans Assisted</label>
                <input
                  type="number"
                  name="businessPlansAssisted"
                  value={formData.businessPlansAssisted}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400">B2B Meetings Facilitated</label>
                <input
                  type="number"
                  name="b2bMeetingsHeld"
                  value={formData.b2bMeetingsHeld}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400">Bank / Market Referrals</label>
                <input
                  type="number"
                  name="referralsMade"
                  value={formData.referralsMade}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">Qualitative Outcomes & Success Stories</label>
            <textarea
              name="outcomes"
              value={formData.outcomes}
              onChange={handleChange}
              rows={3}
              placeholder="Detail participant breakthroughs, new market linkages, or technology adoptions resulting from this service..."
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
      )}

      {/* Tab 6: Document Checklist */}
      {activeTab === 'checklist' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 p-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-2">
              Mandatory 10-Point Compliance & Audit Checklist
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Tick items verified by chamber Secretariat officers prior to final sign-off.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {CHECKLIST_ITEMS.map((item) => {
                const checked = Boolean(formData.documentChecklist[item.key]);
                return (
                  <label
                    key={item.key}
                    className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                      checked
                        ? 'border-cyan-500/40 bg-cyan-500/10 text-white'
                        : 'border-white/5 bg-white/[0.02] text-slate-500 dark:text-slate-400 hover:border-white/15'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleChecklistToggle(item.key)}
                      className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-blue-600 dark:text-blue-400 focus:ring-0"
                    />
                    <span className="text-xs font-medium">{item.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 7: Sign-off & Approvals */}
      {activeTab === 'approvals' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 p-4 space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              3-Tier Governance & Authorization Workflow
            </h4>

            {/* Tier 1: Prepared By */}
            <div className="grid gap-3 sm:grid-cols-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Tier 1: Prepared By (Coordinator)</label>
                <input
                  type="text"
                  name="preparedByName"
                  value={formData.preparedByName}
                  onChange={handleChange}
                  placeholder="Officer Full Name"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Date Prepared</label>
                <input
                  type="date"
                  name="preparedByDate"
                  value={formData.preparedByDate}
                  onChange={handleChange}
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Tier 2: Reviewed By */}
            <div className="grid gap-3 sm:grid-cols-2 border-b border-white/5 pb-3">
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Tier 2: Reviewed By (Manager / Finance)</label>
                <input
                  type="text"
                  name="reviewedByName"
                  value={formData.reviewedByName}
                  onChange={handleChange}
                  placeholder="Manager Full Name"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Date Reviewed</label>
                <input
                  type="date"
                  name="reviewedByDate"
                  value={formData.reviewedByDate}
                  onChange={handleChange}
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Tier 3: Approved By */}
            <div className="grid gap-3 sm:grid-cols-2 border-b border-white/5 pb-3">
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Tier 3: Approved By (CEO / GM / President)</label>
                <input
                  type="text"
                  name="approvedByName"
                  value={formData.approvedByName}
                  onChange={handleChange}
                  placeholder="CEO / GM Full Name"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Date Approved</label>
                <input
                  type="date"
                  name="approvedByDate"
                  value={formData.approvedByDate}
                  onChange={handleChange}
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Overall Status */}
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-700 dark:text-slate-300">Approval Status</label>
              <select
                name="approvalStatus"
                value={formData.approvalStatus}
                onChange={handleChange}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Draft">Draft (In Preparation)</option>
                <option value="UnderReview">Under Review (Forwarded to Manager)</option>
                <option value="Approved">Approved (Signed off by CEO/GM)</option>
                <option value="Rejected">Rejected / Returned for Revisions</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Form Submission Buttons */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          {activeTab !== 'approvals' && (
            <span>Tip: Switch between tabs to complete all 7 recording sections.</span>
          )}
        </div>
        <div className="flex gap-2">
          <LoadingButton type="submit" loading={isPending} className="px-6 bg-blue-600 hover:bg-blue-700 text-white shadow-xs">
            {isEditing ? 'Save Changes' : 'Save Service Record'}
          </LoadingButton>
        </div>
      </div>
    </form>
  );
}

