import { formatDateTime, humanize } from '@/lib/formatters';

// P5-3: every membership status change (MemberStatusHistory), newest first: from -> to, why, who / System, when.
const STATUS_LABELS = { PendingDeactivation: 'Pending deactivation', ToVerify: 'Unknown / To verify' };
export const memberStatusLabel = (s) => (s ? STATUS_LABELS[s] || humanize(s) : '—');

export default function MemberStatusTimeline({ history = [] }) {
  return (
    <div data-testid="status-timeline" className="pt-4 border-t border-slate-200 dark:border-slate-800">
      <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Status history</h4>
      {history.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">No status changes recorded yet.</p>
      ) : (
        <ol className="relative border-s border-slate-200 dark:border-slate-700 ms-2 space-y-3">
          {history.map((h) => (
            <li key={h.id} className="ms-4" data-testid="status-step">
              <span className="absolute -start-1.5 mt-1.5 h-3 w-3 rounded-full border border-white dark:border-slate-900 bg-emerald-500" />
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                {memberStatusLabel(h.fromStatus)} → {memberStatusLabel(h.toStatus)}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">{h.reason}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {formatDateTime(h.at)} · {h.triggeredBy === 'System' ? 'System' : 'User'}
                {h.changedBy ? ` (${h.changedBy})` : ''}
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
