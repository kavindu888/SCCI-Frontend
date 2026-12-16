import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Loader2, Plus, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

// P9b: a searchable dropdown (type to filter, arrow keys, Enter, Esc) in the shared glass input style, with an optional
// "Can't find it? Add new" footer. No native window dialogs. Used by GeoFields for district, DS division and GN division.
//   options: array of names. addNew: { noun, onAdd(name) -> Promise<savedName> } for an Admin, null otherwise.
export default function GeoSelect({
  id,
  label,
  value,
  onChange,
  options,
  placeholder = 'Select...',
  disabled = false,
  disabledHint = '',
  emptyText = 'Nothing to choose yet.',
  addNew = null,
  canAskAdmin = false,
  testId,
}) {
  const uid = useId();
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const searchRef = useRef(null);
  const addRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [flip, setFlip] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [busy, setBusy] = useState(false);
  const [addError, setAddError] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.toLowerCase().includes(q)) : options;
  }, [options, query]);

  const close = (refocus = true) => {
    setOpen(false);
    setQuery('');
    setAdding(false);
    setNewName('');
    setAddError('');
    if (refocus) triggerRef.current?.focus();
  };

  const openList = () => {
    if (disabled) return;
    const rect = triggerRef.current?.getBoundingClientRect();
    setFlip(!!rect && rect.bottom + 340 > window.innerHeight && rect.top > 340);
    const at = options.findIndex((o) => o.toLowerCase() === String(value ?? '').toLowerCase());
    setActive(Math.max(0, at));
    setOpen(true);
  };

  useEffect(() => {
    if (open) searchRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (adding) addRef.current?.focus();
  }, [adding]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) close(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  // Escape closes the list first, even inside a dialog (the dialog would otherwise close too): a capture listener on the window
  // runs before the dialog's own, and stops the key from reaching it.
  const addingRef = useRef(false);
  addingRef.current = adding;
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape' || !rootRef.current?.contains(document.activeElement)) return;
      e.stopPropagation();
      e.preventDefault();
      if (addingRef.current) {
        setAdding(false);
        searchRef.current?.focus();
      } else {
        close();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document.getElementById(`${uid}-opt-${active}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [active, open, uid]);

  const choose = (name) => {
    onChange(name);
    close();
  };

  const onSearchKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(filtered.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[active]) choose(filtered[active]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === 'Tab') {
      close(false);
    }
  };

  const submitNew = async () => {
    const name = newName.trim();
    if (!name) {
      setAddError(`Type the name of the ${addNew.noun}.`);
      return;
    }
    const existing = options.find((o) => o.toLowerCase() === name.toLowerCase());
    if (existing) {
      setAddError(`'${existing}' already exists in this list. Choose it from the list.`);
      return;
    }
    setBusy(true);
    setAddError('');
    try {
      const saved = await addNew.onAdd(name);
      if (saved) choose(saved);
    } catch (err) {
      setAddError(err?.response?.data?.error?.message || `The ${addNew.noun} could not be saved.`);
    } finally {
      setBusy(false);
    }
  };

  const listId = `${uid}-list`;
  const shown = value || '';

  return (
    <div ref={rootRef} className="relative" data-geo-select={testId}>
      <button
        ref={triggerRef}
        type="button"
        id={id}
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        data-testid={testId}
        disabled={disabled}
        title={disabled ? disabledHint : undefined}
        onClick={() => (open ? close() : openList())}
        onKeyDown={(e) => {
          if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
            e.preventDefault();
            openList();
          }
        }}
        className="flex h-9 w-full items-center justify-between whitespace-nowrap rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white shadow-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-60 transition-all"
      >
        <span className={cn('line-clamp-1 text-left', !shown && 'text-slate-400')}>
          {shown || (disabled && disabledHint ? disabledHint : placeholder)}
        </span>
        <ChevronDown className="h-4 w-4 text-slate-400 opacity-70 shrink-0" />
      </button>

      {open && (
        <div
          className={cn(
            'absolute left-0 right-0 z-[60] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl',
            flip ? 'bottom-full mb-1' : 'top-full mt-1',
          )}
        >
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 px-3 py-2">
            <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onSearchKey}
              placeholder="Type to search..."
              aria-label={`Search ${label}`}
              aria-controls={listId}
              aria-activedescendant={filtered[active] ? `${uid}-opt-${active}` : undefined}
              className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
            />
          </div>
          <ul id={listId} role="listbox" aria-label={label} className="max-h-56 overflow-y-auto py-1">
            {filtered.length === 0 && (
              <li className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400" role="presentation">
                {options.length === 0 ? emptyText : 'No match.'}
              </li>
            )}
            {filtered.map((o, i) => {
              const selected = o.toLowerCase() === String(value ?? '').toLowerCase();
              return (
                <li
                  key={o}
                  id={`${uid}-opt-${i}`}
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(o)}
                  className={cn(
                    'flex cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-sm text-slate-800 dark:text-slate-100',
                    i === active && 'bg-blue-100 dark:bg-blue-500/20',
                  )}
                >
                  <span>{o}</span>
                  {selected && <Check className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />}
                </li>
              );
            })}
          </ul>

          {addNew && (
            <div className="border-t border-slate-100 dark:border-slate-800 px-3 py-2">
              {!adding ? (
                <button
                  type="button"
                  data-testid={`${testId}-add-new`}
                  onClick={() => {
                    setNewName(query.trim());
                    setAdding(true);
                  }}
                  className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" /> Can&apos;t find it? Add new
                </button>
              ) : (
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300" htmlFor={`${uid}-new`}>
                    New {addNew.noun} name
                  </label>
                  <div className="flex gap-2">
                    <input
                      id={`${uid}-new`}
                      ref={addRef}
                      data-testid={`${testId}-new-name`}
                      value={newName}
                      onChange={(e) => {
                        setNewName(e.target.value);
                        setAddError('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          submitNew();
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          e.stopPropagation();
                          setAdding(false);
                          searchRef.current?.focus();
                        }
                      }}
                      placeholder={`Name of the ${addNew.noun}`}
                      className="h-8 min-w-0 flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      data-testid={`${testId}-add-save`}
                      disabled={busy}
                      onClick={submitNew}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      {busy && <Loader2 className="h-3 w-3 animate-spin" />} Add &amp; select
                    </button>
                  </div>
                  {addError && (
                    <p role="alert" data-testid={`${testId}-add-error`} className="text-[11px] font-medium text-rose-500">
                      {addError}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
          {!addNew && canAskAdmin && (
            <p className="border-t border-slate-100 dark:border-slate-800 px-3 py-2 text-[11px] text-slate-500 dark:text-slate-400">
              Can&apos;t find it? Ask an administrator to add it.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
