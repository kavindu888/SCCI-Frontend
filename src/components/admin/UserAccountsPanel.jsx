import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { UserPlus, Users } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiErrorMessage } from '@/api/client';
import { changeUserRole, changeUserStatus, createUser, listUsers } from '@/api/adminUsers.api';
import { decodeUser } from '@/lib/auth';

const ROLE_LABELS = {
  Admin: 'Admin',
  MembershipOfficer: 'Membership Officer',
  CommitteeMember: 'Committee Member',
  BoardMember: 'Board Member',
  Viewer: 'Viewer',
};

const ROLE_HELP = {
  Admin: 'Everything, including Admin Settings and user accounts.',
  MembershipOfficer: 'New Intake and account actions (activate, deactivate, edit).',
  CommitteeMember: 'View only (committee approvals come later).',
  BoardMember: 'View only (board approvals come later).',
  Viewer: 'View only.',
};

const input =
  'w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none';

const EMPTY = { username: '', displayName: '', email: '', role: 'Viewer', temporaryPassword: '' };

/** Admin Settings → User Accounts: create accounts, assign roles, deactivate. */
export function UserAccountsPanel() {
  const queryClient = useQueryClient();
  const me = decodeUser();
  const [form, setForm] = useState(EMPTY);
  const { data, isLoading, isError, error } = useQuery({ queryKey: ['admin-users'], queryFn: listUsers });
  const roles = data?.roles ?? Object.keys(ROLE_LABELS);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin-users'] });
  const fail = (e) => toast.error(apiErrorMessage(e) || 'The change was not saved.');

  const create = useMutation({
    mutationFn: createUser,
    onSuccess: (u) => {
      toast.success(`Account '${u.username}' created. The user must change the password at first sign-in.`);
      setForm(EMPTY);
      refresh();
    },
    onError: fail,
  });
  const role = useMutation({
    mutationFn: ({ id, value }) => changeUserRole(id, value),
    onSuccess: (u) => { toast.success(`${u.username} is now ${ROLE_LABELS[u.role] ?? u.role}.`); refresh(); },
    onError: (e) => { fail(e); refresh(); },
  });
  const status = useMutation({
    mutationFn: ({ id, value }) => changeUserStatus(id, value),
    onSuccess: (u) => { toast.success(`${u.username} ${u.isActive ? 'activated' : 'deactivated'}.`); refresh(); },
    onError: fail,
  });

  const submit = (e) => {
    e.preventDefault();
    create.mutate({ ...form, email: form.email.trim() || null });
  };

  return (
    <Card className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
      <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
        <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
          <Users className="h-5 w-5 text-blue-600 dark:text-sky-400" />
          User Accounts & Roles
        </CardTitle>
        <CardDescription className="text-xs text-slate-500 dark:text-slate-400">
          Who can sign in and what each person may do. Changes apply at once, also to people already signed in.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6 space-y-6">
        {isLoading && <p className="text-xs text-slate-500">Loading accounts…</p>}
        {isError && <p className="text-xs text-rose-600">{apiErrorMessage(error) || 'Accounts could not be loaded.'}</p>}

        {data && (
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-xs" aria-label="User accounts">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-left text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2 font-semibold">Username</th>
                  <th className="px-3 py-2 font-semibold">Name</th>
                  <th className="px-3 py-2 font-semibold">Role</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2 font-semibold">Last sign-in</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {data.items.map((u) => {
                  const isMe = u.id === me?.id;
                  return (
                    <tr key={u.id} className="border-t border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-200">
                      <td className="px-3 py-2 font-mono">{u.username}{isMe && <span className="ml-1 text-slate-400">(you)</span>}</td>
                      <td className="px-3 py-2">{u.displayName}</td>
                      <td className="px-3 py-2">
                        <select
                          aria-label={`Role of ${u.username}`}
                          className={input + ' py-1.5 min-w-[170px]'}
                          value={u.role}
                          disabled={isMe || role.isPending}
                          onChange={(e) => role.mutate({ id: u.id, value: e.target.value })}
                        >
                          {!roles.includes(u.role) && <option value={u.role}>{u.role}</option>}
                          {roles.map((r) => <option key={r} value={r}>{ROLE_LABELS[r] ?? r}</option>)}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        {u.isActive ? 'Active' : 'Deactivated'}
                        {u.isActive && u.mustChangePassword && <span className="block text-[10px] text-amber-600">Must change password</span>}
                      </td>
                      <td className="px-3 py-2 text-slate-500">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}</td>
                      <td className="px-3 py-2 text-right">
                        {!isMe && (
                          <button
                            type="button"
                            disabled={status.isPending}
                            onClick={() => status.mutate({ id: u.id, value: !u.isActive })}
                            className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <form onSubmit={submit} className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <UserPlus className="h-4 w-4" /> New account
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Username *
              <input className={input + ' mt-1'} required value={form.username} autoComplete="off"
                onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="e.g. n.perera" />
            </label>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Full name *
              <input className={input + ' mt-1'} required value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Email
              <input className={input + ' mt-1'} type="email" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Role *
              <select className={input + ' mt-1'} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                {roles.map((r) => <option key={r} value={r}>{ROLE_LABELS[r] ?? r}</option>)}
              </select>
              <span className="block mt-1 font-normal text-[11px] text-slate-500">{ROLE_HELP[form.role]}</span>
            </label>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Temporary password *
              <input className={input + ' mt-1'} type="password" required minLength={8} autoComplete="new-password"
                value={form.temporaryPassword} onChange={(e) => setForm({ ...form, temporaryPassword: e.target.value })} />
              <span className="block mt-1 font-normal text-[11px] text-slate-500">At least 8 characters. Give it to the person privately; they must change it at first sign-in.</span>
            </label>
          </div>
          <button type="submit" disabled={create.isPending}
            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer">
            {create.isPending ? 'Creating…' : 'Create account'}
          </button>
        </form>
      </CardContent>
    </Card>
  );
}
