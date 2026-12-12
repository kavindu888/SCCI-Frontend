import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, Eye, History, Save, Trash2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { apiErrorMessage } from '@/api/client';
import { usePreviewSettings, useSaveSettings, useSettings, useSettingsHistory } from '@/hooks/useSettings';
import { checkDocumentFile, PHOTO_ACCEPT, readAsDataUrl } from '@/lib/documentFiles';
import { formatDateTime } from '@/lib/formatters';
import { feeChange, settingLabel, settingValue, words } from '@/lib/settingsLabels';

// P5-1 / P5-7: one panel per settings section: fields, Save (with an optional reason), Preview impact (dry run),
// Change history, "last changed by / at", and the API's per-field errors shown under each field.

const inputClass =
  'w-full rounded-xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

/** "signatories[0].name" -> ['signatories', 0, 'name'] */
const parts = (path) => path.split(/\.|\[(\d+)\]/).filter((p) => p !== undefined && p !== '').map((p) => (/^\d+$/.test(p) ? Number(p) : p));
export const getPath = (obj, path) => parts(path).reduce((o, k) => (o == null ? undefined : o[k]), obj);
export function setPath(obj, path, value) {
  const keys = parts(path);
  const copy = Array.isArray(obj) ? [...obj] : { ...obj };
  let cur = copy;
  keys.forEach((k, i) => {
    if (i === keys.length - 1) cur[k] = value;
    else {
      const next = cur[k];
      cur[k] = Array.isArray(next) ? [...next] : { ...(next ?? (typeof keys[i + 1] === 'number' ? [] : {})) };
      cur = cur[k];
    }
  });
  return copy;
}

