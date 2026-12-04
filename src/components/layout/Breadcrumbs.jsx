import { Fragment } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { useApplication } from '@/hooks/useMembershipApplications';
import { useMember } from '@/hooks/useMembers';
import { useParticipant } from '@/hooks/useParticipants';
import { humanize } from '@/lib/formatters';
import { useTrail } from './BreadcrumbTrail';

// Live labels come from the same queries the pages use (already cached), falling back to a generic word while
// loading or if the user lacks permission to read the entity.
function ParticipantLabel({ id }) {
  const { data } = useParticipant(id);
  return data?.displayName ?? 'Participant';
}
function ApplicationLabel({ id }) {
  const { data } = useApplication(id);
  return data ? `${humanize(data.categoryApplied)} application` : 'Application';
}
function MemberLabel({ id }) {
  const { data } = useMember(id);
  return data?.membershipNo ?? 'Member';
}

export function CrumbLabel({ crumb }) {
  if (crumb.kind === 'participant') return <ParticipantLabel id={crumb.id} />;
  if (crumb.kind === 'application') return <ApplicationLabel id={crumb.id} />;
  if (crumb.kind === 'member') return <MemberLabel id={crumb.id} />;
  return crumb.label;
}

// Sits under the header on every page except the dashboard. The first crumb is always the Dashboard; the rest is the
// trail of the path the user really took. The "Back to" link goes to the PREVIOUS crumb: the specific entity just
// visited, not browser-back and not a generic list.
export default function Breadcrumbs() {
  const { pathname } = useLocation();
  const { trail } = useTrail();
  if (pathname === '/') return null;

  const previous = trail.length >= 2 ? trail[trail.length - 2] : null;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-slate-200/80 dark:border-white/05 bg-white/70 dark:bg-white/[0.02] backdrop-blur-md px-6 py-2 text-sm text-slate-600 dark:text-slate-400" data-testid="breadcrumbs">
      <Link
        to={previous?.path ?? '/'}
        className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors font-medium"
        data-testid="breadcrumb-back"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to {previous ? <CrumbLabel crumb={previous} /> : 'Dashboard'}
      </Link>
      <div className="h-4 w-px bg-slate-300 dark:bg-white/10" aria-hidden="true" />
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5">
        {trail.map((crumb, idx) => {
          const isLast = idx === trail.length - 1;
          return (
            <Fragment key={crumb.path || idx}>
              {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400 dark:text-slate-600" aria-hidden="true" />}
              {isLast ? (
                <span className="font-semibold text-slate-900 dark:text-white" aria-current="page">
                  <CrumbLabel crumb={crumb} />
                </span>
              ) : (
                <Link
                  to={crumb.path}
                  className="hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  <CrumbLabel crumb={crumb} />
                </Link>
              )}
            </Fragment>
          );
        })}
      </nav>
    </div>
  );
}
