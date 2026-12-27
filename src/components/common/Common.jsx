import { Skeleton } from '@/components/ui/skeleton';
import { applicationStatusLabel, badgeTone, humanize } from '@/lib/formatters';
import { Chip } from '@/components/common/Chip';
import { cn } from '@/lib/utils';
import { useChamber } from '@/hooks/useChamber';
import { chamberShortName } from '@/lib/chamber';

export function StatusBadge({ status, className, label }) {
  if (!status) return null;
  return (
    <Chip tone={badgeTone(status)} size="md" className={className}>
      {label ?? humanize(status)}
    </Chip>
  );
}

// Application status with the chamber's wording ("Under review", "Not approved", ...).
export function ApplicationStatusBadge({ status, className }) {
  return <StatusBadge status={status} label={applicationStatusLabel(status)} className={className} />;
}

export function PageHeader({ title, description, actions, section, actionsBelow }) {
  // QA1: the chamber name over every page title comes from the Chamber settings (no hard-coded name).
  const { chamber } = useChamber();
  return (
    <div className="relative mb-6 flex flex-wrap items-end justify-between gap-x-3 gap-y-4 px-1 pt-4">
      <div className="min-w-0 max-w-full">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <span data-testid="page-header-chamber">{chamberShortName(chamber)}</span>{section ? ` · ${section}` : ''}
        </p>
        <h1 className="mt-1.5 break-words text-[26px] sm:text-[34px] leading-tight font-extrabold tracking-tight text-slate-900 dark:text-white">{title}</h1>
        {description && (typeof description === 'string'
          ? <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{description}</p>
          : <div className="mt-1 text-sm text-slate-600 dark:text-slate-400">{description}</div>)}
      </div>
      {actions && <div className={actionsBelow ? 'mt-3 flex w-full flex-wrap gap-2' : 'flex flex-wrap gap-2'}>{actions}</div>}
    </div>
  );
}

export function EmptyState({ title, description, children, icon: Icon }) {
  return (
    <div className="glass rounded-2xl border-dashed p-8 text-center transition-all">
      {Icon && (
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2563EB] text-white shadow-sm">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <p className="font-semibold text-slate-900 dark:text-white text-base">{title}</p>
      {description && <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">{description}</p>}
      {children && <div className="mt-5 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}

export function ErrorState({ message = 'Something went wrong loading this page.', onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 glass rounded-xl p-4 text-sm font-medium text-[#C2362F] dark:text-[#f08a84]"
      style={{ boxShadow: 'inset 4px 0 0 #C2362F' }}
    >
      <div className="flex items-center gap-2">
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 rounded-lg border border-[#C2362F]/40 bg-[#C2362F]/10 px-3 py-1.5 text-xs font-semibold text-[#C2362F] dark:text-[#f08a84] hover:bg-[#C2362F]/20 transition-colors cursor-pointer"
        >
          Retry Connection
        </button>
      )}
    </div>
  );
}

// Skeleton placeholder shaped like a table, shown while a query is loading.
export function TableSkeleton({ rows = 4, cols = 4 }) {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-3">
          {Array.from({ length: cols }).map((__, c) => (
            <Skeleton key={c} className="h-9 flex-1 bg-slate-200/80 dark:bg-white/[0.06]" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-1/3 bg-slate-200/80 dark:bg-white/[0.06]" />
      <Skeleton className="h-4 w-1/2 bg-slate-200/80 dark:bg-white/[0.06]" />
      <Skeleton className="h-40 w-full bg-slate-200/80 dark:bg-white/[0.06]" />
    </div>
  );
}

// Label/value pair for read-only detail views.
export function InfoItem({ label, children }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-500 font-medium">{label}</dt>
      <dd className="mt-0.5 text-sm text-slate-800 dark:text-slate-200">{children || '-'}</dd>
    </div>
  );
}
