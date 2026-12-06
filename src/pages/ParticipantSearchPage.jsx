import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/common/Common';
import { FormDialog } from '@/components/common/FormDialog';
import IndividualParticipantForm from '@/components/participants/IndividualParticipantForm';
import OrganisationParticipantForm from '@/components/participants/OrganisationParticipantForm';
import ParticipantSearchBar from '@/components/participants/ParticipantSearchBar';
import PendingDeactivationPanel from '@/components/members/PendingDeactivationPanel';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { PERMISSIONS } from '@/lib/permissions';

export default function ParticipantSearchPage() {
  const navigate = useNavigate();
  const { can } = useCurrentUser();
  const goToParticipant = (participant) => navigate(`/participants/${participant.id}`);
  const [searchParams] = useSearchParams();
  const deactivated = searchParams.get('status') === 'inactive';

  return (
    <div>
      <PageHeader
        title={deactivated ? 'Deactivated Accounts' : 'Active Accounts'}
        description={
          deactivated
            ? 'Accounts that have been deactivated. Open one to see its record, or activate it again.'
            : 'Find an existing participant by name, NIC, registration or member number, or register a new one.'
        }
        actions={
          can(PERMISSIONS.Participant.Register) && (
            <div className="flex flex-wrap items-center gap-2.5">
              <FormDialog
                title="Register General Member"
                wide
                trigger={
                  <Button className="font-semibold shadow-xs bg-blue-600 hover:bg-blue-700 text-white cursor-pointer transition-colors border border-transparent">
                    Register General Member
                  </Button>
                }
              >
                {(close) => (
                  <IndividualParticipantForm
                    onSuccess={(p) => {
                      close();
                      goToParticipant(p);
                    }}
                  />
                )}
              </FormDialog>
              <FormDialog
                title="Register Corporate / Corporation"
                wide
                trigger={
                  <Button className="font-semibold shadow-xs bg-blue-600 hover:bg-blue-700 text-white cursor-pointer transition-colors border border-transparent">
                    Register Corporate
                  </Button>
                }
              >
                {(close) => (
                  <OrganisationParticipantForm
                    onSuccess={(p) => {
                      close();
                      goToParticipant(p);
                    }}
                  />
                )}
              </FormDialog>
              <FormDialog
                title="Register Association / Organization"
                wide
                trigger={
                  <Button className="font-semibold shadow-xs bg-blue-600 hover:bg-blue-700 text-white cursor-pointer transition-colors border border-transparent">
                    Register Association
                  </Button>
                }
              >
                {(close) => (
                  <OrganisationParticipantForm
                    entityType="Association"
                    onSuccess={(p) => {
                      close();
                      goToParticipant(p);
                    }}
                  />
                )}
              </FormDialog>
            </div>
          )
        }
      />
      {/* P7a-2: Active / Deactivated are chosen from the sidebar sub-links (with counts); no pill tabs here. */}
      {!deactivated && <PendingDeactivationPanel />}
      <ParticipantSearchBar />
    </div>
  );
}
