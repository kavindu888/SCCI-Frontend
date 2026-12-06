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
      style={{ boxShadow: 'inset 4px 0 0 #C2362F' }}
      className={cn(
        'glass rounded-2xl p-6 text-center',
        className
      )}
    >
      <AlertTriangle className="mx-auto h-6 w-6 text-[#C2362F] dark:text-[#f08a84]" />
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
      <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl text-white" style={{ background: 'linear-gradient(135deg,#2563EB,#1BA3C6)' }}>
        <Inbox className="h-5 w-5" />
      </span>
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
        'glass rounded-2xl p-5',
        className
      )}
    >
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="h-5 w-1 rounded-full bg-gradient-to-b from-[#2563EB] to-[#1BA3C6]" />
            <div>
              <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">{title}</h2>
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
