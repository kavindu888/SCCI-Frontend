import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useCreateForeignTour, useUpdateForeignTour } from '@/hooks/useForeignTours';
import { todayDateOnly } from '@/lib/formatters';
import { Plus, Trash2, CheckCircle2, Globe } from 'lucide-react';

const TOUR_TYPES = [
  { value: 'BusinessTradeDelegation', label: 'B2B Trade & Buyer-Seller Delegation' },
  { value: 'StudyTour', label: 'Technical Benchmark & Industrial Study Tour' },
  { value: 'InvestmentVisit', label: 'Foreign Investment & Joint Venture Mission' },
  { value: 'ExhibitionVisit', label: 'International Trade Fair & Expo Delegation' },
  { value: 'LeisureTour', label: 'Executive Chamber Leisure & Cultural Tour' },
  { value: 'Other', label: 'Other Foreign Mission' },
];

const CHECKLIST_ITEMS = [
  { key: 'cabinetMinistryApproval', label: '1. Line Ministry / Foreign Ministry Clearance' },
  { key: 'passportCopies', label: '2. Bio-Data Passport Copies of All Delegates' },
  { key: 'visaConfirmations', label: '3. Embassy Visa Approvals & Stamped Visas' },
  { key: 'travelInsurance', label: '4. Comprehensive International Travel Insurance' },
  { key: 'flightTickets', label: '5. Confirmed Return Flight E-Tickets' },
  { key: 'hotelVouchers', label: '6. Overseas Accommodation & Transfer Vouchers' },
  { key: 'officialItinerary', label: '7. Official Mission Program & Itinerary' },
  { key: 'b2bProfilesCatalogue', label: '8. SCCI Delegate Profiles / Product Catalogues' },
  { key: 'postTourEvaluation', label: '9. Delegate Post-Mission Feedback Forms' },
  { key: 'financialStatement', label: '10. Audited Tour Income & Expense Statement' },
  { key: 'photographsMedia', label: '11. High-Resolution Mission Photographs' },
  { key: 'mouCopies', label: '12. Signed Bilateral MoUs / Agreement Copies' },
];

