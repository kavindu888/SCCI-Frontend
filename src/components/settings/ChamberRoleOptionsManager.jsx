import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowDown, ArrowUp, Check, Eye, EyeOff, Pencil, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/common/Chip';
import { apiErrorMessage } from '@/api/client';
import { addRoleOption, updateRoleOption } from '@/api/stage3.api';
import { useRoleOptions } from '@/components/roles/RoleParts';

const inputClass = 'w-full rounded-lg border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white';
const iconButton = 'rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800';

function OptionList({ kind, title, items, run, busy }) {
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(null); // { id, name }
  return (
    <section className="space-y-3 rounded-2xl border border-[color:var(--glass-border)] p-4" data-testid={`role-options-${kind.toLowerCase()}`}>
      <h4 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h4>
      <ul className="space-y-1.5">
        {items.map((o, i) => (
          <li key={o.id} data-testid="role-option" className="flex flex-wrap items-center gap-2 text-xs">
            {editing?.id === o.id ? (
              <>
                <input aria-label={`New name for ${o.name}`} className={`${inputClass} max-w-xs`} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
                <button type="button" aria-label="Save name" className={iconButton} onClick={async () => { if (await run(() => updateRoleOption(o.id, { name: editing.name }), 'Renamed.')) setEditing(null); }}><Check className="h-3.5 w-3.5" /></button>
                <button type="button" aria-label="Cancel rename" className={iconButton} onClick={() => setEditing(null)}><X className="h-3.5 w-3.5" /></button>
              </>
            ) : (
              <>
                <span className={o.isActive ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-500 line-through'}>{o.name}</span>
                {!o.isActive && <Chip tone="grey">Inactive</Chip>}
                <span className="ml-auto inline-flex items-center gap-0.5">
                  <button type="button" disabled={busy || i === 0} aria-label={`Move ${o.name} up`} className={iconButton} onClick={() => run(() => updateRoleOption(o.id, { move: 'up' }), 'Moved.')}><ArrowUp className="h-3.5 w-3.5" /></button>
                  <button type="button" disabled={busy || i === items.length - 1} aria-label={`Move ${o.name} down`} className={iconButton} onClick={() => run(() => updateRoleOption(o.id, { move: 'down' }), 'Moved.')}><ArrowDown className="h-3.5 w-3.5" /></button>
                  <button type="button" aria-label={`Rename ${o.name}`} className={iconButton} onClick={() => setEditing({ id: o.id, name: o.name })}><Pencil className="h-3.5 w-3.5" /></button>
                  <button type="button" aria-label={`${o.isActive ? 'Deactivate' : 'Activate'} ${o.name}`} className={iconButton}
                    onClick={() => run(() => updateRoleOption(o.id, { isActive: !o.isActive }), o.isActive ? 'Deactivated.' : 'Activated.')}>
                    {o.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
      <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (text.trim() && await run(() => addRoleOption({ kind, name: text }), 'Added.')) setText(''); }}>
        <input aria-label={`New ${kind.toLowerCase()}`} className={inputClass} maxLength={150} placeholder={`New ${kind.toLowerCase()}`} value={text} onChange={(e) => setText(e.target.value)} />
        <Button type="submit" size="sm" className="gap-1.5" disabled={busy || !text.trim()}><Plus className="h-3.5 w-3.5" /> Add</Button>
      </form>
    </section>
  );
}

/** Admin Settings > Chamber roles: the Positions and Committees lists offered in the role form. Free text is still allowed there. */
export default function ChamberRoleOptionsManager() {
  const { data, isLoading, isError, error } = useRoleOptions();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const run = async (action, done) => {
    setBusy(true);
    setMessage('');
    try {
      await action();
      toast.success(done);
      await queryClient.invalidateQueries({ queryKey: ['chamber-role-options'] });
      return true;
    } catch (err) {
      setMessage(apiErrorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4" data-testid="chamber-role-options">
      <p className="text-xs text-slate-600 dark:text-slate-300">
        The lists offered when a Chamber role is entered. Deactivating or renaming an item never changes roles already saved. Free text is still allowed in the form.
      </p>
      {isLoading && <p className="text-xs text-slate-500">Loading…</p>}
      {isError && <p role="alert" className="text-xs text-rose-600">{apiErrorMessage(error)}</p>}
      {message && <p role="alert" data-testid="role-options-error" className="text-xs font-semibold text-rose-600">{message}</p>}
      {data && (
        <div className="grid gap-4 lg:grid-cols-2">
          <OptionList kind="Position" title="Positions" items={data.positions} run={run} busy={busy} />
          <OptionList kind="Committee" title="Committees / bodies" items={data.committees} run={run} busy={busy} />
        </div>
      )}
    </div>
  );
}
