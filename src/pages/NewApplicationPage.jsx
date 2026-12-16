import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import CategorySpecificFormFields from '@/components/applications/CategorySpecificFormFields';
import { PageHeader } from '@/components/common/Common';
import { SelectField } from '@/components/common/FormFields';
import { LoadingButton } from '@/components/common/LoadingButton';
import ParticipantSearchBar from '@/components/participants/ParticipantSearchBar';
import { useDraftApplication } from '@/hooks/useMembershipApplications';
import { useParticipant } from '@/hooks/useParticipants';
import { useZodForm } from '@/hooks/useZodForm';
import { MEMBER_CATEGORIES, CATEGORY_LABELS, categoryOptionsFor } from '@/lib/enums';
import { rememberApplication } from '@/lib/recentApplications';
import { draftApplicationSchema } from '@/schemas/misc.schema';

function CategoryForm({ participantId }) {
  const navigate = useNavigate();
  const { data: participant } = useParticipant(participantId);
  const form = useZodForm(draftApplicationSchema, { categoryApplied: '' });
  const [categoryData, setCategoryData] = useState({});

  const categoryApplied = form.watch('categoryApplied');
  // The Release 1 categories of this participant's type (P4b-8), then the older special categories unchanged.
  const categoryOptions = [
    ...categoryOptionsFor(participant?.type),
    ...MEMBER_CATEGORIES.filter((c) => !CATEGORY_LABELS[c]),
  ];

  useEffect(() => {
    setCategoryData({});
  }, [categoryApplied]);

  const mutation = useDraftApplication({
    onSuccess: (app) => {
      rememberApplication({ id: app.id, participantId, participantName: participant?.displayName, category: app.categoryApplied });
      navigate(`/applications/${app.id}`);
    },
  });

  const handleSubmit = (v) => {
    mutation.mutate({
      participantId,
      categoryApplied: v.categoryApplied,
      categoryData,
    });
  };

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle className="text-lg">{participant ? participant.displayName : 'Loading participant...'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={form.handleSubmit(handleSubmit)}
          className="space-y-4"
          noValidate
        >
          <div className="max-w-md">
            <SelectField form={form} name="categoryApplied" label="Membership category" options={categoryOptions} required />
          </div>

          {categoryApplied && (
            <div className="animate-in fade-in duration-200">
              <CategorySpecificFormFields
                category={categoryApplied}
                values={categoryData}
                onChange={setCategoryData}
              />
            </div>
          )}

          <LoadingButton type="submit" loading={mutation.isPending}>
            Create draft application
          </LoadingButton>
        </form>
      </CardContent>
    </Card>
  );
}

export default function NewApplicationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [picked, setPicked] = useState(null);
  const participantId = searchParams.get('participantId') ?? picked?.id;

  return (
    <div>
      <PageHeader
        title="New application"
        description={participantId ? 'Choose the membership category to apply for and fill relevant criteria.' : 'Find the applicant first.'}
        actions={
          participantId ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setPicked(null);
                setSearchParams({});
              }}
            >
              Pick another participant
            </Button>
          ) : (
            <Button size="sm" asChild className="gap-1.5">
              <Link to="/intake/new">
                <UserPlus className="h-4 w-4" />
                Register New Intake / Participant
              </Link>
            </Button>
          )
        }
      />
      {participantId ? <CategoryForm participantId={participantId} /> : <ParticipantSearchBar onSelect={setPicked} />}
    </div>
  );
}