export default function ForeignTourForm({ initialData = null, onSuccess }) {
  const isEditing = Boolean(initialData?.id);
  const createMutation = useCreateForeignTour({ onSuccess });
  const updateMutation = useUpdateForeignTour(initialData?.id, { onSuccess });

  const [activeTab, setActiveTab] = useState('overview');

  const [formData, setFormData] = useState({
    tourCode: initialData?.tourCode || '',
    tourType: initialData?.tourType || 'BusinessTradeDelegation',
    title: initialData?.title || '',
    countryVisited: initialData?.countryVisited || '',
    cityRegion: initialData?.cityRegion || '',
    objective: initialData?.objective || '',
    organisedBy: initialData?.organisedBy || 'SCCI International Trade & Foreign Affairs Committee',
    collaborationPartner: initialData?.collaborationPartner || '',
    departureDate: initialData?.departureDate || todayDateOnly(),
    returnDate: initialData?.returnDate || '',
    totalDurationDays: initialData?.totalDurationDays || 7,
    coordinatorName: initialData?.coordinatorName || 'Trade Director',
    coordinatorContact: initialData?.coordinatorContact || '',
    coordinatorEmail: initialData?.coordinatorEmail || '',
    hostOrganisation: initialData?.hostOrganisation || '',
    hostContactPerson: initialData?.hostContactPerson || '',
    hostEmailPhone: initialData?.hostEmailPhone || '',
    collaborationNature: initialData?.collaborationNature || '',
    tradeSector: initialData?.tradeSector || 'Gems, Lapidary & Fine Jewellery',
    targetMarket: initialData?.targetMarket || '',
    tradeObjectives: initialData?.tradeObjectives || '',
    productsPromoted: initialData?.productsPromoted || '',
    plannedB2BMeetings: initialData?.plannedB2BMeetings || 0,
    completedB2BMeetings: initialData?.completedB2BMeetings || 0,
    investmentOpportunities: initialData?.investmentOpportunities || '',
    mousSigned: initialData?.mousSigned || 0,
    businessOutcomes: initialData?.businessOutcomes || '',
    estimatedBusinessValue: initialData?.estimatedBusinessValue || 0,
    leisureHighlights: initialData?.leisureHighlights || '',
    overallExperienceRating: initialData?.overallExperienceRating || 5,
    logisticsSatisfaction: initialData?.logisticsSatisfaction || 5,
    guideQuality: initialData?.guideQuality || 5,
    totalParticipants: initialData?.totalParticipants || 0,
    maleParticipants: initialData?.maleParticipants || 0,
    femaleParticipants: initialData?.femaleParticipants || 0,
    youthParticipants: initialData?.youthParticipants || 0,
    pwdParticipants: initialData?.pwdParticipants || 0,
    msmeCount: initialData?.msmeCount || 0,
    chamberMemberCount: initialData?.chamberMemberCount || 0,
    nonMemberCount: initialData?.nonMemberCount || 0,
    travelAgentName: initialData?.travelAgentName || '',
    travelAgentContact: initialData?.travelAgentContact || '',
    packageCostPerPerson: initialData?.packageCostPerPerson || 0,
    incomeParticipantFees: initialData?.incomeParticipantFees || 0,
    incomeChamberSponsorship: initialData?.incomeChamberSponsorship || 0,
    incomeCorporateSponsorship: initialData?.incomeCorporateSponsorship || 0,
    incomeOther: initialData?.incomeOther || 0,
    expenseAirfare: initialData?.expenseAirfare || 0,
    expenseAccommodation: initialData?.expenseAccommodation || 0,
    expenseMeals: initialData?.expenseMeals || 0,
    expenseTransport: initialData?.expenseTransport || 0,
    expenseVisaInsurance: initialData?.expenseVisaInsurance || 0,
    expenseEventRegistration: initialData?.expenseEventRegistration || 0,
    expenseNetworkingMeeting: initialData?.expenseNetworkingMeeting || 0,
    expenseChamberAdmin: initialData?.expenseChamberAdmin || 0,
    expensePromotionalMaterials: initialData?.expensePromotionalMaterials || 0,
    expenseGiftsSouvenirs: initialData?.expenseGiftsSouvenirs || 0,
    expenseOther: initialData?.expenseOther || 0,
    documentChecklist: initialData?.documentChecklist || {},
    impactSummary: initialData?.impactSummary || '',
    lessonsLearned: initialData?.lessonsLearned || '',
    recommendations: initialData?.recommendations || '',
    preparedByName: initialData?.preparedByName || 'Trade Mission Officer',
    preparedByDate: initialData?.preparedByDate || todayDateOnly(),
    reviewedByName: initialData?.reviewedByName || '',
    reviewedByDate: initialData?.reviewedByDate || '',
    approvedByName: initialData?.approvedByName || '',
    approvedByDate: initialData?.approvedByDate || '',
    approvalStatus: initialData?.approvalStatus || 'Draft',
    participants: initialData?.participants || [
      {
        name: '',
        businessName: '',
        sector: '',
        designation: '',
        mobile: '',
        email: '',
        passportNo: '',
        country: 'Sri Lanka',
        paymentStatus: 'Paid',
        specialRequirements: '',
      },
    ],
    followUpActions: initialData?.followUpActions || [
      {
        actionItem: '',
        leadCompanyOrPerson: '',
        foreignCounterpart: '',
        targetDate: '',
        status: 'Pending',
        expectedOutcome: '',
      },
    ],
  });

  const totalIncome = useMemo(() => {
    return (
      Number(formData.incomeParticipantFees || 0) +
      Number(formData.incomeChamberSponsorship || 0) +
      Number(formData.incomeCorporateSponsorship || 0) +
      Number(formData.incomeOther || 0)
    );
  }, [formData.incomeParticipantFees, formData.incomeChamberSponsorship, formData.incomeCorporateSponsorship, formData.incomeOther]);

  const totalExpense = useMemo(() => {
    return (
      Number(formData.expenseAirfare || 0) +
      Number(formData.expenseAccommodation || 0) +
      Number(formData.expenseMeals || 0) +
      Number(formData.expenseTransport || 0) +
      Number(formData.expenseVisaInsurance || 0) +
      Number(formData.expenseEventRegistration || 0) +
      Number(formData.expenseNetworkingMeeting || 0) +
      Number(formData.expenseChamberAdmin || 0) +
      Number(formData.expensePromotionalMaterials || 0) +
      Number(formData.expenseGiftsSouvenirs || 0) +
      Number(formData.expenseOther || 0)
    );
  }, [
    formData.expenseAirfare,
    formData.expenseAccommodation,
    formData.expenseMeals,
    formData.expenseTransport,
    formData.expenseVisaInsurance,
    formData.expenseEventRegistration,
    formData.expenseNetworkingMeeting,
    formData.expenseChamberAdmin,
    formData.expensePromotionalMaterials,
    formData.expenseGiftsSouvenirs,
    formData.expenseOther,
  ]);

  const surplusDeficit = totalIncome - totalExpense;
  const count = Number(formData.totalParticipants || formData.participants.length || 1);
  const costPerParticipant = count > 0 ? totalExpense / count : 0;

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

  // Participant list helpers
  const addParticipant = () => {
    setFormData((prev) => ({
      ...prev,
      participants: [
        ...prev.participants,
        {
          name: '',
          businessName: '',
          sector: '',
          designation: '',
          mobile: '',
          email: '',
          passportNo: '',
          country: 'Sri Lanka',
          paymentStatus: 'Paid',
          specialRequirements: '',
        },
      ],
      totalParticipants: prev.participants.length + 1,
    }));
  };

  const removeParticipant = (idx) => {
    setFormData((prev) => ({
      ...prev,
      participants: prev.participants.filter((_, i) => i !== idx),
      totalParticipants: Math.max(0, prev.participants.length - 1),
    }));
  };

  const updateParticipant = (idx, field, val) => {
    setFormData((prev) => {
      const next = [...prev.participants];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, participants: next };
    });
  };

  // Follow-up actions helpers
  const addFollowUpAction = () => {
    setFormData((prev) => ({
      ...prev,
      followUpActions: [
        ...prev.followUpActions,
        {
          actionItem: '',
          leadCompanyOrPerson: '',
          foreignCounterpart: '',
          targetDate: '',
          status: 'Pending',
          expectedOutcome: '',
        },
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
      totalIncome,
      totalExpense,
      surplusDeficit,
      costPerParticipant,
    };
    if (isEditing) {
      updateMutation.mutate(payload);
    } else {
      createMutation.mutate(payload);
    }
  };

  const isLeisure = formData.tourType === 'LeisureTour';

  const tabs = [
    { id: 'overview', label: '1. Mission Overview' },
    { id: 'trade', label: isLeisure ? '2. Leisure Experience' : '2. Trade & B2B Outcomes' },
    { id: 'delegates', label: '3. Passport & Delegate Registry' },
    { id: 'budget', label: '4. Financials & Per-Capita' },
    { id: 'followup', label: '5. Follow-ups & Deals' },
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
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/20'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Mission Overview */}
      {activeTab === 'overview' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
            <Globe className="w-4 h-4" /> Foreign Tour & Delegation Credentials
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Mission Type *
              </label>
              <select
                value={formData.tourType}
                onChange={(e) => handleChange('tourType', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {TOUR_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Tour Code (Auto-generated if empty)
              </label>
              <input
                type="text"
                placeholder="e.g. SCCI-FT-2026-001"
                value={formData.tourCode}
                readOnly
                title="Assigned automatically when saved"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Country Visited *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. United Arab Emirates, Japan, Germany"
                value={formData.countryVisited}
                onChange={(e) => handleChange('countryVisited', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Mission Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Sabaragamuwa Gem & Jewellery Export Trade Delegation to Dubai & UAE"
                value={formData.title}
                onChange={(e) => handleChange('title', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                City / Region
              </label>
              <input
                type="text"
                placeholder="e.g. Dubai & Sharjah"
                value={formData.cityRegion}
                onChange={(e) => handleChange('cityRegion', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Departure Date *
              </label>
              <input
                type="date"
                required
                value={formData.departureDate}
                onChange={(e) => handleChange('departureDate', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Return Date *
              </label>
              <input
                type="date"
                required
                value={formData.returnDate}
                onChange={(e) => handleChange('returnDate', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Total Duration (Days)
              </label>
              <input
                type="number"
                min="1"
                value={formData.totalDurationDays}
                onChange={(e) => handleChange('totalDurationDays', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Host Overseas Organisation
              </label>
              <input
                type="text"
                placeholder="e.g. Dubai Multi Commodities Centre (DMCC) & Dubai Chambers"
                value={formData.hostOrganisation}
                onChange={(e) => handleChange('hostOrganisation', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Lead Chamber Mission Coordinator
              </label>
              <input
                type="text"
                placeholder="e.g. Mr. Asela Weerasinghe (VP Foreign Affairs)"
                value={formData.coordinatorName}
                onChange={(e) => handleChange('coordinatorName', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Primary Mission Objective *
              </label>
              <textarea
                rows={2}
                required
                placeholder="Core strategic rationale, commercial targets, or capacity building goals of the tour."
                value={formData.objective}
                onChange={(e) => handleChange('objective', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </Card>
      )}

      {/* Tab 2: Trade Delegation vs Leisure Specifics */}
      {activeTab === 'trade' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {isLeisure ? 'Executive Leisure & Hospitality Rating' : 'B2B Trade Delegation & Deal Pipeline'}
          </h3>

          {!isLeisure ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Industry Sector Promoted
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Lapidary, Spices, Apparel, Eco-Tourism"
                    value={formData.tradeSector}
                    onChange={(e) => handleChange('tradeSector', e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Target Foreign Buyer Segment
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. GCC Fine Gem Wholesalers & Departmental Chains"
                    value={formData.targetMarket}
                    onChange={(e) => handleChange('targetMarket', e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Planned B2B Meets
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.plannedB2BMeetings}
                    onChange={(e) => handleChange('plannedB2BMeetings', e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Completed B2B Meets
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.completedB2BMeetings}
                    onChange={(e) => handleChange('completedB2BMeetings', e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    MoUs Signed
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.mousSigned}
                    onChange={(e) => handleChange('mousSigned', e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Estimated Deal Value (LKR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="10000"
                    value={formData.estimatedBusinessValue}
                    onChange={(e) => handleChange('estimatedBusinessValue', e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Concrete Business Outcomes & Supply Contracts
                </label>
                <textarea
                  rows={3}
                  placeholder="Summarize signed commercial supply contracts, distributor appointments, or test shipment agreements."
                  value={formData.businessOutcomes}
                  onChange={(e) => handleChange('businessOutcomes', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Cultural & Leisure Excursion Highlights
                </label>
                <textarea
                  rows={3}
                  placeholder="Sightseeing, cultural dinners, factory visits, or executive retreat excursions."
                  value={formData.leisureHighlights}
                  onChange={(e) => handleChange('leisureHighlights', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Overall Experience Rating (1-5)
                  </label>
                  <select
                    value={formData.overallExperienceRating}
                    onChange={(e) => handleChange('overallExperienceRating', Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>{r} Stars</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Logistics & Travel Satisfaction (1-5)
                  </label>
                  <select
                    value={formData.logisticsSatisfaction}
                    onChange={(e) => handleChange('logisticsSatisfaction', Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>{r} Stars</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Guide & Tour Management Quality (1-5)
                  </label>
                  <select
                    value={formData.guideQuality}
                    onChange={(e) => handleChange('guideQuality', Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>{r} Stars</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Tab 3: Passport & Delegate Registry */}
      {activeTab === 'delegates' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Official Delegate Manifest & Passport Register ({formData.participants.length})
              </h3>
              <p className="text-xs text-slate-500">
                Maintains visa and passport tracking for all traveling chamber business delegates.
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={addParticipant}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Delegate
            </Button>
          </div>

          <div className="space-y-3">
            {formData.participants.map((p, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
              >
                <div className="md:col-span-3">
                  <label className="text-[11px] font-medium text-slate-500">Delegate Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Full Passport Name"
                    value={p.name}
                    onChange={(e) => updateParticipant(idx, 'name', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="text-[11px] font-medium text-slate-500">Business / Enterprise Name</label>
                  <input
                    type="text"
                    placeholder="Member Company"
                    value={p.businessName}
                    onChange={(e) => updateParticipant(idx, 'businessName', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="text-[11px] font-medium text-slate-500">Passport Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. N1234567"
                    value={p.passportNo}
                    onChange={(e) => updateParticipant(idx, 'passportNo', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="text-[11px] font-medium text-slate-500">Mobile Phone</label>
                  <input
                    type="text"
                    placeholder="077-xxxxxxx"
                    value={p.mobile}
                    onChange={(e) => updateParticipant(idx, 'mobile', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="md:col-span-1">
                  <label className="text-[11px] font-medium text-slate-500">Fee Status</label>
                  <select
                    value={p.paymentStatus}
                    onChange={(e) => updateParticipant(idx, 'paymentStatus', e.target.value)}
                    className="w-full px-1.5 py-1.5 text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Paid">Paid</option>
                    <option value="PartiallyPaid">Partial</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>

                <div className="md:col-span-1 pt-4 text-right">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeParticipant(idx)}
                    disabled={formData.participants.length === 1}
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

      {/* Tab 4: Financials & Per-Capita */}
      {activeTab === 'budget' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-4">
              Tour Income Statement (LKR)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Participant Delegate Fees
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={formData.incomeParticipantFees}
                  onChange={(e) => handleChange('incomeParticipantFees', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Chamber Subsidy / Allocation
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={formData.incomeChamberSponsorship}
                  onChange={(e) => handleChange('incomeChamberSponsorship', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Corporate / Partner Sponsorship
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={formData.incomeCorporateSponsorship}
                  onChange={(e) => handleChange('incomeCorporateSponsorship', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Other Receipts
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={formData.incomeOther}
                  onChange={(e) => handleChange('incomeOther', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-4">
              Itemized Mission Expenditure (11 Expense Categories in LKR)
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { k: 'expenseAirfare', label: '1. International Airfare' },
                { k: 'expenseAccommodation', label: '2. Overseas Hotel Lodging' },
                { k: 'expenseMeals', label: '3. Group Meals & Dinners' },
                { k: 'expenseTransport', label: '4. Local Ground Coaches' },
                { k: 'expenseVisaInsurance', label: '5. Visas & Insurance' },
                { k: 'expenseEventRegistration', label: '6. Fair / Expo Badges' },
                { k: 'expenseNetworkingMeeting', label: '7. B2B Hall & Catering' },
                { k: 'expenseChamberAdmin', label: '8. SCCI Admin & Coord' },
                { k: 'expensePromotionalMaterials', label: '9. Brochures & Catalogues' },
                { k: 'expenseGiftsSouvenirs', label: '10. Mementoes & Souvenirs' },
                { k: 'expenseOther', label: '11. Contingencies / Other' },
              ].map(({ k, label }) => (
                <div key={k}>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">{label}</label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={formData[k]}
                    onChange={(e) => handleChange(k, e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
              <span className="text-xs text-slate-500 uppercase font-medium">Total Mission Income</span>
              <div className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                Rs. {Number(totalIncome).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-800/40 bg-indigo-50 dark:bg-indigo-950/20">
              <span className="text-xs text-indigo-800 dark:text-indigo-300 uppercase font-medium">Net Chamber Surplus</span>
              <div className="text-lg font-bold text-indigo-700 dark:text-indigo-400 mt-1">
                Rs. {Number(surplusDeficit).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-cyan-200 dark:border-cyan-800/40 bg-cyan-50 dark:bg-cyan-950/20">
              <span className="text-xs text-cyan-800 dark:text-cyan-300 uppercase font-medium">Cost Per Participant</span>
              <div className="text-lg font-bold text-cyan-700 dark:text-cyan-400 mt-1">
                Rs. {Number(costPerParticipant).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Tab 5: Follow-ups & Deals */}
      {activeTab === 'followup' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Post-Mission Bilateral Follow-Ups & Deal Tracker
            </h3>
            <Button type="button" variant="outline" size="sm" onClick={addFollowUpAction}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Action Item
            </Button>
          </div>

          <div className="space-y-3">
            {formData.followUpActions.map((f, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
              >
                <div className="md:col-span-4">
                  <label className="text-[11px] font-medium text-slate-500">Action Item / Supply Contract</label>
                  <input
                    type="text"
                    placeholder="e.g. Finalize consignment sales terms"
                    value={f.actionItem}
                    onChange={(e) => updateFollowUpAction(idx, 'actionItem', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="text-[11px] font-medium text-slate-500">SCCI Lead Member</label>
                  <input
                    type="text"
                    placeholder="Responsible Delegate"
                    value={f.leadCompanyOrPerson}
                    onChange={(e) => updateFollowUpAction(idx, 'leadCompanyOrPerson', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="text-[11px] font-medium text-slate-500">Foreign Counterpart</label>
                  <input
                    type="text"
                    placeholder="Overseas Buyer"
                    value={f.foreignCounterpart}
                    onChange={(e) => updateFollowUpAction(idx, 'foreignCounterpart', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="text-[11px] font-medium text-slate-500">Status</label>
                  <select
                    value={f.status}
                    onChange={(e) => updateFollowUpAction(idx, 'status', e.target.value)}
                    className="w-full px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Pending">Pending</option>
                    <option value="InProgress">In Progress</option>
                    <option value="Completed">Completed / Signed</option>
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
      )}

      {/* Tab 6: Sign-off & Checklist */}
      {activeTab === 'signoff' && (
        <Card className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-3">
              Document Checklist & Archival Proofs (12 Mandatory Items)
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
                    className="rounded border-slate-300 text-indigo-500 focus:ring-indigo-500"
                  />
                  <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-3">
              3-Tier Chamber Governance Sign-Off
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">1. Prepared By</span>
                <input
                  type="text"
                  placeholder="Trade Mission Officer"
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
                  placeholder="VP International Affairs"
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
            className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-medium rounded-lg text-sm transition-all shadow-sm dark:shadow-[0_0_15px_rgba(99,102,241,0.25)]"
          >
            <CheckCircle2 className="w-4 h-4 mr-1.5" />
            {isEditing ? 'Update Foreign Tour' : 'Save Foreign Tour Record'}
          </LoadingButton>
        </div>
      </div>
    </form>
  );
}

