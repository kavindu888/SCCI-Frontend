import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Check, Eye, EyeOff, History, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/common/Chip';
import { askConfirm } from '@/components/common/AppDialog';
import { apiErrorMessage } from '@/api/client';
import client from '@/api/client';
import {
  addServiceCategory, addServiceType, deleteServiceCategory, deleteServiceType, updateServiceCategory, updateServiceType,
} from '@/api/services.api';
import { useServiceCatalog } from '@/components/services/ServiceDialogs';

const inputClass =
  'w-full rounded-lg border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white';
const iconButton = 'rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800';

function describe(json) {
  try {
    const v = JSON.parse(json || '{}');
    const name = v.category ?? v.service;
    if (!name) return '(nothing)';
    return `${name}${v.offeredForNewRecords ? '' : ' (hidden)'}`;
  } catch {
    return json;
  }
}

function ChangeHistory() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['settings-history', 'Services'],
    queryFn: () => client.get('/settings/Services/history').then((r) => r.data),
  });
  if (isLoading) return <p className="text-[11px] text-slate-500">Loading history…</p>;
  if (isError) return <p role="alert" className="text-[11px] text-rose-600">{apiErrorMessage(error)}</p>;
  const rows = Array.isArray(data) ? data : data?.items ?? data?.history ?? [];
  if (!rows.length) return <p className="text-[11px] text-slate-500">No changes yet.</p>;
  return (
    <ol data-testid="settings-history-Services" className="space-y-2">
      {rows.map((h) => (
        <li key={h.id ?? h.version} className="rounded-lg border border-[color:var(--glass-border)] p-2 text-[11px]">
          <p className="font-semibold text-slate-900 dark:text-white">{new Date(h.changedAt).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })} · {h.changedBy}</p>
          {h.changes?.map((c, i) => (
            <p key={i} className="text-slate-600 dark:text-slate-300">{c.field}: {String(c.from ?? '(empty)')} → {String(c.to ?? '(empty)')}</p>
          ))}
          {!h.changes && <p className="text-slate-600 dark:text-slate-300">{describe(h.oldJson)} → {describe(h.newJson)}</p>}
          {h.reason && <p className="text-slate-600 dark:text-slate-300">Reason: {h.reason}</p>}
        </li>
      ))}
    </ol>
  );
}

