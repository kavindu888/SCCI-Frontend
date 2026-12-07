import { useState } from 'react';
import { 
  ArrowLeft, 
  ArrowRight, 
  Building2, 
  CheckCircle2, 
  Plus, 
  RotateCcw, 
  Sparkles 
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { EmptyState } from '@/components/common/Common';
import { Section } from '@/components/applications/DecisionSections';
import BusinessProfileForm from '@/components/participants/BusinessProfileForm';
import BusinessProfileList from '@/components/participants/BusinessProfileList';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useRegisterBusinessProfile } from '@/hooks/useParticipants';
import { PERMISSIONS } from '@/lib/permissions';
import { Chip } from '@/components/common/Chip';

export default function StepBusiness({ participantId, participant, onNext, onBack }) {
  const { can } = useCurrentUser();
  const [formKey, setFormKey] = useState(0);
  const profiles = participant?.businessProfiles ?? [];

  const parent = participant?.parentParticipant;
  const parentBusiness = parent?.primaryBusiness || parent?.businessProfiles?.[0] || (parent?.businessName ? { businessName: parent.businessName } : null);
  const parentRole = parent?.parentRole || 'Father';
  const is2ndGen = Boolean(participant?.parentParticipantId && parentBusiness);

  // 'choose' = showing the 2nd Gen choice between father's business vs new business
  // 'new' = showing the standard business profile form
  const [mode, setMode] = useState(is2ndGen && profiles.length === 0 ? 'choose' : 'new');
  const [prefilledData, setPrefilledData] = useState(null);

  const adoptMutation = useRegisterBusinessProfile(participantId, {
    onSuccess: () => {
      toast.success(`${parentRole}'s family business adopted successfully!`);
      setFormKey((k) => k + 1);
      setMode('new');
    },
  });

  const handle1ClickAdopt = () => {
    if (!parentBusiness) return;
    // The copy needs the BR certificate too (P4c-1). Without one on file, the form opens to attach it.
    if (!parentBusiness.brDocumentUrl) {
      toast.error(`${parentRole}'s business has no BR certificate on file. Attach it in the form below.`);
      handleCustomizeAdopt();
      return;
    }
    const payload = {
      brDocumentUrl: parentBusiness.brDocumentUrl,
      brDocumentName: parentBusiness.brDocumentName || 'BR certificate',
      businessName: parentBusiness.businessName || `${parent?.displayName}'s Enterprise`,
      tradingName: parentBusiness.tradingName || parentBusiness.businessName || '',
      businessRegistrationNo: parentBusiness.businessRegistrationNo || parentBusiness.registrationNo || '',
      sector: parentBusiness.sector || 'Family Enterprise / Trade',
      sectorGroup: parentBusiness.sectorGroup || undefined,
      registeredAddress: parentBusiness.registeredAddress || participant?.address || '',
      dsDivision: parentBusiness.dsDivision || participant?.district || 'Ratnapura',
      gnDivision: parentBusiness.gnDivision || '',
      // P9a: no invented numbers; missing data stays missing and the size shows "Not enough data".
      annualTurnoverMillions: parentBusiness.annualTurnoverMillions ?? undefined,
      employeeCount: parentBusiness.employeeCount ?? undefined,
      isPrimary: true,
      isFamilyBusiness: true,
    };
    adoptMutation.mutate(payload);
  };

  const handleCustomizeAdopt = () => {
    if (!parentBusiness) return;
    setPrefilledData({
      businessName: parentBusiness.businessName || '',
      tradingName: parentBusiness.tradingName || parentBusiness.businessName || '',
      businessRegistrationNo: parentBusiness.businessRegistrationNo || parentBusiness.registrationNo || '',
      sector: parentBusiness.sector || 'Family Enterprise / Trade',
      sectorGroup: parentBusiness.sectorGroup || '',
      registeredAddress: parentBusiness.registeredAddress || participant?.address || '',
      dsDivision: parentBusiness.dsDivision || participant?.district || 'Ratnapura',
      gnDivision: parentBusiness.gnDivision || '',
      annualTurnoverMillions: parentBusiness.annualTurnoverMillions ?? '',
      employeeCount: parentBusiness.employeeCount || '',
      isPrimary: true,
      isFamilyBusiness: true,
    });
    setMode('new');
  };

  return (
    <Section
      title="Step 2: Business"
      description="Record or inherit business enterprises associated with this applicant."
    >
      <div className="space-y-6">
        {/* If 2nd Gen and no profiles recorded yet, and in 'choose' mode: Show Options */}
        {is2ndGen && profiles.length === 0 && mode === 'choose' && (
          <div className="rounded-2xl border-2 border-dashed border-cyan-500/40 bg-gradient-to-br from-cyan-50/50 via-blue-50/30 to-transparent dark:from-cyan-950/20 dark:via-blue-950/10 p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-cyan-600 text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
                1st Gen
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Family Enterprise Linkage Detected: {parent?.displayName} ({parentRole})
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Is this 2nd-generation applicant continuing {parentRole}'s business, or registering an independent new enterprise?
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {/* Option 1: Continue Father's / Mother's Business */}
              <div className="rounded-xl border-2 border-cyan-500/60 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xs relative flex flex-col justify-between">
                <span className="absolute -top-3 right-4 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-600 text-white shadow-xs">
                  Recommended for 2nd Gen
                </span>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                      Continue {parentRole}'s Business Enterprise
                    </h4>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Automatically copy and adopt {parentRole}'s registered chamber business without re-entering details.
                  </p>

                  {/* Father's Enterprise Preview */}
                  <div className="rounded-lg bg-cyan-50/50 dark:bg-cyan-950/20 p-3 text-xs space-y-1.5 border border-cyan-500/20">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {parentBusiness.businessName || parent?.businessName}
                    </div>
                    {parentBusiness.tradingName && (
                      <div className="text-[11px] text-slate-500">Trading Name: {parentBusiness.tradingName}</div>
                    )}
                    {parentBusiness.businessRegistrationNo && (
                      <div className="text-[11px] font-mono text-cyan-700 dark:text-cyan-400">
                        BR No: {parentBusiness.businessRegistrationNo}
                        {parentBusiness.scciCode ? ` · ${parentBusiness.scciCode}` : ''}
                      </div>
                    )}
                    {parentBusiness.sector && (
                      <div className="text-[11px] text-slate-600 dark:text-slate-300">
                        Sector: {parentBusiness.sector}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <LoadingButton
                    type="button"
                    loading={adoptMutation.isPending}
                    onClick={handle1ClickAdopt}
                    className="w-full gap-2 text-xs bg-cyan-600 hover:bg-cyan-700 text-white font-semibold h-9 shadow-xs"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Adopt &amp; Save {parentRole}'s Business (1-Click Auto Save)
                  </LoadingButton>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCustomizeAdopt}
                    className="w-full text-xs h-8 border-slate-300 dark:border-slate-700 hover:border-cyan-500"
                  >
                    Pre-fill Form to Customize Details
                  </Button>
                </div>
              </div>

              {/* Option 2: Register Brand New Business */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xs flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-blue-600 dark:text-sky-400" />
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                      Register Brand New Enterprise / Startup
                    </h4>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Record a newly incorporated company, independent partnership, or startup with fresh business registration details.
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setPrefilledData(null);
                    setMode('new');
                  }}
                  className="w-full gap-2 text-xs h-9 border-blue-300 dark:border-blue-800 text-blue-700 dark:text-sky-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 font-semibold"
                >
                  <Plus className="h-4 w-4" />
                  Fill Out New Business Form
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Empty State or Active Profiles List */}
        {profiles.length > 0 ? (
          <BusinessProfileList participantId={participantId} profiles={profiles} />
        ) : (
          mode !== 'choose' && (
            <EmptyState
              icon={Building2}
              title="No Business Profiles Recorded"
              description={participant?.type === 'Individual'
                ? 'An individual without a business needs only the NIC or passport copy. If the applicant runs a business, add it with its BR number and BR certificate.'
                : 'A corporate or association applicant needs at least one business with its BR number and BR certificate.'}
            />
          )
        )}

        {/* Business Profile Registration Card (Shown when in 'new' mode or when adding additional profiles) */}
        {(mode === 'new' || profiles.length > 0) && can(PERMISSIONS.BusinessProfile.Register) && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                <h3 className="font-semibold text-slate-900 dark:text-white text-sm">
                  {profiles.length > 0 ? 'Add another business profile' : 'Add a business profile'}
                </h3>
                {prefilledData && (
                  <Chip tone="cyan">
                    Pre-filled from {parentRole}'s Business
                  </Chip>
                )}
              </div>
              {is2ndGen && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setPrefilledData(null);
                    setMode('choose');
                  }}
                  className="text-xs text-cyan-600 dark:text-cyan-400 gap-1 h-7"
                >
                  <RotateCcw className="h-3 w-3" />
                  View {parentRole}'s Enterprise Options
                </Button>
              )}
            </div>
            <BusinessProfileForm
              key={`${formKey}-${Boolean(prefilledData)}`}
              participantId={participantId}
              initialValues={prefilledData}
              brOptional={participant?.entryMode === 'Historical'}
              onSuccess={() => {
                setPrefilledData(null);
                setFormKey((k) => k + 1);
              }}
            />
          </div>
        )}

        {/* Wizard Step Progression Navigation */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/60">
          {onBack ? (
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              className="gap-2 text-slate-700 dark:text-slate-300"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Participant
            </Button>
          ) : <div />}
          <Button
            variant={profiles.length > 0 ? 'default' : 'outline'}
            onClick={onNext}
            className="gap-2 font-semibold"
          >
            {profiles.length > 0 ? 'Continue to Representatives & Wings' : 'Skip this step'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Section>
  );
}
