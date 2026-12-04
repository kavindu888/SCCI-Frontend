import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useCreateProjectAndEvent, useUpdateProjectAndEvent } from '@/hooks/useProjectsAndEvents';
import { todayDateOnly } from '@/lib/formatters';
import { Plus, Trash2, CheckCircle2 } from 'lucide-react';

const PROJECT_TYPES = [
  { value: 'DevelopmentProject', label: 'Development / Donor-Funded Project' },
  { value: 'EventOrActivity', label: 'Chamber Flagship Event / Trade Expo' },
  { value: 'GovernmentProject', label: 'Government / Public Sector Project' },
  { value: 'CorporateCSR', label: 'Corporate CSR Partnership' },
  { value: 'ExhibitionTradeFair', label: 'Trade Exhibition / Industrial Fair' },
  { value: 'AwardCeremony', label: 'Provincial Awards / Recognition Gala' },
  { value: 'Other', label: 'Other Special Project' },
];

const STATUSES = ['Planning', 'Active', 'Completed', 'Suspended', 'Cancelled'];
const PRIORITIES = ['High', 'Medium', 'Low'];

const FUNDING_METHODS = [
  { value: 'DonorGrant', label: 'Donor / Bilateral Grant' },
  { value: 'ChamberFunded', label: 'Chamber Self-Funded' },
  { value: 'PublicPrivatePartnership', label: 'Public-Private Partnership (PPP)' },
  { value: 'GovernmentBudget', label: 'Government Treasury Allocation' },
  { value: 'CommercialSponsorship', label: 'Corporate Sponsorships' },
];

const CHECKLIST_ITEMS = [
  { key: 'donorAgreement', label: '1. Signed Donor / Partner Agreement (MoU)' },
  { key: 'projectProposal', label: '2. Formal Project Proposal & Concept Note' },
  { key: 'approvedBudget', label: '3. Approved Detailed Line-Item Budget' },
  { key: 'procurementMinutes', label: '4. Procurement & Quotation Minutes' },
  { key: 'progressReports', label: '5. Periodic Donor Progress Reports' },
  { key: 'financialAudit', label: '6. External Project Audit / Utilisation Certificate' },
  { key: 'photographsMedia', label: '7. Event Photographs & Press Clippings' },
  { key: 'completionReport', label: '8. Final Project Evaluation & Completion Report' },
];

