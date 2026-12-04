import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useCreateLobbyingActivity, useUpdateLobbyingActivity } from '@/hooks/useLobbyingActivities';
import { todayDateOnly } from '@/lib/formatters';
import { Plus, Trash2, CheckCircle2 } from 'lucide-react';

const ACTIVITY_TYPES = [
  { value: 'PolicyAdvocacy', label: 'Policy Advocacy / Government Lobbying' },
  { value: 'LobbyingMeeting', label: 'Lobbying & Bilateral Dialogue Meeting' },
  { value: 'NetworkingMeeting', label: 'B2B & Stakeholder Networking Forum' },
  { value: 'PublicPrivateDialogue', label: 'Public-Private Sector Dialogue (PPD)' },
  { value: 'GovernmentDelegation', label: 'Government & Ministerial Delegation' },
  { value: 'StakeholderForum', label: 'Regional Stakeholder / Industry Consultative Forum' },
  { value: 'Other', label: 'Other Advocacy Event' },
];

const STAKEHOLDER_TYPES = [
  { value: 'GovernmentMinistry', label: 'Central Government Ministry / Department' },
  { value: 'ProvincialCouncil', label: 'Sabaragamuwa Provincial Council / Local Authority' },
  { value: 'StatutoryBoard', label: 'Statutory Board (EDB, BOI, NGJA, SLTDA)' },
  { value: 'FinancialInstitution', label: 'Commercial Bank / Financial Institution' },
  { value: 'DiplomaticMission', label: 'Foreign Embassy / High Commission / Trade Mission' },
  { value: 'DonorAgency', label: 'Development Agency (ADB, World Bank, EU, JICA, USAID)' },
  { value: 'IndustryAssociation', label: 'Trade Association / Industry Chamber' },
  { value: 'PrivateCorporate', label: 'Private Corporate Enterprise' },
];

const STRATEGIC_AREAS = [
  'Policy Advocacy',
  'Export Development & Market Access',
  'MSME Access to Finance',
  'Regional Infrastructure & Industrial Zones',
  'Gem & Jewellery Value Addition',
  'Agri-Processing & Plantation Sector',
  'Youth & Women Entrepreneurship',
  'Digital Transformation & Green Economy',
];

const CHECKLIST_ITEMS = [
  { key: 'meetingAgenda', label: '1. Official Meeting Agenda' },
  { key: 'attendanceRegister', label: '2. Signed Attendance Sheet / Participant List' },
  { key: 'policyBrief', label: '3. Chamber Policy Brief / Position Paper Submitted' },
  { key: 'meetingMinutes', label: '4. Formal Meeting Minutes / Notes' },
  { key: 'presentations', label: '5. Slide Decks & Presentation Materials' },
  { key: 'photographs', label: '6. High-Resolution Photographs' },
  { key: 'stakeholderResponseLetter', label: '7. Written Ministry / Stakeholder Response' },
  { key: 'pressRelease', label: '8. Press Release / Media Coverage Clippings' },
  { key: 'expenseReceipts', label: '9. Expense Invoices & Vouchers' },
];

