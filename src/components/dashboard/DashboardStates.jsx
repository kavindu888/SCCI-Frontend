import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// P6-12: one loading, empty and error look for every Dashboard tab and widget. Never a silent blank.

export function DashboardLoading({ rows = 3, className, label = 'Loading' }) {
  return (
    <div data-testid="dashboard-loading" role="status" aria-label={label} className={cn('space-y-3', className)}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-2xl bg-slate-200 dark:bg-slate-800" />
      ))}
    </div>
  );
}

export function DashboardError({ message = 'The data could not be loaded.', onRetry, className }) {
  return (
    <div
      data-testid="dashboard-error"
      role="alert"
      className={cn(
        'rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/20 p-6 text-center',
        className
      )}
    >
      <AlertTriangle className="mx-auto h-6 w-6 text-rose-600 dark:text-rose-400" />
      <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">{message}</p>
      {onRetry && (
        <Button type="button" variant="outline" size="sm" className="mt-3 gap-1.5" onClick={() => onRetry()}>
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </Button>
      )}
    </div>
  );
}

export function DashboardEmpty({ title, hint, className, children }) {
  return (
    <div data-testid="dashboard-empty" className={cn('py-10 px-6 text-center', className)}>
      <Inbox className="mx-auto h-6 w-6 text-slate-400" />
      <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">{title}</p>
      {hint && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">{hint}</p>}
      {children}
    </div>
  );
}

/** Loading -> error (with Retry) -> content. Used by every tab around the analytics query. */
export function QueryBoundary({ query, errorMessage, rows, children }) {
  if (query.isLoading) return <DashboardLoading rows={rows} />;
  if (query.isError || !query.data)
    return <DashboardError message={errorMessage ?? 'The Dashboard numbers could not be loaded.'} onRetry={query.refetch} />;
  return children(query.data);
}

/** The standard Dashboard card shell (same look as the existing cards). */
export function DashCard({ title, subtitle, actions, children, className, testId }) {
  return (
    <section
      data-testid={testId}
      className={cn(
        'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1423] shadow-sm dark:shadow-xl p-5',
        className
      )}
    >
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="h-4 w-1 rounded-full bg-blue-600 dark:bg-sky-400" />
            <div>
              <h2 className="text-sm font-bold font-roboto uppercase tracking-wider text-slate-900 dark:text-white">{title}</h2>
              {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
            </div>
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
