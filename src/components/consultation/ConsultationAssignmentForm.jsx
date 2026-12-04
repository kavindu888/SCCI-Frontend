import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useCreateConsultationAssignment, useUpdateConsultationAssignment } from '@/hooks/useConsultationAssignments';
import { todayDateOnly } from '@/lib/formatters';
import { Plus, Trash2, CheckCircle2, Stethoscope, Star } from 'lucide-react';

const ASSIGNMENT_TYPES = [
  { value: 'BusinessDiagnostic', label: 'Holistic 16-Area Business Health Diagnostic' },
  { value: 'LeanManufacturing', label: 'Lean Operations & Industrial Waste Reduction' },
  { value: 'FinancialRestructuring', label: 'Financial Management & Working Capital Advisory' },
  { value: 'MarketStrategy', label: 'Export Market Strategy & Value Chain Development' },
  { value: 'QualityCertification', label: 'Quality Standards & GMP/ISO Certification Audit' },
  { value: 'TaxComplianceAdvisory', label: 'Corporate Tax, VAT & Statutory Compliance Advisory' },
  { value: 'BusinessPlanDevelopment', label: 'Bankable Feasibility Study & Business Plan' },
  { value: 'Other', label: 'Other Specialized Diagnostic Consultation' },
];

const DIAGNOSTIC_AREAS = [
  { key: 'businessModel', label: '1. Business Model & Value Proposition' },
  { key: 'strategicPlanning', label: '2. Strategic Planning & Governance' },
  { key: 'financialManagement', label: '3. Financial Management & Cashflow' },
  { key: 'costingAndPricing', label: '4. Product Costing & Pricing Accuracy' },
  { key: 'productionAndOperations', label: '5. Production & Operational Efficiency' },
  { key: 'qualityManagement', label: '6. Quality Assurance & Compliance' },
  { key: 'supplyChainAndProcurement', label: '7. Supply Chain & Raw Material Sourcing' },
  { key: 'marketingAndSales', label: '8. Marketing Channels & Sales Conversion' },
  { key: 'brandingAndDigitalPresence', label: '9. Branding, Packaging & E-Commerce' },
  { key: 'exportReadiness', label: '10. Export Readiness & Trade Norms' },
  { key: 'humanResources', label: '11. Human Resources, Skills & Retention' },
  { key: 'legalAndRegulatoryCompliance', label: '12. Legal, Statutory & Licensing' },
  { key: 'informationTechnology', label: '13. Information Technology & Digitalization' },
  { key: 'environmentalAndGreenPractices', label: '14. Green Practices & Energy Management' },
  { key: 'riskManagement', label: '15. Business Continuity & Risk Mitigation' },
  { key: 'growthOpportunities', label: '16. Innovation & Scaling Opportunities' },
];

const CHECKLIST_ITEMS = [
  { key: 'diagnosticScopeForm', label: '1. Diagnostic Terms of Reference (ToR)' },
  { key: 'ndaSigned', label: '2. Non-Disclosure Agreement (NDA) Signed' },
  { key: 'siteAuditNotes', label: '3. Factory / Office Physical Audit Notes' },
  { key: 'financialStatementsCopy', label: '4. Client Historical Financial Statements' },
  { key: 'draftFindingsReport', label: '5. Preliminary Diagnostic Findings Deck' },
  { key: 'finalAdvisoryReport', label: '6. Formal Comprehensive Advisory Report' },
  { key: 'actionRoadmapSigned', label: '7. Agreed Corrective Action Roadmap' },
  { key: 'consultantInvoice', label: '8. Professional Consultant Tax Invoice' },
  { key: 'clientCompletionSignoff', label: '9. Client Sign-off & Acceptance Certificate' },
  { key: 'chamberReceipt', label: '10. Chamber Official Receipt for Service Fee' },
];