export default function LobbyingActivityForm({ initialData = null, onSuccess }) {
  const isEditing = Boolean(initialData?.id);
  const createMutation = useCreateLobbyingActivity({ onSuccess });
  const updateMutation = useUpdateLobbyingActivity(initialData?.id, { onSuccess });

  const [activeTab, setActiveTab] = useState('overview');

  const [formData, setFormData] = useState({
    recordingCode: initialData?.recordingCode || '',
    activityType: initialData?.activityType || 'PolicyAdvocacy',
    title: initialData?.title || '',
    date: initialData?.date || todayDateOnly(),
    time: initialData?.time || '10:00 AM',
    venuePlatform: initialData?.venuePlatform || '',
    organisedBy: initialData?.organisedBy || 'SCCI Executive Directorate',
    chamberRepresentatives: initialData?.chamberRepresentatives || '',
    stakeholderOrgName: initialData?.stakeholderOrgName || '',
    stakeholderOrgType: initialData?.stakeholderOrgType || 'GovernmentMinistry',
    stakeholderRepName: initialData?.stakeholderRepName || '',
    stakeholderRepDesignation: initialData?.stakeholderRepDesignation || '',
    stakeholderContact: initialData?.stakeholderContact || '',
    stakeholderEmail: initialData?.stakeholderEmail || '',
    district: initialData?.district || 'Ratnapura',
    mainObjective: initialData?.mainObjective || '',
    businessIssue: initialData?.businessIssue || '',
    policyArea: initialData?.policyArea || '',
    background: initialData?.background || '',
    chamberPosition: initialData?.chamberPosition || '',
    outcomesAndCommitments: initialData?.outcomesAndCommitments || '',
    networkingValueAssessment: initialData?.networkingValueAssessment || {
      highLevelAccess: true,
      decisionMakerEngagement: true,
      mediaVisibility: false,
      followUpMechanism: true,
      partnershipPotential: true,
      policyInfluencePotential: true,
    },
    meetingCost: initialData?.meetingCost || 0,
    travelCost: initialData?.travelCost || 0,
    hospitalityCost: initialData?.hospitalityCost || 0,
    otherExpenses: initialData?.otherExpenses || 0,
    supportingDocuments: initialData?.supportingDocuments || {},
    importanceLevel: initialData?.importanceLevel || 'High',
    strategicAreaLinked: initialData?.strategicAreaLinked || 'Policy Advocacy',
    impactAssessment: initialData?.impactAssessment || '',
    lessonsLearned: initialData?.lessonsLearned || '',
    recommendations: initialData?.recommendations || '',
    preparedByName: initialData?.preparedByName || 'Advocacy Officer',
    preparedByDate: initialData?.preparedByDate || todayDateOnly(),
    reviewedByName: initialData?.reviewedByName || '',
    reviewedByDate: initialData?.reviewedByDate || '',
    approvedByName: initialData?.approvedByName || '',
    approvedByDate: initialData?.approvedByDate || '',
    approvalStatus: initialData?.approvalStatus || 'Draft',
    agendaItems: initialData?.agendaItems || [
      { agendaItem: '', keyDiscussionPoints: '', stakeholderResponse: '' },
    ],
    followUpActions: initialData?.followUpActions || [
      { actionRequired: '', responsiblePersonInstitution: '', deadline: '', status: 'Pending' },
    ],
  });

  const totalCost = useMemo(() => {
    return (
      Number(formData.meetingCost || 0) +
      Number(formData.travelCost || 0) +
      Number(formData.hospitalityCost || 0) +
      Number(formData.otherExpenses || 0)
    );
  }, [formData.meetingCost, formData.travelCost, formData.hospitalityCost, formData.otherExpenses]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleDocumentToggle = (key) => {
    setFormData((prev) => ({
      ...prev,
      supportingDocuments: {
        ...prev.supportingDocuments,
        [key]: !prev.supportingDocuments?.[key],
      },
    }));
  };

  const handleAssessmentToggle = (key) => {
    setFormData((prev) => ({
      ...prev,
      networkingValueAssessment: {
        ...prev.networkingValueAssessment,
        [key]: !prev.networkingValueAssessment?.[key],
      },
    }));
  };

  // Agenda items helper
  const addAgendaItem = () => {
    setFormData((prev) => ({
      ...prev,
      agendaItems: [
        ...prev.agendaItems,
        { agendaItem: '', keyDiscussionPoints: '', stakeholderResponse: '' },
      ],
    }));
  };

  const removeAgendaItem = (idx) => {
    setFormData((prev) => ({
      ...prev,
      agendaItems: prev.agendaItems.filter((_, i) => i !== idx),
    }));
  };

  const updateAgendaItem = (idx, field, val) => {
    setFormData((prev) => {
      const next = [...prev.agendaItems];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, agendaItems: next };
    });
  };

  // Follow-up actions helper
  const addFollowUpAction = () => {
    setFormData((prev) => ({
      ...prev,
      followUpActions: [
        ...prev.followUpActions,
        { actionRequired: '', responsiblePersonInstitution: '', deadline: '', status: 'Pending' },
      ],
    }));
  };

  const removeFollowUpAction = (idx) => {
    setFormData((prev) => ({
      ...prev,
      followUpActions: prev.followUpActions.filter((_, i) => i !== idx),
    }));
  };

  const updateFollowUpAction = (idx, field, val) => {
    setFormData((prev) => {
      const next = [...prev.followUpActions];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, followUpActions: next };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      ...formData,
      totalCost,
    };
    if (isEditing) {
      updateMutation.mutate(payload);
    } else {
      createMutation.mutate(payload);
    }
  };

  const tabs = [
    { id: 'overview', label: '1. Activity Overview' },
    { id: 'stakeholder', label: '2. Stakeholder Profile' },
    { id: 'policy', label: '3. Policy Issue & Position' },
    { id: 'agenda', label: '4. Agenda & Follow-Up' },
    { id: 'financials', label: '5. Budget & Assessment' },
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
                ? 'border-amber-500 text-amber-600 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-950/20'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Activity Overview */}
      {activeTab === 'overview' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            Advocacy & Lobbying Activity Particulars
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Activity Type *
              </label>
              <select
                value={formData.activityType}
                onChange={(e) => handleChange('activityType', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {ACTIVITY_TYPES.map((t) => (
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
                placeholder="e.g. SCCI-PA-2026-001"
                value={formData.recordingCode}
                readOnly
                title="Assigned automatically when saved"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Meeting / Dialogue Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. High-Level Bilateral on Industrial Park Infrastructure & Subsidized Power"
                value={formData.title}
                onChange={(e) => handleChange('title', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Date *</label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={(e) => handleChange('date', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Time</label>
              <input
                type="text"
                value={formData.time}
                onChange={(e) => handleChange('time', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Venue / Digital Platform *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Ministry of Industries Boardroom / Zoom"
                value={formData.venuePlatform}
                onChange={(e) => handleChange('venuePlatform', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Organised By
              </label>
              <input
                type="text"
                value={formData.organisedBy}
                onChange={(e) => handleChange('organisedBy', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Chamber Representatives Present
              </label>
              <input
                type="text"
                placeholder="e.g. Mr. K. Ratnayake (President), Ms. S. Perera (VP), Chamber Director"
                value={formData.chamberRepresentatives}
                onChange={(e) => handleChange('chamberRepresentatives', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </Card>
      )}

      {/* Tab 2: Stakeholder Profile */}
      {activeTab === 'stakeholder' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            External Stakeholder & Counterpart Profile
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Stakeholder Organisation Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Sri Lanka Export Development Board (EDB)"
                value={formData.stakeholderOrgName}
                onChange={(e) => handleChange('stakeholderOrgName', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Organisation Type
              </label>
              <select
                value={formData.stakeholderOrgType}
                onChange={(e) => handleChange('stakeholderOrgType', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {STAKEHOLDER_TYPES.map((st) => (
                  <option key={st.value} value={st.value}>{st.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Lead Counterpart / Representative Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Dr. Kingsley Bernard"
                value={formData.stakeholderRepName}
                onChange={(e) => handleChange('stakeholderRepName', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Designation / Office
              </label>
              <input
                type="text"
                placeholder="e.g. Chairman & Chief Executive"
                value={formData.stakeholderRepDesignation}
                onChange={(e) => handleChange('stakeholderRepDesignation', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Contact Telephone
              </label>
              <input
                type="text"
                placeholder="e.g. 011-2300700"
                value={formData.stakeholderContact}
                onChange={(e) => handleChange('stakeholderContact', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                placeholder="e.g. edb@edb.gov.lk"
                value={formData.stakeholderEmail}
                onChange={(e) => handleChange('stakeholderEmail', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Province / District Location
              </label>
              <input
                type="text"
                placeholder="e.g. Sabaragamuwa / Ratnapura / Colombo"
                value={formData.district}
                onChange={(e) => handleChange('district', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </Card>
      )}

      {/* Tab 3: Policy Issue & Position */}
      {activeTab === 'policy' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            Business Issue & Chamber Policy Stance
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Main Objective of Dialogue *
              </label>
              <textarea
                rows={2}
                required
                placeholder="e.g. Secure dedicated export facilitation desk for regional gem and spice exporters."
                value={formData.mainObjective}
                onChange={(e) => handleChange('mainObjective', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Underlying Business / Regulatory Issue
              </label>
              <textarea
                rows={3}
                placeholder="Specific obstacles, red tape, tariff anomalies, or infrastructure bottlenecks faced by members."
                value={formData.businessIssue}
                onChange={(e) => handleChange('businessIssue', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Policy Area / Domain
                </label>
                <input
                  type="text"
                  placeholder="e.g. Export Tariff, Trade Licensing, Land Allocation"
                  value={formData.policyArea}
                  onChange={(e) => handleChange('policyArea', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Chamber Position / Policy Proposal
                </label>
                <input
                  type="text"
                  placeholder="Clear recommended resolution proposed by SCCI"
                  value={formData.chamberPosition}
                  onChange={(e) => handleChange('chamberPosition', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Agreed Outcomes & Commitments
              </label>
              <textarea
                rows={3}
                placeholder="Tangible commitments, MoUs, circular amendments, or joint committees agreed during meeting."
                value={formData.outcomesAndCommitments}
                onChange={(e) => handleChange('outcomesAndCommitments', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </Card>
      )}

      {/* Tab 4: Agenda & Follow-Up */}
      {activeTab === 'agenda' && (
        <div className="space-y-6">
          <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Meeting Agenda & Stakeholder Discussion Points
              </h3>
              <Button type="button" variant="outline" size="sm" onClick={addAgendaItem}>
                <Plus className="w-3.5 h-3.5 mr-1" /> Add Agenda Item
              </Button>
            </div>

            <div className="space-y-3">
              {formData.agendaItems.map((item, idx) => (
                <div key={idx} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                  <div className="md:col-span-4">
                    <label className="text-[11px] font-medium text-slate-500">Agenda Item #{idx + 1}</label>
                    <input
                      type="text"
                      placeholder="e.g. Direct Air Cargo Access"
                      value={item.agendaItem}
                      onChange={(e) => updateAgendaItem(idx, 'agendaItem', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <label className="text-[11px] font-medium text-slate-500">Key Points Raised by Chamber</label>
                    <input
                      type="text"
                      placeholder="SCCI arguments"
                      value={item.keyDiscussionPoints}
                      onChange={(e) => updateAgendaItem(idx, 'keyDiscussionPoints', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="text-[11px] font-medium text-slate-500">Counterpart Response</label>
                    <input
                      type="text"
                      placeholder="Ministry response"
                      value={item.stakeholderResponse}
                      onChange={(e) => updateAgendaItem(idx, 'stakeholderResponse', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="md:col-span-1 pt-4 text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeAgendaItem(idx)}
                      disabled={formData.agendaItems.length === 1}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Action Items & Follow-up Matrix
              </h3>
              <Button type="button" variant="outline" size="sm" onClick={addFollowUpAction}>
                <Plus className="w-3.5 h-3.5 mr-1" /> Add Action Item
              </Button>
            </div>

            <div className="space-y-3">
              {formData.followUpActions.map((act, idx) => (
                <div key={idx} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                  <div className="md:col-span-4">
                    <label className="text-[11px] font-medium text-slate-500">Action Required</label>
                    <input
                      type="text"
                      placeholder="e.g. Submit Formal Cabinet Paper input"
                      value={act.actionRequired}
                      onChange={(e) => updateFollowUpAction(idx, 'actionRequired', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="text-[11px] font-medium text-slate-500">Responsible Person / Body</label>
                    <input
                      type="text"
                      placeholder="e.g. SCCI VP Trade & EDB Director"
                      value={act.responsiblePersonInstitution}
                      onChange={(e) => updateFollowUpAction(idx, 'responsiblePersonInstitution', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-[11px] font-medium text-slate-500">Deadline</label>
                    <input
                      type="date"
                      value={act.deadline}
                      onChange={(e) => updateFollowUpAction(idx, 'deadline', e.target.value)}
                      className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-[11px] font-medium text-slate-500">Status</label>
                    <select
                      value={act.status}
                      onChange={(e) => updateFollowUpAction(idx, 'status', e.target.value)}
                      className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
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
                      onClick={() => removeFollowUpAction(idx)}
                      disabled={formData.followUpActions.length === 1}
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

      {/* Tab 5: Budget & Assessment */}
      {activeTab === 'financials' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-4">
              Direct Advocacy & Meeting Expenditure (LKR)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Meeting / Hall Cost
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={formData.meetingCost}
                  onChange={(e) => handleChange('meetingCost', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Travel & Logistics
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={formData.travelCost}
                  onChange={(e) => handleChange('travelCost', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Hospitality & Refreshments
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={formData.hospitalityCost}
                  onChange={(e) => handleChange('hospitalityCost', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Other Direct Costs
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={formData.otherExpenses}
                  onChange={(e) => handleChange('otherExpenses', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="mt-4 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 flex justify-between items-center">
              <span className="text-xs font-semibold text-amber-900 dark:text-amber-200 uppercase tracking-wide">
                Total Direct Meeting Expenditure
              </span>
              <span className="text-base font-bold text-amber-700 dark:text-amber-300">
                Rs. {Number(totalCost).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-3">
              Strategic Networking Value Assessment
            </h3>
            <p className="text-xs text-slate-500 mb-3">
              Mark strategic indicators achieved during this bilateral engagement.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                { key: 'highLevelAccess', label: 'Direct Access to Highest Decision Maker / Minister' },
                { key: 'decisionMakerEngagement', label: 'Active Engagement & Counter-Offers Received' },
                { key: 'policyInfluencePotential', label: 'High Probability of Favorable Regulatory Change' },
                { key: 'followUpMechanism', label: 'Established Joint Working Group / Follow-Up Channel' },
                { key: 'partnershipPotential', label: 'Institutional Partnership / MoU Opportunity' },
                { key: 'mediaVisibility', label: 'Positive Media & Public Relations Visibility for Chamber' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center space-x-2.5 p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(formData.networkingValueAssessment?.[item.key])}
                    onChange={() => handleAssessmentToggle(item.key)}
                    className="rounded border-slate-300 text-amber-500 focus:ring-amber-500"
                  />
                  <span className="text-xs text-slate-700 dark:text-slate-300">{item.label}</span>
                </label>
              ))}
            </div>
          </div>
        </Card>
      )}

      {/* Tab 6: Sign-off & Checklist */}
      {activeTab === 'signoff' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-3">
              Strategic Evaluation & Follow-Up Recommendations
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Importance Level
                </label>
                <select
                  value={formData.importanceLevel}
                  onChange={(e) => handleChange('importanceLevel', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="Critical">Critical Priority</option>
                  <option value="High">High Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="Low">Informational / Routine</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Strategic Area Linked
                </label>
                <select
                  value={formData.strategicAreaLinked}
                  onChange={(e) => handleChange('strategicAreaLinked', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  {STRATEGIC_AREAS.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Executive Impact Assessment
                </label>
                <textarea
                  rows={2}
                  placeholder="Summary of business impact on chamber members in Sabaragamuwa province."
                  value={formData.impactAssessment}
                  onChange={(e) => handleChange('impactAssessment', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Lessons Learned & Strategic Recommendations
                </label>
                <textarea
                  rows={2}
                  placeholder="Actionable recommendations for subsequent policy lobbying delegations."
                  value={formData.recommendations}
                  onChange={(e) => handleChange('recommendations', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-3">
              Document Checklist & Archival Proofs
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {CHECKLIST_ITEMS.map((item) => (
                <label
                  key={item.key}
                  className="flex items-center space-x-2 p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer text-xs"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(formData.supportingDocuments?.[item.key])}
                    onChange={() => handleDocumentToggle(item.key)}
                    className="rounded border-slate-300 text-amber-500 focus:ring-amber-500"
                  />
                  <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-3">
              3-Tier Chamber Governance Sign-off
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">1. Prepared By</span>
                <input
                  type="text"
                  placeholder="Advocacy Officer"
                  value={formData.preparedByName}
                  onChange={(e) => handleChange('preparedByName', e.target.value)}
                  className="mt-2 w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="date"
                  value={formData.preparedByDate}
                  onChange={(e) => handleChange('preparedByDate', e.target.value)}
                  className="mt-1 w-full px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">2. Reviewed By</span>
                <input
                  type="text"
                  placeholder="Head of Research / VP"
                  value={formData.reviewedByName}
                  onChange={(e) => handleChange('reviewedByName', e.target.value)}
                  className="mt-2 w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="date"
                  value={formData.reviewedByDate}
                  onChange={(e) => handleChange('reviewedByDate', e.target.value)}
                  className="mt-1 w-full px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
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
                  className="mt-1 w-full px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Action Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="text-xs text-slate-500">
          * Required fields. All data persisted directly to SCCI PostgreSQL database.
        </div>
        <div className="flex space-x-3">
          <LoadingButton
            type="submit"
            isLoading={createMutation.isPending || updateMutation.isPending}
            className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-medium rounded-lg text-sm transition-all shadow-sm dark:shadow-[0_0_15px_rgba(245,158,11,0.25)]"
          >
            <CheckCircle2 className="w-4 h-4 mr-1.5" />
            {isEditing ? 'Update Lobbying Record' : 'Save Lobbying Activity'}
          </LoadingButton>
        </div>
      </div>
    </form>
  );
}