function Field({ field, value, error, onChange, disabled }) {
  const id = `setting-${field.path.replace(/[^a-zA-Z0-9]/g, '-')}`;
  const label = (
    <label htmlFor={id} className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
      {field.label}
    </label>
  );
  let control;
  if (field.type === 'boolean') {
    return (
      <div className={field.wide ? 'sm:col-span-2' : ''}>
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
          <input id={id} type="checkbox" checked={Boolean(value)} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
          {field.label}
        </label>
        {field.help && <p className="mt-1 text-[11px] text-slate-500">{field.help}</p>}
        {error && <p role="alert" data-field-error={field.path} className="mt-1 text-[11px] font-semibold text-rose-600">{error}</p>}
      </div>
    );
  }
  if (field.type === 'select') {
    control = (
      <select id={id} value={value ?? ''} disabled={disabled} onChange={(e) => onChange(e.target.value)} className={inputClass}>
        {field.options.map((o) => {
          const opt = typeof o === 'string' ? { value: o, label: o } : o;
          return (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          );
        })}
      </select>
    );
  } else if (field.type === 'multiselect') {
    const chosen = Array.isArray(value) ? value : [];
    control = (
      <div id={id} role="group" aria-label={field.label} data-testid={`multiselect-${field.path}`} className="grid grid-cols-2 gap-x-3 gap-y-1 sm:grid-cols-3 lg:grid-cols-5">
        {field.options.map((o) => (
          <label key={o} className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={chosen.includes(o)}
              disabled={disabled}
              onChange={(e) => onChange(e.target.checked ? [...chosen, o] : chosen.filter((x) => x !== o))}
            />
            {o}
          </label>
        ))}
      </div>
    );
  } else if (field.type === 'number') {
    control = (
      <input
        id={id}
        type="number"
        min={field.min}
        max={field.max}
        step={field.step ?? 1}
        value={value ?? ''}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
        className={inputClass}
      />
    );
  } else if (field.type === 'textarea') {
    control = <textarea id={id} rows={2} value={value ?? ''} disabled={disabled} onChange={(e) => onChange(e.target.value)} className={inputClass} />;
  } else if (field.type === 'image') {
    control = (
      <div className="flex items-center gap-3">
        {value ? (
          <img src={value} alt={field.label} className="h-12 max-w-[160px] object-contain rounded border border-slate-200 dark:border-slate-700 bg-white" />
        ) : (
          <span className="text-[11px] text-slate-500">No image</span>
        )}
        {!disabled && (
          <label className="text-xs font-semibold underline cursor-pointer text-slate-700 dark:text-slate-300">
            <input
              id={id}
              type="file"
              className="sr-only"
              accept={PHOTO_ACCEPT}
              aria-label={`Upload ${field.label}`}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                const problem = checkDocumentFile(file, { what: field.label, photo: true });
                if (problem) {
                  toast.error(problem);
                  return;
                }
                onChange(await readAsDataUrl(file));
              }}
            />
            {value ? 'Replace' : 'Upload'}
          </label>
        )}
        {!disabled && value && (
          <Button type="button" size="sm" variant="ghost" aria-label={`Remove ${field.label}`} className="h-7 text-xs text-rose-600 gap-1 p-1" onClick={() => onChange('')}>
            <Trash2 className="h-3.5 w-3.5" /> Remove
          </Button>
        )}
      </div>
    );
  } else {
    control = (
      <input
        id={id}
        type={field.type === 'email' ? 'email' : field.type === 'url' ? 'url' : 'text'}
        value={value ?? ''}
        placeholder={field.placeholder}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      />
    );
  }
  return (
    <div className={field.wide ? 'sm:col-span-2' : ''}>
      {label}
      {control}
      {field.help && <p className="mt-1 text-[11px] text-slate-500">{field.help}</p>}
      {error && (
        <p role="alert" data-field-error={field.path} className="mt-1 text-[11px] font-semibold text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}

const when = (d) => (d ? formatDateTime(d) : '');

function ChangeList({ section, changes }) {
  if (!changes?.length) return <p className="text-[11px] text-slate-500">No field changed.</p>;
  const line = (c) => (
    <li key={c.field}>
      <span className="font-semibold">{settingLabel(section, c.field)}</span>: {settingValue(section, c.field, c.from)} → {settingValue(section, c.field, c.to)}
    </li>
  );
  if (section !== 'Fees') return <ul className="text-[11px] space-y-0.5">{changes.map(line)}</ul>;
  // The fee table: one block per category, year and billing tenure.
  const groups = new Map();
  changes.forEach((c) => {
    const f = feeChange(c.field);
    const title = f ? [f.category, f.year, c.tenure].filter(Boolean).join(' · ') : '';
    groups.set(title, [...(groups.get(title) ?? []), c]);
  });
  return [...groups].map(([title, rows]) => (
    <div key={title} className="text-[11px]">
      <p className="font-semibold text-slate-800 dark:text-slate-200">{title}</p>
      <ul className="space-y-0.5 pl-3">{rows.map(line)}</ul>
    </div>
  ));
}

export function HistoryPanel({ section }) {
  const { data, isLoading, isError, error } = useSettingsHistory(section);
  if (isLoading) return <p className="text-[11px] text-slate-500">Loading history…</p>;
  if (isError) return <p role="alert" className="text-[11px] font-semibold text-rose-600">{apiErrorMessage(error)}</p>;
  if (!data?.length) return <p className="text-[11px] text-slate-500">No changes yet.</p>;
  const isList = section === 'Geography'; // its entries say what changed in one sentence
  return (
    <ol data-testid={`settings-history-${section}`} className="space-y-2">
      {data.map((h) => (
        <li key={h.id} className="rounded-lg border border-[color:var(--glass-border)] p-2.5">
          <p className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
            {isList ? '' : h.section === 'Sectors' ? 'Sector list · ' : `Version ${h.version} · `}{when(h.changedAt)} · {h.changedBy}
          </p>
          {h.reason && <p className="text-[11px] text-slate-600 dark:text-slate-400">{isList ? h.reason : `Reason: ${h.reason}`}</p>}
          {h.changes?.length > 0 && <ChangeList section={section} changes={h.changes} />}
          {h.effect && <p data-testid="settings-history-effect" className="text-[11px] text-slate-700 dark:text-slate-300">Effect: {h.effect}</p>}
        </li>
      ))}
    </ol>
  );
}

/**
 * section: settings section name. fields: [{ path, label, type, options, min, max, help, wide }].
 * warning(value) returns a message to show above the form (e.g. "not configured"). countLabels: { countKey: label }.
 * confirmAfterPreview (P5-5): Edit -> Preview impact -> Confirm: saving is possible only after a valid preview of the
 * current values. onSaved(saved) runs after a successful save.
 */
export default function SettingsSectionPanel({ section, title, description, icon: Icon, fields, warning, countLabels = {}, children, confirmAfterPreview = false, onSaved }) {
  const settings = useSettings(section);
  const save = useSaveSettings(section);
  const preview = usePreviewSettings(section);
  const [draft, setDraft] = useState(null);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const [previewResult, setPreviewResult] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  // Part 1: the outcome of the last action stays next to the Save button until the form is changed (a toast alone was missed).
  const [status, setStatus] = useState(null); // { ok: boolean, text }

  useEffect(() => {
    if (settings.value) setDraft(settings.value);
  }, [settings.value]);

  const dirty = useMemo(() => draft && settings.value && JSON.stringify(draft) !== JSON.stringify(settings.value), [draft, settings.value]);
  const warningText = draft && warning ? warning(settings.value || draft) : null;

  const change = (path, value) => {
    setDraft((d) => setPath(d, path, value));
    setPreviewResult(null);
    setStatus(null);
    if (errors[path]) setErrors(({ [path]: _, ...rest }) => rest);
  };

  const fail = (text) => {
    setStatus({ ok: false, text });
    toast.error(text);
  };

  const onPreview = async () => {
    setStatus(null);
    try {
      const r = await preview.mutateAsync(draft);
      setPreviewResult(r);
      setErrors(r.valid ? {} : r.errors || {});
    } catch (err) {
      fail(apiErrorMessage(err));
    }
  };

  const onSave = async (e) => {
    e.preventDefault();
    setStatus(null);
    const invalid = (fieldErrors) => {
      setErrors(fieldErrors);
      const messages = Object.values(fieldErrors);
      fail(messages.length === 1 ? messages[0] : `${messages.length} settings need correcting: ${messages.join(' ')}`);
    };
    try {
      // Inline validation first (the dry run checks every field and saves nothing).
      const check = await preview.mutateAsync(draft);
      if (!check.valid) {
        invalid(check.errors || {});
        return;
      }
      const before = settings.version;
      const saved = await save.mutateAsync({ value: draft, reason, version: before });
      setDraft(saved.value);
      setErrors({});
      setReason('');
      setPreviewResult(null);
      if (saved.version === before) {
        setStatus({ ok: true, text: 'Nothing to save: these are already the saved values.' });
        return;
      }
      onSaved?.(saved);
      setStatus({ ok: true, text: `${title} saved (version ${saved.version}).` });
      toast.success(`${title} saved.`);
    } catch (err) {
      const fieldsErr = err.response?.data?.error?.fields;
      if (fieldsErr) setErrors(fieldsErr);
      fail(apiErrorMessage(err));
      // Someone else saved first (409): load their values, so the next Save works.
      if (err.response?.status === 409) settings.refetch();
    }
  };

  const generalError = errors[''];

  return (
    <Card data-testid={`settings-panel-${section}`} className="rounded-2xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 shadow-xs">
      <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
        <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
          {Icon && <Icon className="h-5 w-5 text-[#2563EB] dark:text-[#1BA3C6]" />}
          {title}
        </CardTitle>
        {description && <CardDescription className="text-xs text-slate-500 dark:text-slate-400">{description}</CardDescription>}
        {settings.updatedAt && (
          <p data-testid={`settings-last-changed-${section}`} className="text-[11px] text-slate-500 dark:text-slate-400">
            Last changed by {settings.updatedBy} on {when(settings.updatedAt)} (version {settings.version})
          </p>
        )}
      </CardHeader>
      <CardContent className="pt-6">
        {settings.isLoading || !draft ? (
          <p className="text-xs text-slate-500">Loading…</p>
        ) : (
          <form onSubmit={onSave} className="space-y-4" noValidate>
            {warningText && (
              <p role="status" data-testid={`settings-warning-${section}`} className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 p-3 text-xs text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden /> {warningText}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {fields.map((f) =>
                f.heading ? (
                  <h4 key={f.heading} className="sm:col-span-2 text-xs font-bold uppercase tracking-wide text-slate-900 dark:text-white pt-2">
                    {f.heading}
                  </h4>
                ) : (
                  <Field key={f.path} field={f} value={getPath(draft, f.path)} error={errors[f.path]} onChange={(v) => change(f.path, v)} />
                ),
              )}
            </div>
            {children?.({ draft, change, errors, setDraft: (d) => { setDraft(d); setPreviewResult(null); } })}
            <div>
              <label htmlFor={`reason-${section}`} className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Reason for the change (optional, kept in the change history)
              </label>
              <input id={`reason-${section}`} value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} className={inputClass} />
            </div>
            {generalError && (
              <p role="alert" className="text-xs font-semibold text-rose-600">
                {generalError}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              {dirty && (
                <span data-testid={`settings-unsaved-${section}`} className="mr-auto text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                  Not saved yet: press {confirmAfterPreview ? 'Confirm and save' : 'Save'} to keep your changes.
                </span>
              )}
              <Button type="button" variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => setShowHistory((s) => !s)}>
                <History className="h-3.5 w-3.5" /> Change history
              </Button>
              <LoadingButton type="button" variant="outline" size="sm" className="gap-1.5 text-xs" loading={preview.isPending} onClick={onPreview}>
                <Eye className="h-3.5 w-3.5" /> Preview impact
              </LoadingButton>
              <LoadingButton
                type="submit"
                size="sm"
                className="gap-1.5 text-xs"
                loading={save.isPending}
                disabled={!dirty || (confirmAfterPreview && !previewResult?.valid)}
                title={confirmAfterPreview && !previewResult?.valid ? 'Preview the impact first' : undefined}
              >
                <Save className="h-3.5 w-3.5" /> {confirmAfterPreview ? 'Confirm and save' : 'Save'}
              </LoadingButton>
            </div>
            {status && (
              <p
                role={status.ok ? 'status' : 'alert'}
                data-testid={`settings-save-${status.ok ? 'success' : 'error'}-${section}`}
                className={`text-right text-xs font-semibold ${status.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600'}`}
              >
                {status.text}
              </p>
            )}
            {previewResult && (
              <div data-testid={`settings-preview-${section}`} className="rounded-xl border border-[color:var(--glass-border)] p-3 space-y-2 text-xs">
                <p className="font-bold">{previewResult.valid ? 'Preview: nothing is saved yet.' : 'Preview: some values need correcting.'}</p>
                {previewResult.valid && <ChangeList section={section} changes={previewResult.changes} />}
                {Object.entries(previewResult.counts || {}).map(([k, v]) => (
                  <p key={k} data-testid={`preview-count-${k}`}>
                    {countLabels[k] || words(k)}: <strong>{v}</strong>
                  </p>
                ))}
                {previewResult.tiers?.length > 0 && (
                  <table className="text-[11px]" data-testid="preview-tiers">
                    <thead>
                      <tr className="text-left">
                        <th className="pr-4">Scale</th>
                        <th className="pr-4 text-right">Before</th>
                        <th className="text-right">After</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewResult.tiers.map((t) => (
                        <tr key={t.tier} data-testid={`preview-tier-${t.tier}`}>
                          <td className="pr-4">{t.tier}</td>
                          <td className="pr-4 text-right tabular-nums">{t.before}</td>
                          <td className="text-right tabular-nums">{t.after}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {previewResult.samples?.length > 0 && (
                  <ul className="list-disc pl-5 text-[11px]">
                    {previewResult.samples.map((s, i) => (
                      <li key={i}>{s.name || s.businessName || s.displayName || JSON.stringify(s)}{s.age != null ? ` (age ${s.age})` : ''}{s.from && s.to ? `: ${section === 'Scale' ? s.from : words(s.from)} → ${section === 'Scale' ? s.to : words(s.to)}` : ''}</li>
                    ))}
                  </ul>
                )}
                {previewResult.notes?.map((n) => (
                  <p key={n} className="text-[11px] text-slate-600 dark:text-slate-400">
                    {n}
                  </p>
                ))}
              </div>
            )}
            {showHistory && <HistoryPanel section={section} />}
          </form>
        )}
      </CardContent>
    </Card>
  );
}