/** Admin Settings > Services: the catalog of categories and the services in them. */
export default function ServiceCatalogManager() {
  const { data: catalog = [], isLoading, isError, error } = useServiceCatalog();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(null); // { kind, id, name }
  const [newCategory, setNewCategory] = useState('');
  const [newService, setNewService] = useState({}); // categoryId -> text
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const run = async (action, done) => {
    setBusy(true);
    setMessage('');
    try {
      await action();
      toast.success(done);
      setReason('');
      await queryClient.invalidateQueries();
      return true;
    } catch (err) {
      setMessage(apiErrorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const api = {
    category: { update: updateServiceCategory, remove: deleteServiceCategory, noun: 'category' },
    service: { update: updateServiceType, remove: deleteServiceType, noun: 'service' },
  };

  const rename = async () => {
    if (!editing.name.trim()) return setMessage('Enter the name.');
    if (await run(() => api[editing.kind].update({ id: editing.id, name: editing.name, reason }), 'Renamed.')) setEditing(null);
    return undefined;
  };

  const line = (kind, item, strong) => (
    editing?.id === item.id ? (
      <>
        <input aria-label={`New name for ${item.name}`} autoFocus maxLength={150} value={editing.name} className={inputClass}
          onChange={(e) => setEditing({ ...editing, name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && rename()} />
        <button type="button" aria-label="Save name" disabled={busy} onClick={rename} className={iconButton}><Check className="h-3.5 w-3.5" /></button>
        <button type="button" aria-label="Cancel" onClick={() => { setEditing(null); setMessage(''); }} className={iconButton}><X className="h-3.5 w-3.5" /></button>
      </>
    ) : (
      <>
        <span className={`min-w-0 flex-1 break-words text-slate-800 dark:text-slate-100 ${strong ? 'font-bold' : 'font-medium'}`}>{item.name}</span>
        {!item.isActive && <Chip tone="amber">Hidden</Chip>}
        <span className="whitespace-nowrap text-[11px] text-slate-500">{item.recordCount} record(s)</span>
        <button type="button" aria-label={`Rename ${item.name}`} onClick={() => { setEditing({ kind, id: item.id, name: item.name }); setMessage(''); }} className={iconButton}><Pencil className="h-3.5 w-3.5" /></button>
        <button type="button" disabled={busy} className={iconButton}
          aria-label={item.isActive ? `Hide ${item.name}` : `Show ${item.name}`}
          title={item.isActive ? 'Hide from new records' : 'Offer for new records again'}
          onClick={() => run(() => api[kind].update({ id: item.id, isActive: !item.isActive, reason }), item.isActive ? `'${item.name}' is hidden.` : `'${item.name}' is offered again.`)}>
          {item.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
        </button>
        {item.recordCount === 0 ? (
          <button type="button" disabled={busy} aria-label={`Delete ${item.name}`} className={`${iconButton} hover:text-rose-600`}
            onClick={async () => {
              const what = kind === 'category' ? `Delete the category "${item.name}" and the services in it?` : `Delete the service "${item.name}"?`;
              if (await askConfirm(what, { title: `Delete ${api[kind].noun}`, confirmLabel: 'Delete' })) await run(() => api[kind].remove({ id: item.id, reason }), `'${item.name}' deleted.`);
            }}>
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        ) : (
          <span className="w-[26px]" aria-hidden="true" />
        )}
      </>
    )
  );

  return (
    <section data-testid="service-catalog-manager" className="space-y-3 rounded-2xl border border-[color:var(--glass-border)] bg-white/70 p-4 dark:bg-slate-900/60">
      <div>
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Services catalog</h3>
        <p className="text-[11px] text-slate-500">
          The categories and services that can be chosen on a service record. A category or service that a record uses cannot be deleted: hide it instead.
        </p>
      </div>
      {isLoading && <p className="text-[11px] text-slate-500">Loading…</p>}
      {isError && <p role="alert" className="text-[11px] text-rose-600">{apiErrorMessage(error)}</p>}
      <input aria-label="Reason for the catalog change (optional)" placeholder="Reason for the next change (optional, kept in the change history)" maxLength={500} value={reason} className={inputClass}
        onChange={(e) => setReason(e.target.value)} />
      {message && <p role="alert" data-testid="service-catalog-error" className="text-[11px] font-semibold text-rose-600">{message}</p>}

      {catalog.map((c) => {
        const add = async () => {
          const name = (newService[c.id] ?? '').trim();
          if (!name) return setMessage('Enter the name of the service.');
          if (await run(() => addServiceType({ categoryId: c.id, name, reason }), `Service '${name}' added.`)) setNewService({ ...newService, [c.id]: '' });
          return undefined;
        };
        return (
          <div key={c.id} data-testid="service-category" className="rounded-xl border border-[color:var(--glass-border)] p-3">
            <div className="flex items-center gap-2 text-xs">{line('category', c, true)}</div>
            <ul className="mt-1 pl-3">
              {c.services.map((s) => (
                <li key={s.id} data-testid="service-type" className="flex items-center gap-2 border-t border-slate-100 py-1 text-xs dark:border-slate-800">{line('service', s, false)}</li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2 pl-3">
              <input aria-label={`New service in ${c.name}`} placeholder="New service" maxLength={150} value={newService[c.id] ?? ''} className={inputClass}
                onChange={(e) => setNewService({ ...newService, [c.id]: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && add()} />
              <Button type="button" size="sm" variant="outline" className="gap-1 text-xs" disabled={busy} onClick={add} aria-label={`Add service to ${c.name}`}>
                <Plus className="h-3.5 w-3.5" /> Add
              </Button>
            </div>
          </div>
        );
      })}

      <div className="flex flex-col gap-2 sm:flex-row">
        <input aria-label="New category name" placeholder="New category" maxLength={100} value={newCategory} className={inputClass}
          onChange={(e) => setNewCategory(e.target.value)} />
        <Button type="button" size="sm" variant="outline" className="gap-1 text-xs" disabled={busy}
          onClick={async () => {
            if (!newCategory.trim()) return setMessage('Enter the name of the category.');
            if (await run(() => addServiceCategory({ name: newCategory, reason }), `Category '${newCategory.trim()}' added.`)) setNewCategory('');
            return undefined;
          }}>
          <Plus className="h-3.5 w-3.5" /> Add category
        </Button>
      </div>

      <Button type="button" size="sm" variant="ghost" className="gap-1 text-xs" onClick={() => setShowHistory(!showHistory)}>
        <History className="h-3.5 w-3.5" /> Change history
      </Button>
      {showHistory && <ChangeHistory />}
    </section>
  );
}
