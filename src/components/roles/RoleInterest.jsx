// Roles a person would like to hold later: ticked on the person's forms (profileDetails.interestedRoles) and listed on
// the Chamber Roles page, so the administrator can look there first when giving a role.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/common/Chip';
import { cn } from '@/lib/utils';
import { CheckboxGroup } from '@/components/common/ClientFormControls';
import { linkClass, tdClass, thClass } from '@/components/common/FilterBits';
import { inputClass } from '@/components/services/ServiceDialogs';
import { listInterestedInRoles } from '@/api/stage3.api';
import { useRoleOptions } from './RoleParts';

const positionsOf = (data) => (data?.positions ?? []).filter((o) => o.isActive).map((o) => o.name);

export function RoleInterestField({ value, onChange }) {
  const { data } = useRoleOptions();
  // A ticked role that was later removed from the list stays visible, so it can be unticked.
  const names = [...new Set([...positionsOf(data), ...(value ?? [])])];
  if (!names.length) return null;
  return (
    <CheckboxGroup
      label="Would like to hold these Chamber roles in the future (optional)"
      testId="role-interest"
      options={names.map((n) => ({ value: n, label: n }))}
      value={value}
      onChange={onChange}
    />
  );
}

export const useInterested = (position) =>
  useQuery({
    queryKey: ['chamber-roles', 'interested', position],
    queryFn: () => listInterestedInRoles({ position }),
    staleTime: 0,
  });

export function InterestedInRoles() {
  const { data: options } = useRoleOptions();
  const [position, setPosition] = useState('');
  const { data } = useInterested(position);
  const items = data?.items ?? [];
  return (
    <Card>
      <CardContent className="space-y-3 p-4" data-testid="roles-interested">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Interested in future roles ({data?.total ?? 0})</h3>
            <p className="text-[11px] text-slate-500">Open a person to check the record and give the role.</p>
          </div>
          <select aria-label="Interested role" className={cn(inputClass, 'w-full sm:w-64')} value={position} onChange={(e) => setPosition(e.target.value)}>
            <option value="">All roles</option>
            {positionsOf(options).map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        {data && !items.length && <p className="py-3 text-center text-xs text-slate-500">Nobody has ticked {position || 'a role'} yet.</p>}
        {items.length > 0 && (
          <div className="max-h-96 overflow-auto">
            <table className="w-full">
              <thead className="border-b border-slate-200 dark:border-slate-800">
                <tr>{['Person', 'Type', 'Interested in', ''].map((h) => <th key={h} className={thClass}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.participantId} data-testid="interested-row" className="border-b border-slate-100 dark:border-slate-800/70">
                    <td className={tdClass}>
                      <Link className={linkClass} to={`/participants/${p.participantId}?tab=chamber-roles`}>{p.person}</Link>
                      {p.number && <span className="block text-[11px] text-slate-500">{p.number}</span>}
                    </td>
                    <td className={tdClass}><Chip tone={p.isMember ? 'green' : 'grey'}>{p.isMember ? 'Member' : 'Not a member yet'}</Chip></td>
                    <td className={tdClass}>
                      <div className="flex flex-wrap gap-1">{p.roles.map((r) => <Chip key={r} tone="blue">{r}</Chip>)}</div>
                    </td>
                    <td className={`${tdClass} text-right`}>
                      <Button asChild size="sm" variant="outline" className="h-7 text-xs">
                        <Link to={`/participants/${p.participantId}?tab=chamber-roles`}>Give role</Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
