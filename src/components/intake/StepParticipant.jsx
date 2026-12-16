import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Section } from '@/components/applications/DecisionSections';
import IndividualParticipantForm from '@/components/participants/IndividualParticipantForm';
import OrganisationParticipantForm from '@/components/participants/OrganisationParticipantForm';

// Step 1: strictly separated 3 main entity types (Individual, Corporate Organisation, Association)
export default function StepParticipant({ onDone, existingMember = false }) {
  return (
    <Section
      title="Step 1: Participant & Entity Registration"
      description={existingMember
        ? 'Existing member from a paper file: enter the details as recorded. Documents are optional.'
        : 'Register an Individual entrepreneur, Corporate Organisation, or Trade Association.'}
    >
      <Tabs defaultValue="individual" className="w-full">
        <TabsList className="mb-4 flex flex-wrap gap-1">
          <TabsTrigger value="individual">Register General Member</TabsTrigger>
          <TabsTrigger value="organisation">Register Corporate / Corporation</TabsTrigger>
          <TabsTrigger value="association">Register Association</TabsTrigger>
        </TabsList>
        <TabsContent value="individual">
          <IndividualParticipantForm onSuccess={onDone} existingMember={existingMember} hideRoles={!existingMember} />
        </TabsContent>
        <TabsContent value="organisation">
          <OrganisationParticipantForm entityType="Organisation" onSuccess={onDone} existingMember={existingMember} />
        </TabsContent>
        <TabsContent value="association">
          <OrganisationParticipantForm entityType="Association" onSuccess={onDone} existingMember={existingMember} />
        </TabsContent>
      </Tabs>
    </Section>
  );
}
