import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Check, Eye, EyeOff, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/common/Chip';
import { apiErrorMessage } from '@/api/client';
import { addSector, deleteSector, updateSector } from '@/api/sectors.api';
import { useSectors } from '@/hooks/useSectors';
import { askConfirm } from '@/components/common/AppDialog';

const inputClass =
  'w-full rounded-lg border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white';
const iconButton = 'rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800';

/** Admin Settings > Enterprise Scale: the sector list (names only; a sector does not change the scale). */
export default function SectorManager() {
  const { data: sectors = [], isLoading, isError, error } = useSectors();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [reason, setReason] = useState('');
  const [editing, setEditing] = useState(null); // { id, name }
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // This sits inside the thresholds form: Enter must not submit it, and every button is type="button".
  const onEnter = (action) => (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    action();
  };

  const run = async (action, done) => {
    setBusy(true);
    setMessage('');
    try {
      await action();
      toast.success(done);
      setReason('');
      // Forms, filters, dashboard and the change history all read the names again.
      await queryClient.invalidateQueries();
      return true;
    } catch (err) {
      setMessage(apiErrorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = async () => {
    if (!name.trim()) return setMessage('Enter the name of the sector.');
    if (await run(() => addSector({ name, reason }), `Sector '${name.trim()}' added.`)) setName('');
    return undefined;
  };
  const rename = async () => {
    if (!editing.name.trim()) return setMessage('Enter the name of the sector.');
    if (await run(() => updateSector({ id: editing.id, name: editing.name, reason }), 'Sector renamed.')) setEditing(null);
    return undefined;
  };
  const remove = async (s) => {
    const ok = await askConfirm({ title: 'Delete sector', message: `Delete the sector "${s.name}"?`, confirmLabel: 'Delete', destructive: true });
    if (ok) await run(() => deleteSector({ id: s.id, reason }), `Sector '${s.name}' deleted.`);
  };

  return (
    <section data-testid="sector-manager" className="rounded-xl border border-[color:var(--glass-border)] p-3 space-y-2">
      <h4 className="text-xs font-bold uppercase tracking-wide text-slate-900 dark:text-white">Sectors ({sectors.length})</h4>
      <p className="text-[11px] text-slate-500">
        The sectors a business can be registered under. A sector does not change the enterprise scale. A sector that records use cannot be deleted: hide it from new registrations instead.
      </p>
      {isLoading && <p className="text-[11px] text-slate-500">Loading…</p>}
      {isError && <p role="alert" className="text-[11px] text-rose-600">{apiErrorMessage(error)}</p>}
      <ul className="max-h-72 overflow-y-auto">
        {sectors.map((s) => (
          <li key={s.id} data-testid="sector-row" className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 py-1.5 text-xs">
            {editing?.id === s.id ? (
              <>
                <input aria-label={`New name for ${s.name}`} autoFocus maxLength={100} value={editing.name} className={inputClass}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })} onKeyDown={onEnter(rename)} />
                <button type="button" aria-label="Save name" disabled={busy} onClick={rename} className={iconButton}><Check className="h-3.5 w-3.5" /></button>
                <button type="button" aria-label="Cancel" onClick={() => { setEditing(null); setMessage(''); }} className={iconButton}><X className="h-3.5 w-3.5" /></button>
              </>
            ) : (
              <>
                <span className="min-w-0 flex-1 truncate font-medium text-slate-800 dark:text-slate-100" title={s.name}>{s.name}</span>
                {!s.isActive && <Chip tone="amber">Hidden</Chip>}
                <span className="text-[11px] text-slate-500 whitespace-nowrap">{s.businessCount} business(es)</span>
                <button type="button" aria-label={`Rename ${s.name}`} onClick={() => { setEditing({ id: s.id, name: s.name }); setMessage(''); }} className={iconButton}><Pencil className="h-3.5 w-3.5" /></button>
                <button type="button" disabled={busy} className={iconButton}
                  aria-label={s.isActive ? `Hide ${s.name} from new registrations` : `Offer ${s.name} to new registrations`}
                  title={s.isActive ? 'Hide from new registrations' : 'Offer to new registrations again'}
                  onClick={() => run(() => updateSector({ id: s.id, isActive: !s.isActive, reason }), s.isActive ? `'${s.name}' is hidden from new registrations.` : `'${s.name}' is offered again.`)}>
                  {s.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
                <button type="button" disabled={busy} aria-label={`Delete ${s.name}`} onClick={() => remove(s)} className={`${iconButton} hover:text-rose-600`}><Trash2 className="h-3.5 w-3.5" /></button>
              </>
            )}
          </li>
        ))}
      </ul>
      {message && <p role="alert" data-testid="sector-error" className="text-[11px] font-semibold text-rose-600">{message}</p>}
      <div className="flex flex-col gap-2 sm:flex-row">
        <input aria-label="New sector name" placeholder="New sector name" maxLength={100} value={name} className={inputClass}
          onChange={(e) => { setName(e.target.value); setMessage(''); }} onKeyDown={onEnter(add)} />
        <input aria-label="Reason for the sector change (optional)" placeholder="Reason (optional)" maxLength={500} value={reason} className={inputClass}
          onChange={(e) => setReason(e.target.value)} onKeyDown={onEnter(() => {})} />
        <Button type="button" size="sm" variant="outline" className="gap-1 text-xs" disabled={busy} onClick={add}>
          <Plus className="h-3.5 w-3.5" /> Add sector
        </Button>
      </div>
    </section>
  );
}
