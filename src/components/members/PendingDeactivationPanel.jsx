import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { confirmDeactivation, getPendingDeactivation } from '@/api/members.api';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useSettings } from '@/hooks/useSettings';
import { formatDate } from '@/lib/formatters';

// P5-3: members unpaid for deactivateAfterYearsUnpaid years wait here when deactivationMode = RequireAdminConfirmation.
// An admin confirms each one with one click (written to the status history).
export default function PendingDeactivationPanel() {
  const { isAdmin } = useCurrentUser();
  const { value: lifecycle } = useSettings('Lifecycle');
  const queryClient = useQueryClient();
  const enabled = lifecycle?.deactivationMode === 'RequireAdminConfirmation';
  const { data = [] } = useQuery({ queryKey: ['members', 'pending-deactivation'], queryFn: getPendingDeactivation, enabled });

  if (!enabled || data.length === 0) return null;

  const confirm = async (m) => {
    try {
      await confirmDeactivation(m.memberId);
      toast.success(`${m.displayName} (${m.membershipNo}) deactivated.`);
      ['members', 'participants', 'participant'].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Could not confirm the deactivation');
    }
  };

  return (
    <Card data-testid="pending-deactivation" className="mb-4 border border-amber-300 dark:border-amber-800">
      <CardContent className="pt-4 space-y-2">
        <h3 className="text-sm font-bold text-amber-900 dark:text-amber-200">Pending deactivation ({data.length})</h3>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Unpaid for {lifecycle.deactivateAfterYearsUnpaid} year(s) or more. They stay active until an admin confirms the deactivation.
        </p>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {data.map((m) => (
            <li key={m.memberId} className="flex items-center justify-between gap-3 py-2 text-xs">
              <span>
                <Link to={`/participants/${m.participantId}`} className="font-semibold text-blue-700 dark:text-sky-400 hover:underline">
                  {m.displayName}
                </Link>{' '}
                · {m.membershipNo} · expired {formatDate(m.validUntil)} · arrears LKR {Number(m.arrears ?? 0).toLocaleString('en-US')}
              </span>
              {isAdmin() && (
                <Button size="sm" variant="outline" className="h-7 text-xs text-rose-700" onClick={() => confirm(m)}>
                  Confirm deactivation
                </Button>
              )}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
