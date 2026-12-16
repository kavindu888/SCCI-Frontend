import { useState } from 'react';
import toast from 'react-hot-toast';
import { useQueryClient } from '@tanstack/react-query';
import { Clock, Eye, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { apiErrorMessage } from '@/api/client';
import { getLifecyclePreview } from '@/api/members.api';
import { evaluateLifecycle } from '@/api/adminSettings.api';
import { words } from '@/lib/settingsLabels';

/**
 * P5-7: "Run lifecycle now" shows a dry-run preview first (who moves from which status to which, and youth members
 * that age out); the run is possible only after a preview, and runs exactly what the engine planned at that moment.
 */
export default function LifecycleRunPanel() {
  const queryClient = useQueryClient();
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [running, setRunning] = useState(false);

  const loadPreview = async () => {
    setLoadingPreview(true);
    setError('');
    try {
      setPreview(await getLifecyclePreview());
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoadingPreview(false);
    }
  };

  const run = async () => {
    setRunning(true);
    setError('');
    try {
      const res = await evaluateLifecycle();
      toast.success(res?.message || 'Lifecycle run completed.');
      setPreview(null);
      queryClient.invalidateQueries();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setRunning(false);
    }
  };

  const byStatus = Object.entries(preview?.byStatus || {});
  const nothing = preview && preview.count === 0 && !preview.youthToAlumni;

  return (
    <Card data-testid="lifecycle-run-panel" className="rounded-2xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 shadow-xs">
      <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
        <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
          <Clock className="h-5 w-5 text-amber-500" />
          Run lifecycle now
        </CardTitle>
        <CardDescription className="text-xs text-slate-500 dark:text-slate-400">
          The daily job, run on demand: marks overdue bills, moves members Active → Grace → Arrears → Pending deactivation /
          Deactivated by the Lifecycle settings, and moves youth members over the maximum age to Alumni. Preview first.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6 space-y-4">
        <div className="flex flex-wrap gap-2">
          <LoadingButton type="button" variant="outline" loading={loadingPreview} onClick={loadPreview} className="rounded-xl text-xs font-semibold gap-1.5">
            <Eye className="h-3.5 w-3.5" /> Preview lifecycle run
          </LoadingButton>
          <LoadingButton
            type="button"
            loading={running}
            disabled={!preview || nothing}
            onClick={run}
            className="rounded-xl text-xs font-semibold gap-1.5 bg-primary text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Run lifecycle now
          </LoadingButton>
          {preview && (
            <Button type="button" variant="ghost" size="sm" className="text-xs" onClick={() => setPreview(null)}>
              Clear preview
            </Button>
          )}
        </div>

        {error && <p role="alert" className="text-xs text-red-600">{error}</p>}

        {preview && (
          <div data-testid="lifecycle-preview" className="rounded-xl border border-[color:var(--glass-border)] bg-white/50 dark:bg-white/[0.03] p-4 space-y-2 text-xs">
            <p data-testid="lifecycle-preview-count" className="font-semibold text-slate-900 dark:text-white">
              {preview.count} member(s) will change status
            </p>
            {byStatus.length > 0 && (
              <p className="text-slate-600 dark:text-slate-300">
                {byStatus.map(([status, n]) => `${n} → ${words(status)}`).join(' · ')}
              </p>
            )}
            <p data-testid="lifecycle-preview-youth" className="text-slate-600 dark:text-slate-300">
              {preview.youthToAlumni} youth member(s) over {preview.youthMaxAge} will move to Alumni
              {preview.youthOverAge > preview.youthToAlumni ? ` (${preview.youthOverAge} over age; the setting only flags them)` : ''}
            </p>
            {preview.transitions?.length > 0 && (
              <ul className="space-y-0.5 max-h-48 overflow-y-auto">
                {preview.transitions.map((t) => (
                  <li key={t.memberId}>
                    <span className="font-semibold">{t.displayName}</span> ({t.membershipNo}): {words(t.from)} → {words(t.to)} ({t.reason})
                  </li>
                ))}
              </ul>
            )}
            {preview.count > (preview.transitions?.length || 0) && (
              <p className="text-slate-500">First {preview.transitions.length} shown.</p>
            )}
            {nothing && <p className="text-slate-500">Nothing to change: the run is not needed.</p>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