export default function ConsultationAssignmentForm({ initialData = null, onSuccess }) {
  const isEditing = Boolean(initialData?.id);
  const createMutation = useCreateConsultationAssignment({ onSuccess });
  const updateMutation = useUpdateConsultationAssignment(initialData?.id, { onSuccess });

  const [activeTab, setActiveTab] = useState('client');

  const defaultMatrix = useMemo(() => {
    const m = {};
    DIAGNOSTIC_AREAS.forEach(({ key }) => {
      m[key] = { score: 3, observations: '' };
    });
    return m;
  }, []);

  const [formData, setFormData] = useState({
    recordingCode: initialData?.recordingCode || '',
    assignmentType: initialData?.assignmentType || 'BusinessDiagnostic',
    title: initialData?.title || '',
    dateReceived: initialData?.dateReceived || todayDateOnly(),
    startDate: initialData?.startDate || todayDateOnly(),
    completionDate: initialData?.completionDate || '',
    duration: initialData?.duration || '4 Weeks',
    status: initialData?.status || 'InProgress',
    clientType: initialData?.clientType || 'Member',
    sector: initialData?.sector || 'Manufacturing & Industrial',
    district: initialData?.district || 'Ratnapura',
    divisionalSecretariat: initialData?.divisionalSecretariat || 'Kuruwita',
    clientBusinessName: initialData?.clientBusinessName || '',
    clientContactPerson: initialData?.clientContactPerson || '',
    clientDesignation: initialData?.clientDesignation || 'Managing Director',
    clientPhone: initialData?.clientPhone || '',
    clientEmail: initialData?.clientEmail || '',
    businessScale: initialData?.businessScale || 'Small',
    clientBrief: initialData?.clientBrief || '',
    keyAreasCovered: initialData?.keyAreasCovered || {
      operations: true,
      financial: true,
      marketing: true,
      quality: true,
    },
    diagnosticMatrix: initialData?.diagnosticMatrix || defaultMatrix,
    leadConsultantName: initialData?.leadConsultantName || '',
    consultantDesignation: initialData?.consultantDesignation || 'Senior Diagnostic Consultant',
    consultantAffiliation: initialData?.consultantAffiliation || 'SCCI Advisory Panel',
    consultantContact: initialData?.consultantContact || '',
    billingType: initialData?.billingType || 'Daily',
    consultantRate: initialData?.consultantRate || 40000,
    totalHoursDays: initialData?.totalHoursDays || 8,
    totalProfessionalFee: initialData?.totalProfessionalFee || 320000,
    strengthsIdentified: initialData?.strengthsIdentified || '',
    weaknessesIdentified: initialData?.weaknessesIdentified || '',
    opportunities: initialData?.opportunities || '',
    threatsAndRisks: initialData?.threatsAndRisks || '',
    actionPlanRecommendations: initialData?.actionPlanRecommendations || '',
    totalIncome: initialData?.totalIncome || 450000,
    totalExpense: initialData?.totalExpense || 350000,
    clientSatisfactionRating: initialData?.clientSatisfactionRating || 5,
    clientTestimonial: initialData?.clientTestimonial || '',
    followUpRequired: initialData?.followUpRequired ?? true,
    documentChecklist: initialData?.documentChecklist || {},
    preparedByName: initialData?.preparedByName || 'Business Advisor',
    preparedByDate: initialData?.preparedByDate || todayDateOnly(),
    reviewedByName: initialData?.reviewedByName || '',
    reviewedByDate: initialData?.reviewedByDate || '',
    approvedByName: initialData?.approvedByName || '',
    approvedByDate: initialData?.approvedByDate || '',
    approvalStatus: initialData?.approvalStatus || 'Draft',
    activities: initialData?.activities || [
      {
        activityDate: todayDateOnly(),
        activityDescription: 'Initial Factory Site Diagnostic Walkthrough',
        hoursSpent: 8,
        consultantName: 'Lead Consultant',
        findings: '',
      },
    ],
    followUps: initialData?.followUps || [
      {
        recommendation: '',
        responsiblePerson: '',
        targetDate: '',
        reviewDate: '',
        implementationStatus: 'Pending',
        impactNoticed: '',
      },
    ],
  });

  // Financial calculations
  const totalProfessionalFee = useMemo(() => {
    return Number(formData.consultantRate || 0) * Number(formData.totalHoursDays || 0);
  }, [formData.consultantRate, formData.totalHoursDays]);

  const grossSurplusDeficit = useMemo(() => {
    return Number(formData.totalIncome || 0) - Number(formData.totalExpense || 0);
  }, [formData.totalIncome, formData.totalExpense]);

  const chamberServiceChargeMargin = useMemo(() => {
    return Number(formData.totalIncome || 0) - totalProfessionalFee;
  }, [formData.totalIncome, totalProfessionalFee]);

  const profitMarginPercent = useMemo(() => {
    const income = Number(formData.totalIncome || 0);
    return income > 0 ? (grossSurplusDeficit / income) * 100 : 0;
  }, [formData.totalIncome, grossSurplusDeficit]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleDocumentToggle = (key) => {
    setFormData((prev) => ({
      ...prev,
      documentChecklist: {
        ...prev.documentChecklist,
        [key]: !prev.documentChecklist?.[key],
      },
    }));
  };

  const handleMatrixChange = (areaKey, field, val) => {
    setFormData((prev) => ({
      ...prev,
      diagnosticMatrix: {
        ...prev.diagnosticMatrix,
        [areaKey]: {
          ...prev.diagnosticMatrix?.[areaKey],
          [field]: val,
        },
      },
    }));
  };

  // Activities helpers
  const addActivity = () => {
    setFormData((prev) => ({
      ...prev,
      activities: [
        ...prev.activities,
        {
          activityDate: todayDateOnly(),
          activityDescription: '',
          hoursSpent: 8,
          consultantName: formData.leadConsultantName || 'Consultant',
          findings: '',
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

  // Follow-up helpers
  const addFollowUp = () => {
    setFormData((prev) => ({
      ...prev,
      followUps: [
        ...prev.followUps,
        {
          recommendation: '',
          responsiblePerson: '',
          targetDate: '',
          reviewDate: '',
          implementationStatus: 'Pending',
          impactNoticed: '',
        },
      ],
    }));
  };

  const removeFollowUp = (idx) => {
    setFormData((prev) => ({
      ...prev,
      followUps: prev.followUps.filter((_, i) => i !== idx),
    }));
  };

  const updateFollowUp = (idx, field, val) => {
    setFormData((prev) => {
      const next = [...prev.followUps];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, followUps: next };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      ...formData,
      totalProfessionalFee,
      grossSurplusDeficit,
      chamberServiceChargeMargin,
      netContributionToChamber: grossSurplusDeficit,
      profitMarginPercent: Number(profitMarginPercent.toFixed(2)),
    };
    if (isEditing) {
      updateMutation.mutate(payload);
    } else {
      createMutation.mutate(payload);
    }
  };

  const tabs = [
    { id: 'client', label: '1. Client Profile & Brief' },
    { id: 'matrix', label: '2. 16-Area Diagnostic Grid' },
    { id: 'consultant', label: '3. Consultant & Activity Log' },
    { id: 'financials', label: '4. Margins & Pricing' },
    { id: 'actionplan', label: '5. Action Plan & Follow-up' },
    { id: 'signoff', label: '6. Sign-off & Checklist' },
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

      {/* Tab 1: Client Profile & Brief */}
      {activeTab === 'client' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
            <Stethoscope className="w-4 h-4" /> Client Business & Assignment Scope
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Assignment Type *
              </label>
              <select
                value={formData.assignmentType}
                onChange={(e) => handleChange('assignmentType', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {ASSIGNMENT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Recording Code (Auto-generated if empty)
              </label>
              <input
                type="text"
                placeholder="e.g. SCCI-BC-2026-001"
                value={formData.recordingCode}
                readOnly
                title="Assigned automatically when saved"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Client Membership Type
              </label>
              <select
                value={formData.clientType}
                onChange={(e) => handleChange('clientType', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value="Member">Chamber Member (Preferential Tariff)</option>
                <option value="NonMember">Non-Member Business</option>
                <option value="Startup">Early-Stage Startup</option>
                <option value="Cooperative">Producer Cooperative</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Assignment Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Financial & Operational Diagnostic for Ratnapura Porcelain & Refractory Works"
                value={formData.title}
                onChange={(e) => handleChange('title', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Client Enterprise Name *
              </label>
              <input
                type="text"
                required
                placeholder="Business Name"
                value={formData.clientBusinessName}
                onChange={(e) => handleChange('clientBusinessName', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Contact Person Name
              </label>
              <input
                type="text"
                placeholder="Managing Director / Owner"
                value={formData.clientContactPerson}
                onChange={(e) => handleChange('clientContactPerson', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                placeholder="045-xxxxxxx / 077-xxxxxxx"
                value={formData.clientPhone}
                onChange={(e) => handleChange('clientPhone', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                District / Divisional Secretariat
              </label>
              <div className="flex gap-2">
                <select
                  value={formData.district}
                  onChange={(e) => handleChange('district', e.target.value)}
                  className="w-1/2 px-2 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="Ratnapura">Ratnapura</option>
                  <option value="Kegalle">Kegalle</option>
                </select>
                <input
                  type="text"
                  placeholder="DS Area"
                  value={formData.divisionalSecretariat}
                  onChange={(e) => handleChange('divisionalSecretariat', e.target.value)}
                  className="w-1/2 px-2 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Start Date *
              </label>
              <input
                type="date"
                required
                value={formData.startDate}
                onChange={(e) => handleChange('startDate', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Estimated Duration
              </label>
              <input
                type="text"
                placeholder="e.g. 6 Weeks (12 On-site Days)"
                value={formData.duration}
                onChange={(e) => handleChange('duration', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Assignment Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => handleChange('status', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value="InProgress">In Progress</option>
                <option value="DiagnosticPhase">Diagnostic Phase</option>
                <option value="Implementation">Implementation</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="pt-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Client Problem Statement & Diagnostic Brief *
            </label>
            <textarea
              rows={3}
              required
              placeholder="State the core challenges identified by the client (e.g. high defect rate, cashflow bottlenecks, energy losses, lack of export compliance)."
              value={formData.clientBrief}
              onChange={(e) => handleChange('clientBrief', e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>
        </Card>
      )}

      {/* Tab 2: 16-Area Diagnostic Grid */}
      {activeTab === 'matrix' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                16-Area Diagnostic Assessment Matrix
              </h3>
              <p className="text-xs text-slate-500">
                Rate each functional business domain from 1 (Critical Vulnerability) to 5 (Industry Benchmark).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {DIAGNOSTIC_AREAS.map(({ key, label }) => {
              const currentScore = formData.diagnosticMatrix?.[key]?.score || 3;
              const currentObs = formData.diagnosticMatrix?.[key]?.observations || '';
              return (
                <div
                  key={key}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{label}</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => handleMatrixChange(key, 'score', s)}
                          className={`w-5 h-5 rounded text-[10px] font-bold transition-all ${
                            currentScore === s
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-300'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="text"
                    placeholder="Key observation or diagnostic finding..."
                    value={currentObs}
                    onChange={(e) => handleMatrixChange(key, 'observations', e.target.value)}
                    className="w-full px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Tab 3: Consultant & Activity Log */}
      {activeTab === 'consultant' && (
        <div className="space-y-6">
          <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Lead Consultant & Professional Fee Terms
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Lead Consultant Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Eng. Priyantha Gamage"
                  value={formData.leadConsultantName}
                  onChange={(e) => handleChange('leadConsultantName', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Designation / Professional Qualification
                </label>
                <input
                  type="text"
                  placeholder="BSc Eng, Lean Black Belt, MBA"
                  value={formData.consultantDesignation}
                  onChange={(e) => handleChange('consultantDesignation', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Billing Basis
                </label>
                <select
                  value={formData.billingType}
                  onChange={(e) => handleChange('billingType', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="Daily">Daily Advisory Rate</option>
                  <option value="Hourly">Hourly Consulting Rate</option>
                  <option value="LumpSum">Lump Sum Milestone Contract</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Consultant Rate (LKR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={formData.consultantRate}
                  onChange={(e) => handleChange('consultantRate', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Total Hours / Days Committed
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={formData.totalHoursDays}
                  onChange={(e) => handleChange('totalHoursDays', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Computed Professional Fee (LKR)
                </label>
                <div className="w-full px-3 py-2 text-sm font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-emerald-600 dark:text-emerald-400">
                  Rs. {Number(totalProfessionalFee).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Diagnostic Activity Log & On-site Visits ({formData.activities.length})
              </h3>
              <Button type="button" variant="outline" size="sm" onClick={addActivity}>
                <Plus className="w-3.5 h-3.5 mr-1" /> Log Site Activity
              </Button>
            </div>

            <div className="space-y-3">
              {formData.activities.map((act, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
                >
                  <div className="md:col-span-2">
                    <label className="text-[11px] font-medium text-slate-500">Date</label>
                    <input
                      type="date"
                      value={act.activityDate}
                      onChange={(e) => updateActivity(idx, 'activityDate', e.target.value)}
                      className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <label className="text-[11px] font-medium text-slate-500">Activity Description</label>
                    <input
                      type="text"
                      placeholder="e.g. Kiln thermal balance test"
                      value={act.activityDescription}
                      onChange={(e) => updateActivity(idx, 'activityDescription', e.target.value)}
                      className="w-full px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="md:col-span-5">
                    <label className="text-[11px] font-medium text-slate-500">Findings & Evidence Noted</label>
                    <input
                      type="text"
                      placeholder="Specific data recorded"
                      value={act.findings}
                      onChange={(e) => updateActivity(idx, 'findings', e.target.value)}
                      className="w-full px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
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
        </div>
      )}

      {/* Tab 4: Margins & Pricing */}
      {activeTab === 'financials' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Consultation Fee Structure & Chamber Operating Margin
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Total Invoiced to Client / Revenue (LKR) *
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
                Total Direct Assignment Expenses (LKR)
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={formData.totalExpense}
                onChange={(e) => handleChange('totalExpense', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
              <span className="text-xs text-slate-500 uppercase font-medium">Chamber Service Fee Margin</span>
              <div className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                Rs. {Number(chamberServiceChargeMargin).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Revenue minus Consultant Fee</div>
            </div>

            <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50 dark:bg-emerald-950/20">
              <span className="text-xs text-emerald-800 dark:text-emerald-300 uppercase font-medium">Net Chamber Contribution</span>
              <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                Rs. {Number(grossSurplusDeficit).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
              </div>
              <div className="text-[10px] text-emerald-600/80 mt-0.5">Surplus over all expenses</div>
            </div>

            <div className="p-4 rounded-xl border border-cyan-200 dark:border-cyan-800/40 bg-cyan-50 dark:bg-cyan-950/20">
              <span className="text-xs text-cyan-800 dark:text-cyan-300 uppercase font-medium">Chamber Operating Margin</span>
              <div className="text-lg font-bold text-cyan-700 dark:text-cyan-400 mt-1">
                {profitMarginPercent.toFixed(1)}%
              </div>
              <div className="text-[10px] text-cyan-600/80 mt-0.5">Return on Diagnostic Revenue</div>
            </div>
          </div>
        </Card>
      )}

      {/* Tab 5: Action Plan & Follow-up */}
      {activeTab === 'actionplan' && (
        <div className="space-y-6">
          <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Diagnostic Synthesis & Corrective Roadmap
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Core Identified Strengths
                </label>
                <textarea
                  rows={3}
                  placeholder="Key competitive advantages of the enterprise..."
                  value={formData.strengthsIdentified}
                  onChange={(e) => handleChange('strengthsIdentified', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Primary Identified Weaknesses & Deficiencies
                </label>
                <textarea
                  rows={3}
                  placeholder="Operational bottlenecks, waste points, or compliance gaps..."
                  value={formData.weaknessesIdentified}
                  onChange={(e) => handleChange('weaknessesIdentified', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Action Plan & Strategic Recommendations *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Numbered roadmap of recommended operational, financial, or technology upgrades..."
                  value={formData.actionPlanRecommendations}
                  onChange={(e) => handleChange('actionPlanRecommendations', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </Card>

          <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Quarterly Follow-up Matrix & Milestones ({formData.followUps.length})
              </h3>
              <Button type="button" variant="outline" size="sm" onClick={addFollowUp}>
                <Plus className="w-3.5 h-3.5 mr-1" /> Add Follow-up Item
              </Button>
            </div>

            <div className="space-y-3">
              {formData.followUps.map((f, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
                >
                  <div className="md:col-span-5">
                    <label className="text-[11px] font-medium text-slate-500">Agreed Recommendation</label>
                    <input
                      type="text"
                      placeholder="e.g. Install ceramic fiber insulation in Kiln #1"
                      value={f.recommendation}
                      onChange={(e) => updateFollowUp(idx, 'recommendation', e.target.value)}
                      className="w-full px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="text-[11px] font-medium text-slate-500">Responsible Lead</label>
                    <input
                      type="text"
                      placeholder="Enterprise Plant Manager"
                      value={f.responsiblePerson}
                      onChange={(e) => updateFollowUp(idx, 'responsiblePerson', e.target.value)}
                      className="w-full px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-[11px] font-medium text-slate-500">Target Date</label>
                    <input
                      type="date"
                      value={f.targetDate}
                      onChange={(e) => updateFollowUp(idx, 'targetDate', e.target.value)}
                      className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="md:col-span-1">
                    <label className="text-[11px] font-medium text-slate-500">Status</label>
                    <select
                      value={f.implementationStatus}
                      onChange={(e) => updateFollowUp(idx, 'implementationStatus', e.target.value)}
                      className="w-full px-1.5 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    >
                      <option value="Pending">Pending</option>
                      <option value="InProgress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                  <div className="md:col-span-1 pt-4 text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFollowUp(idx)}
                      disabled={formData.followUps.length === 1}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Tab 6: Sign-off & Checklist */}
      {activeTab === 'signoff' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-3">
              Client Feedback & Testimonial
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Client Satisfaction Rating (1-5)
                </label>
                <select
                  value={formData.clientSatisfactionRating}
                  onChange={(e) => handleChange('clientSatisfactionRating', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>{r} Stars</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Client Testimonial / Impact Statement
                </label>
                <input
                  type="text"
                  placeholder="e.g. Reduced firing scrap rate from 18% down to 6.5% within 30 days."
                  value={formData.clientTestimonial}
                  onChange={(e) => handleChange('clientTestimonial', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-3">
              Diagnostic Verification Checklist (10 Items)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {CHECKLIST_ITEMS.map((item) => (
                <label
                  key={item.key}
                  className="flex items-center space-x-2 p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer text-xs"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(formData.documentChecklist?.[item.key])}
                    onChange={() => handleDocumentToggle(item.key)}
                    className="rounded border-slate-300 text-emerald-500 focus:ring-emerald-500"
                  />
                  <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-3">
              3-Tier Chamber Governance Sign-Off
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">1. Prepared By</span>
                <input
                  type="text"
                  placeholder="Business Advisor"
                  value={formData.preparedByName}
                  onChange={(e) => handleChange('preparedByName', e.target.value)}
                  className="mt-2 w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="date"
                  value={formData.preparedByDate}
                  onChange={(e) => handleChange('preparedByDate', e.target.value)}
                  className="mt-1.5 w-full px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">2. Reviewed By</span>
                <input
                  type="text"
                  placeholder="Director Enterprise Dev"
                  value={formData.reviewedByName}
                  onChange={(e) => handleChange('reviewedByName', e.target.value)}
                  className="mt-2 w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="date"
                  value={formData.reviewedByDate}
                  onChange={(e) => handleChange('reviewedByDate', e.target.value)}
                  className="mt-1.5 w-full px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">3. Approved By</span>
                <input
                  type="text"
                  placeholder="Secretary General / CEO"
                  value={formData.approvedByName}
                  onChange={(e) => handleChange('approvedByName', e.target.value)}
                  className="mt-2 w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="date"
                  value={formData.approvedByDate}
                  onChange={(e) => handleChange('approvedByDate', e.target.value)}
                  className="mt-1.5 w-full px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Action Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="text-xs text-slate-500">
          * Required fields. All records persist to PostgreSQL database with complete Dark & Light theme styling.
        </div>
        <div className="flex space-x-3">
          <LoadingButton
            type="submit"
            isLoading={createMutation.isPending || updateMutation.isPending}
            className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-medium rounded-lg text-sm transition-all shadow-sm dark:shadow-[0_0_15px_rgba(16,185,129,0.25)]"
          >
            <CheckCircle2 className="w-4 h-4 mr-1.5" />
            {isEditing ? 'Update Diagnostic Record' : 'Save Diagnostic Assignment'}
          </LoadingButton>
        </div>
      </div>
    </form>
  );
}

