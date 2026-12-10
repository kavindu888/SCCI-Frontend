import { useState } from 'react';
import toast from 'react-hot-toast';
import { Check, History, MapPin, Pencil, Plus, Trash2, X } from 'lucide-react';
import { apiErrorMessage } from '@/api/client';
import * as geoApi from '@/api/geo.api';
import { useGeoTree, DEFAULT_DISTRICT } from '@/hooks/useGeo';
import { Chip } from '@/components/common/Chip';
import { useQueryClient } from '@tanstack/react-query';
import { HistoryPanel } from '@/components/settings/SettingsSectionPanel';

// P9b-3: Admin Settings > Policies > Master lists. Districts are view only. DS and GN divisions can be added and renamed; a renamed
// item shows its new name on every member record that uses it; an item that a member record uses cannot be deleted.
const SOURCE = {
  existing: { label: 'In the original list', tone: 'blue' },
  'needs-verification': { label: 'Needs verification', tone: 'amber' },
  admin: { label: 'Added by an admin', tone: 'green' },
};

const selectCls =
  'w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500';

function Row({ item, kind, onChanged }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(item.name);
  const [busy, setBusy] = useState(false);
  const src = SOURCE[item.source] || SOURCE.admin;

  const save = async () => {
    if (!name.trim() || name.trim() === item.name) {
      setEditing(false);
      setName(item.name);
      return;
    }
    setBusy(true);
    try {
      const fn = kind === 'ds' ? geoApi.renameDsDivision : geoApi.renameGnDivision;
      const r = await fn({ id: item.id, name });
      toast.success(`Renamed to '${r.name}'. ${r.updatedRecords} member record(s) now show the new name.`);
      setEditing(false);
      await onChanged();
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await (kind === 'ds' ? geoApi.deleteDsDivision : geoApi.deleteGnDivision)(item.id);
      toast.success(`'${item.name}' deleted.`);
      await onChanged();
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/70 py-1.5 text-xs" data-testid={`master-row-${kind}`}>
      {editing ? (
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save();
            if (e.key === 'Escape') {
              setEditing(false);
              setName(item.name);
            }
          }}
          aria-label={`New name for ${item.name}`}
          className={`${selectCls} max-w-xs`}
          autoFocus
        />
      ) : (
        <span className="min-w-0 flex-1 truncate font-medium text-slate-800 dark:text-slate-100">{item.name}</span>
      )}
      {editing && <span className="flex-1" />}
      <Chip tone={src.tone}>{src.label}</Chip>
      {editing ? (
        <>
          <button type="button" onClick={save} disabled={busy} aria-label="Save name" className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40">
            <Check className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => { setEditing(false); setName(item.name); }} aria-label="Cancel" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-3.5 w-3.5" />
          </button>
        </>
      ) : (
        <>
          <button type="button" onClick={() => setEditing(true)} aria-label={`Rename ${item.name}`} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={remove} disabled={busy} aria-label={`Delete ${item.name}`} title="Only an item that no member record uses can be deleted" className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </>
      )}
    </li>
  );
}

function AddRow({ noun, onAdd, disabled, testId }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const submit = async () => {
    if (!name.trim()) {
      setError(`Type the name of the ${noun}.`);
      return;
    }
    try {
      await onAdd(name);
      setName('');
      setError('');
    } catch (e) {
      setError(apiErrorMessage(e));
    }
  };
  return (
    <div className="pt-2">
      <div className="flex gap-2">
        <input
          value={name}
          disabled={disabled}
          onChange={(e) => { setName(e.target.value); setError(''); }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}
          placeholder={disabled ? 'Choose the parent first' : `New ${noun}`}
          aria-label={`New ${noun}`}
          data-testid={`${testId}-input`}
          className={`${selectCls} max-w-xs`}
        />
        <button type="button" onClick={submit} disabled={disabled} data-testid={`${testId}-add`} className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
          <Plus className="h-3.5 w-3.5" /> Add
        </button>
      </div>
      {error && <p role="alert" className="mt-1 text-xs font-medium text-rose-500">{error}</p>}
    </div>
  );
}

export default function MasterListsPanel() {
  const geo = useGeoTree();
  const queryClient = useQueryClient();
  const [showHistory, setShowHistory] = useState(false);
  // After an add, rename or delete: the lists and the change history are read again.
  const refresh = async () => {
    queryClient.invalidateQueries({ queryKey: ['settings', 'Geography'] });
    await geo.refresh();
  };
  const [district, setDistrict] = useState(DEFAULT_DISTRICT);
  const [ds, setDs] = useState('');

  const dsList = geo.dsList(district);
  const gnList = ds ? geo.gnList(district, ds) : [];

  return (
    <section className="glass rounded-3xl p-5 space-y-5" data-testid="master-lists">
      <div>
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <MapPin className="h-4 w-4 text-blue-600 dark:text-sky-400" /> Master lists: districts, DS divisions and GN divisions
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          These lists fill the dropdowns on every form. Districts are fixed. DS divisions marked &quot;Needs verification&quot; were filled from general knowledge and should be checked by the chamber.
          Renaming an item that member records use updates those records. An item that a record uses cannot be deleted.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-[11px] font-medium text-slate-500">
          District
          <select value={district} onChange={(e) => { setDistrict(e.target.value); setDs(''); }} aria-label="Master list district" className={`${selectCls} mt-1`}>
            {geo.districtNames.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label className="text-[11px] font-medium text-slate-500">
          DS division (to see its GN divisions)
          <select value={ds} onChange={(e) => setDs(e.target.value)} aria-label="Master list DS division" className={`${selectCls} mt-1`}>
            <option value="">Choose a DS division</option>
            {dsList.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
        </label>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">Districts (view only)</h4>
          <ul className="mt-2 max-h-72 overflow-y-auto" data-testid="master-districts">
            {geo.districts.map((d) => (
              <li key={d.id} className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/70 py-1.5 text-xs">
                <span className="font-medium text-slate-800 dark:text-slate-100">{d.name}</span>
                <span className="text-slate-500">{d.province}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">DS divisions of {district} ({dsList.length})</h4>
          <ul className="mt-2 max-h-72 overflow-y-auto" data-testid="master-ds">
            {dsList.map((s) => <Row key={s.id} item={s} kind="ds" onChanged={refresh} />)}
          </ul>
          <AddRow noun="DS division" testId="master-ds" onAdd={async (name) => { await geoApi.addDsDivision({ district, name }); toast.success(`'${name.trim()}' added under ${district}.`); await refresh(); }} />
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">GN divisions{ds ? ` of ${ds}` : ''} ({gnList.length})</h4>
          <ul className="mt-2 max-h-72 overflow-y-auto" data-testid="master-gn">
            {!ds && <li className="py-2 text-xs text-slate-500">Choose a DS division above.</li>}
            {gnList.map((g) => <Row key={g.id} item={g} kind="gn" onChanged={refresh} />)}
          </ul>
          <AddRow noun="GN division" testId="master-gn" disabled={!ds} onAdd={async (name) => { await geoApi.addGnDivision({ district, dsDivision: ds, name }); toast.success(`'${name.trim()}' added under ${ds}.`); await refresh(); }} />
        </div>
      </div>

      <div>
        <button type="button" onClick={() => setShowHistory((v) => !v)} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <History className="h-3.5 w-3.5" /> Change history
        </button>
        {showHistory && <div className="mt-3"><HistoryPanel section="Geography" /></div>}
      </div>
    </section>
  );
}
