import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FormDialog } from '@/components/common/FormDialog';
import { Chip } from '@/components/common/Chip';
import { Field, RowTools, inputClass } from '@/components/services/ServiceDialogs';
import { apiErrorMessage } from '@/api/client';
import { listPersonRoles, saveChamberRole } from '@/api/stage3.api';
import { BlacklistCheck } from '@/components/ratings/Blacklist';
import { isoToDisplay } from '@/lib/dates';
import { RoleFields, emptyRole, roleBody, roleFromRow } from './RoleParts';

export function roleDates(r) {
  if (!r.fromDate && !r.toDate) return 'Dates not recorded';
  const from = r.fromDate ? isoToDisplay(r.fromDate) : 'Date not recorded';
  return `${from} – ${r.toDate ? isoToDisplay(r.toDate) : 'Current'}`;
}

export function approvalText(r) {
  const by = r.approvedBy === 'Other' && r.approvedByOther ? `Other: ${r.approvedByOther}` : r.approvedBy;
  return [by, r.approverName, r.approverPosition, r.approvalDate ? isoToDisplay(r.approvalDate) : '', r.approvalRef].filter(Boolean).join(' · ');
}

function RoleForm({ participantId, role, close }) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState(role ? roleFromRow(role) : emptyRole);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await saveChamberRole(participantId, role?.id, { ...roleBody(value), reason: reason.trim() || null });
      toast.success(role ? 'Role updated.' : 'Role added.');
      await queryClient.invalidateQueries();
      close();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="space-y-3" noValidate data-testid="role-form">
      {!role && <BlacklistCheck participantId={participantId} onCancel={close} />}
      <RoleFields value={value} onChange={setValue} idPrefix="tab-role" />
      {role && (
        <Field label="Reason for the change (optional)">
          <input aria-label="Reason for the change" className={inputClass} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Kept in the history" />
        </Field>
      )}
      {error && <p role="alert" data-testid="role-form-error" className="text-xs font-semibold text-rose-600">{error}</p>}
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" size="sm" onClick={close}>Cancel</Button>
        <Button type="submit" size="sm" disabled={busy}>{busy ? 'Saving…' : role ? 'Save changes' : 'Add role'}</Button>
      </div>
    </form>
  );
}

export function RoleRow({ r, participantId, canManage, onEdit }) {
  return (
    <li data-testid="chamber-role-row" data-current={r.isCurrent ? 'yes' : 'no'} className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-[color:var(--glass-border)] p-3 text-xs">
      <div className="min-w-0 space-y-0.5">
        <p className="font-bold text-slate-900 dark:text-white">
          {[r.position, r.committee].filter(Boolean).join(' · ') || 'Role'}
          {r.incomplete && <span className="ml-2 align-middle"><Chip tone="grey">Incomplete</Chip></span>}
          {r.migrated && <span className="ml-2 align-middle"><Chip tone="blue">Migrated</Chip></span>}
        </p>
        <p className="text-slate-600 dark:text-slate-300">{roleDates(r)}</p>
        {approvalText(r) && <p className="break-words text-slate-500">Approval: {approvalText(r)}</p>}
        {r.note && <p className="break-words text-slate-500">{r.note}</p>}
      </div>
      <RowTools base={`/chamber-roles/${r.id}`} label={`${r.position || r.committee || 'role'}`} canManage={canManage} onEdit={() => onEdit(r)} />
    </li>
  );
}

/** "Chamber roles" tab of an account: current roles first, then a timeline of past ones. */
export default function ChamberRolesTab({ participant, canManage }) {
  const [dialog, setDialog] = useState(null);
  const { data, isError, error } = useQuery({ queryKey: ['chamber-roles', participant.id], queryFn: () => listPersonRoles(participant.id) });
  return (
    <Card data-testid="chamber-roles-tab">
      <CardContent className="space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Chamber roles</h3>
            <p className="text-[11px] text-slate-500">Positions held in the chamber and its committees. Recorded only: nothing here blocks anything.</p>
          </div>
          {canManage && (
            <Button type="button" size="sm" className="gap-1.5" onClick={() => setDialog({ role: null })} data-testid="role-add">
              <Plus className="h-3.5 w-3.5" /> Add role
            </Button>
          )}
        </div>
        {isError && <p role="alert" className="text-xs text-rose-600">{apiErrorMessage(error)}</p>}
        {data && !data.current.length && !data.past.length && <p className="py-4 text-center text-xs text-slate-500">No role recorded yet.</p>}
        {data?.current.length > 0 && (
          <section aria-label="Current roles" className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Current</h4>
            <ul className="space-y-2">{data.current.map((r) => <RoleRow key={r.id} r={r} participantId={participant.id} canManage={canManage} onEdit={(role) => setDialog({ role })} />)}</ul>
          </section>
        )}
        {data?.past.length > 0 && (
          <section aria-label="Past roles" className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Past roles</h4>
            <ul className="space-y-2 border-l-2 border-slate-200 pl-3 dark:border-slate-700">{data.past.map((r) => <RoleRow key={r.id} r={r} participantId={participant.id} canManage={canManage} onEdit={(role) => setDialog({ role })} />)}</ul>
          </section>
        )}
        {dialog && (
          <FormDialog open onOpenChange={() => setDialog(null)} title={dialog.role ? 'Edit role' : 'Add role'} description="A role can overlap with another one.">
            {(close) => <RoleForm participantId={participant.id} role={dialog.role} close={close} />}
          </FormDialog>
        )}
      </CardContent>
    </Card>
  );
}
