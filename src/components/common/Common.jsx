import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { applicationStatusLabel, badgeClass, humanize } from '@/lib/formatters';
import { cn } from '@/lib/utils';

export function StatusBadge({ status, className, label }) {
  if (!status) return null;
  return (
    <Badge variant="outline" className={cn('font-medium', badgeClass(status), className)}>
      {label ?? humanize(status)}
    </Badge>
  );
}

// Application status with the chamber's wording ("Under review", "Not approved", ...).
export function ApplicationStatusBadge({ status, className }) {
  return <StatusBadge status={status} label={applicationStatusLabel(status)} className={className} />;
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="glass relative mb-6 flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-2xl px-5 py-4 sm:px-6">
      <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#2563EB] via-[#1BA3C6] to-[#2F9E44]" />
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">{title}</h1>
        {description && (typeof description === 'string'
          ? <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{description}</p>
          : <div className="mt-1 text-sm text-slate-600 dark:text-slate-400">{description}</div>)}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ title, description, children, icon: Icon }) {
  return (
    <div className="glass rounded-2xl border-dashed p-8 text-center transition-all">
      {Icon && (
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#1BA3C6] text-white shadow-[0_10px_20px_-10px_#2563EB]">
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