export default function ProjectAndEventForm({ initialData = null, onSuccess }) {
  const isEditing = Boolean(initialData?.id);
  const createMutation = useCreateProjectAndEvent({ onSuccess });
  const updateMutation = useUpdateProjectAndEvent(initialData?.id, { onSuccess });

  const [activeTab, setActiveTab] = useState('overview');

  const [formData, setFormData] = useState({
    projectCode: initialData?.projectCode || '',
    name: initialData?.name || '',
    type: initialData?.type || 'DevelopmentProject',
    category: initialData?.category || 'AgriBusiness & Value Chains',
    status: initialData?.status || 'Active',
    priority: initialData?.priority || 'High',
    startDate: initialData?.startDate || todayDateOnly(),
    endDate: initialData?.endDate || '',
    durationMonths: initialData?.durationMonths || 6,
    description: initialData?.description || '',
    objective: initialData?.objective || '',
    expectedOutcomes: initialData?.expectedOutcomes || '',
    fundingMethod: initialData?.fundingMethod || 'DonorGrant',
    donorName: initialData?.donorName || '',
    agencyType: initialData?.agencyType || 'Multilateral',
    grantValue: initialData?.grantValue || 0,
    chamberContribution: initialData?.chamberContribution || 0,
    otherContribution: initialData?.otherContribution || 0,
    agreementRef: initialData?.agreementRef || '',
    agreementDate: initialData?.agreementDate || '',
    reportingRequirement: initialData?.reportingRequirement || '',
    donorContactPerson: initialData?.donorContactPerson || '',
    donorContactPhone: initialData?.donorContactPhone || '',
    donorContactEmail: initialData?.donorContactEmail || '',
    projectManagerName: initialData?.projectManagerName || 'Project Director',
    projectManagerContact: initialData?.projectManagerContact || '',
    projectTeamMembers: initialData?.projectTeamMembers || '',
    district: initialData?.district || 'Ratnapura',
    divisionalSecretariats: initialData?.divisionalSecretariats || 'Ratnapura, Pelmadulla, Balangoda, Kuruwita',
    eventDate: initialData?.eventDate || '',
    eventDuration: initialData?.eventDuration || '',
    eventVenue: initialData?.eventVenue || '',
    guestSpeakers: initialData?.guestSpeakers || '',
    totalParticipants: initialData?.totalParticipants || 0,
    maleParticipants: initialData?.maleParticipants || 0,
    femaleParticipants: initialData?.femaleParticipants || 0,
    youthParticipants: initialData?.youthParticipants || 0,
    pwdParticipants: initialData?.pwdParticipants || 0,
    msmeCount: initialData?.msmeCount || 0,
    totalIncome: initialData?.totalIncome || 0,
    actualExpense: initialData?.actualExpense || 0,
    targetBeneficiaries: initialData?.targetBeneficiaries || 0,
    actualBeneficiaries: initialData?.actualBeneficiaries || 0,
    businessesSupported: initialData?.businessesSupported || 0,
    jobsCreated: initialData?.jobsCreated || 0,
    newPartnershipsFormed: initialData?.newPartnershipsFormed || 0,
    keyImprovements: initialData?.keyImprovements || '',
    successStories: initialData?.successStories || '',
    impactLevel: initialData?.impactLevel || 'High',
    documentsChecklist: initialData?.documentsChecklist || {},
    fileLink: initialData?.fileLink || '',
    evaluationSummary: initialData?.evaluationSummary || '',
    activities: initialData?.activities || [
      {
        activityCode: 'ACT-01',
        description: 'Inception & Stakeholder Mobilization Meeting',
        plannedDate: todayDateOnly(),
        completedDate: '',
        responsiblePerson: 'Project Manager',
        status: 'InProgress',
        progressPercentage: 50,
        remarks: '',
      },
    ],
  });

  const totalProjectBudget = useMemo(() => {
    return (
      Number(formData.grantValue || 0) +
      Number(formData.chamberContribution || 0) +
      Number(formData.otherContribution || 0)
    );
  }, [formData.grantValue, formData.chamberContribution, formData.otherContribution]);

  const balanceAvailable = useMemo(() => {
    return totalProjectBudget - Number(formData.actualExpense || 0);
  }, [totalProjectBudget, formData.actualExpense]);

  const surplusDeficit = useMemo(() => {
    return Number(formData.totalIncome || 0) - Number(formData.actualExpense || 0);
  }, [formData.totalIncome, formData.actualExpense]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleDocumentToggle = (key) => {
    setFormData((prev) => ({
      ...prev,
      documentsChecklist: {
        ...prev.documentsChecklist,
        [key]: !prev.documentsChecklist?.[key],
      },
    }));
  };

  // Activity list helpers
  const addActivity = () => {
    const nextIdx = formData.activities.length + 1;
    setFormData((prev) => ({
      ...prev,
      activities: [
        ...prev.activities,
        {
          activityCode: `ACT-${String(nextIdx).padStart(2, '0')}`,
          description: '',
          plannedDate: '',
          completedDate: '',
          responsiblePerson: '',
          status: 'NotStarted',
          progressPercentage: 0,
          remarks: '',
        },
      ],
    }));
  };

  const removeActivity = (idx) => {
    setFormData((prev) => ({
      ...prev,
      activities: prev.activities.filter((_, i) => i !== idx),
    }));
  };

  const updateActivity = (idx, field, val) => {
    setFormData((prev) => {
      const next = [...prev.activities];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, activities: next };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      ...formData,
      totalProjectBudget,
      balanceAvailable,
      surplusDeficit,
    };
    if (isEditing) {
      updateMutation.mutate(payload);
    } else {
      createMutation.mutate(payload);
    }
  };

  const tabs = [
    { id: 'overview', label: '1. Project Info' },
    { id: 'funding', label: '2. Grant & Donor Budget' },
    { id: 'operations', label: '3. Team & Target Area' },
    { id: 'workplan', label: '4. Milestones & Activities' },
    { id: 'financials', label: '5. Financial Monitor' },
    { id: 'kpis', label: '6. Impact KPIs & Docs' },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 overflow-x-auto space-x-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-xs font-semibold whitespace-nowrap transition-all border-b-2 ${
              activeTab === tab.id
                ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Project Info */}
      {activeTab === 'overview' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Project / Event Identification
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Project Code (Auto-generated if empty)
              </label>
              <input
                type="text"
                placeholder="e.g. SCCI-DP-2026-001"
                value={formData.projectCode}
                readOnly
                title="Assigned automatically when saved"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Project / Event Type *
              </label>
              <select
                value={formData.type}
                onChange={(e) => handleChange('type', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {PROJECT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Category / Sector
              </label>
              <input
                type="text"
                placeholder="e.g. AgriBusiness, Green Energy, Gem & Jewellery"
                value={formData.category}
                onChange={(e) => handleChange('category', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Project / Event Full Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Sabaragamuwa Agro-Tech & Sustainable Export Acceleration Initiative"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => handleChange('status', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Priority</label>
              <select
                value={formData.priority}
                onChange={(e) => handleChange('priority', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Duration (Months)</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={formData.durationMonths}
                onChange={(e) => handleChange('durationMonths', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Start Date *</label>
              <input
                type="date"
                required
                value={formData.startDate}
                onChange={(e) => handleChange('startDate', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Completion Date</label>
              <input
                type="date"
                value={formData.endDate}
                onChange={(e) => handleChange('endDate', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Executive Project Summary & Scope
              </label>
              <textarea
                rows={2}
                placeholder="High-level description of scope, beneficiaries, and interventions."
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Key Strategic Objectives *
              </label>
              <textarea
                rows={2}
                required
                placeholder="Specific development objectives, capacity targets, and MSME growth metrics."
                value={formData.objective}
                onChange={(e) => handleChange('objective', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </Card>
      )}

      {/* Tab 2: Grant & Donor Budget */}
      {activeTab === 'funding' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Funding Modality & Grant Agreement
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Funding Method
              </label>
              <select
                value={formData.fundingMethod}
                onChange={(e) => handleChange('fundingMethod', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {FUNDING_METHODS.map((f) => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Donor / Grant Agency Name
              </label>
              <input
                type="text"
                placeholder="e.g. Asian Development Bank / European Union"
                value={formData.donorName}
                onChange={(e) => handleChange('donorName', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Agency Classification
              </label>
              <input
                type="text"
                placeholder="e.g. Multilateral, Bilateral, INGO, Corporate"
                value={formData.agencyType}
                onChange={(e) => handleChange('agencyType', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Grant / Donor Value (LKR) *
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={formData.grantValue}
                onChange={(e) => handleChange('grantValue', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Chamber Counterpart Fund (LKR)
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={formData.chamberContribution}
                onChange={(e) => handleChange('chamberContribution', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Other Partner Contributions (LKR)
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={formData.otherContribution}
                onChange={(e) => handleChange('otherContribution', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 flex justify-between items-center">
            <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-200 uppercase tracking-wide">
              Computed Total Project Budget
            </span>
            <span className="text-base font-bold text-emerald-700 dark:text-emerald-300">
              Rs. {Number(totalProjectBudget).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Grant Agreement Reference
              </label>
              <input
                type="text"
                placeholder="e.g. ADB/SRI/2026/G-044"
                value={formData.agreementRef}
                onChange={(e) => handleChange('agreementRef', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Agreement Signing Date
              </label>
              <input
                type="date"
                value={formData.agreementDate}
                onChange={(e) => handleChange('agreementDate', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Reporting Frequency / Modality
              </label>
              <input
                type="text"
                placeholder="e.g. Quarterly progress + semi-annual financial audit"
                value={formData.reportingRequirement}
                onChange={(e) => handleChange('reportingRequirement', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </Card>
      )}

      {/* Tab 3: Team & Target Area */}
      {activeTab === 'operations' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Project Leadership & Regional Geographic Coverage
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Project Manager / Lead *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Dr. Senaka Dissanayake"
                value={formData.projectManagerName}
                onChange={(e) => handleChange('projectManagerName', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Project Manager Contact Phone
              </label>
              <input
                type="text"
                placeholder="e.g. 077-1234567"
                value={formData.projectManagerContact}
                onChange={(e) => handleChange('projectManagerContact', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Project Team Members & Key Consultants
              </label>
              <input
                type="text"
                placeholder="e.g. M&E Officer, Finance Officer, Field Extension Officer (Ratnapura)"
                value={formData.projectTeamMembers}
                onChange={(e) => handleChange('projectTeamMembers', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Target District
              </label>
              <select
                value={formData.district}
                onChange={(e) => handleChange('district', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value="Ratnapura">Ratnapura District</option>
                <option value="Kegalle">Kegalle District</option>
                <option value="AllSabaragamuwa">All Sabaragamuwa Province</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Divisional Secretariats (DS Divisions Covered)
              </label>
              <input
                type="text"
                placeholder="e.g. Ratnapura, Pelmadulla, Balangoda, Nivithigala"
                value={formData.divisionalSecretariats}
                onChange={(e) => handleChange('divisionalSecretariats', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <h4 className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase mb-3">
              Event Specific Particulars (Applicable if Type is Expo/Awards/Event)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Event Venue</label>
                <input
                  type="text"
                  placeholder="e.g. Grand Silver Ray Hotel, Pelmadulla"
                  value={formData.eventVenue}
                  onChange={(e) => handleChange('eventVenue', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Event Date</label>
                <input
                  type="date"
                  value={formData.eventDate}
                  onChange={(e) => handleChange('eventDate', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Guest Speakers / Dignitaries</label>
                <input
                  type="text"
                  placeholder="e.g. Governor of Sabaragamuwa, Minister of Industries"
                  value={formData.guestSpeakers}
                  onChange={(e) => handleChange('guestSpeakers', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Tab 4: Milestones & Activities */}
      {activeTab === 'workplan' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Project Milestones & Key Activities Tracker
            </h3>
            <Button type="button" variant="outline" size="sm" onClick={addActivity}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Activity
            </Button>
          </div>

          <div className="space-y-3">
            {formData.activities.map((act, idx) => (
              <div key={idx} className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                <div className="md:col-span-2">
                  <label className="text-[11px] font-medium text-slate-500">Activity Code</label>
                  <input
                    type="text"
                    value={act.activityCode}
                    onChange={(e) => updateActivity(idx, 'activityCode', e.target.value)}
                    className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="text-[11px] font-medium text-slate-500">Description</label>
                  <input
                    type="text"
                    placeholder="Milestone description"
                    value={act.description}
                    onChange={(e) => updateActivity(idx, 'description', e.target.value)}
                    className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-[11px] font-medium text-slate-500">Planned Date</label>
                  <input
                    type="date"
                    value={act.plannedDate}
                    onChange={(e) => updateActivity(idx, 'plannedDate', e.target.value)}
                    className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-[11px] font-medium text-slate-500">Status</label>
                  <select
                    value={act.status}
                    onChange={(e) => updateActivity(idx, 'status', e.target.value)}
                    className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="NotStarted">Not Started</option>
                    <option value="InProgress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Delayed">Delayed</option>
                  </select>
                </div>
                <div className="md:col-span-1">
                  <label className="text-[11px] font-medium text-slate-500">% Done</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={act.progressPercentage}
                    onChange={(e) => updateActivity(idx, 'progressPercentage', Number(e.target.value))}
                    className="w-full px-1.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-center"
                  />
                </div>
                <div className="md:col-span-1 pt-4 text-right">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeActivity(idx)}
                    disabled={formData.activities.length === 1}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Tab 5: Financial Monitor */}
      {activeTab === 'financials' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Project Financial Execution & Balance Monitoring
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Total Actual Project Revenue / Inflows (LKR)
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={formData.totalIncome}
                onChange={(e) => handleChange('totalIncome', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Total Actual Expenditures / Disbursed (LKR)
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={formData.actualExpense}
                onChange={(e) => handleChange('actualExpense', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
              <span className="text-xs text-slate-500 uppercase font-medium">Total Project Budget</span>
              <div className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                Rs. {Number(totalProjectBudget).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50 dark:bg-emerald-950/20">
              <span className="text-xs text-emerald-800 dark:text-emerald-300 uppercase font-medium">Available Balance</span>
              <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                Rs. {Number(balanceAvailable).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-cyan-200 dark:border-cyan-800/40 bg-cyan-50 dark:bg-cyan-950/20">
              <span className="text-xs text-cyan-800 dark:text-cyan-300 uppercase font-medium">Net Operating Surplus</span>
              <div className="text-lg font-bold text-cyan-700 dark:text-cyan-400 mt-1">
                Rs. {Number(surplusDeficit).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Tab 6: Impact KPIs & Docs */}
      {activeTab === 'kpis' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-3">
              Impact Indicators & Tangible Outcomes
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Target Beneficiaries</label>
                <input
                  type="number"
                  min="0"
                  value={formData.targetBeneficiaries}
                  onChange={(e) => handleChange('targetBeneficiaries', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Actual Beneficiaries</label>
                <input
                  type="number"
                  min="0"
                  value={formData.actualBeneficiaries}
                  onChange={(e) => handleChange('actualBeneficiaries', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Businesses Supported</label>
                <input
                  type="number"
                  min="0"
                  value={formData.businessesSupported}
                  onChange={(e) => handleChange('businessesSupported', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Jobs Created / Secured</label>
                <input
                  type="number"
                  min="0"
                  value={formData.jobsCreated}
                  onChange={(e) => handleChange('jobsCreated', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">New Partnerships</label>
                <input
                  type="number"
                  min="0"
                  value={formData.newPartnershipsFormed}
                  onChange={(e) => handleChange('newPartnershipsFormed', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Key Institutional & Sector Improvements
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. 45 smallholders certified organic; established cold storage facility."
                  value={formData.keyImprovements}
                  onChange={(e) => handleChange('keyImprovements', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Success Stories / Human Impact
                </label>
                <textarea
                  rows={2}
                  placeholder="Case studies and success narratives for donor reporting."
                  value={formData.successStories}
                  onChange={(e) => handleChange('successStories', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-3">
              Document Checklist & Archival Proofs
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {CHECKLIST_ITEMS.map((item) => (
                <label
                  key={item.key}
                  className="flex items-center space-x-2 p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer text-xs"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(formData.documentsChecklist?.[item.key])}
                    onChange={() => handleDocumentToggle(item.key)}
                    className="rounded border-slate-300 text-emerald-500 focus:ring-emerald-500"
                  />
                  <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                </label>
              ))}
            </div>
          </div>
        </Card>
      )}

      {/* Action Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="text-xs text-slate-500">
          * Required fields. All records persisted directly to SCCI PostgreSQL database.
        </div>
        <div className="flex space-x-3">
          <LoadingButton
            type="submit"
            isLoading={createMutation.isPending || updateMutation.isPending}
            className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-medium rounded-lg text-sm transition-all shadow-sm dark:shadow-[0_0_15px_rgba(16,185,129,0.25)]"
          >
            <CheckCircle2 className="w-4 h-4 mr-1.5" />
            {isEditing ? 'Update Project / Event' : 'Save Project Record'}
          </LoadingButton>
        </div>
      </div>
    </form>
  );
}

