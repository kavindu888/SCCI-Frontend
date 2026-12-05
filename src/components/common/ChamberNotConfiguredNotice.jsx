import { AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useChamber } from '@/hooks/useChamber';
import { useCurrentUser } from '@/hooks/useCurrentUser';

/**
 * P5-6: warns administrators when the chamber name / address or the signatories are empty, so documents would
 * print "not configured". Other users see nothing.
 */
export default function ChamberNotConfiguredNotice({ needSignatories = false, className = '' }) {
  const { isAdmin } = useCurrentUser();
  const { chamber, configured, signatories, isLoading } = useChamber();
  if (isLoading || !isAdmin()) return null;
  const missing = [];
  if (!configured) missing.push('chamber name');
  if (!chamber?.headOffice?.trim()) missing.push('head office address');
  if (needSignatories && signatories.length === 0) missing.push('signatories');
  if (missing.length === 0) return null;
  return (
    <div
      role="alert"
      data-testid="chamber-not-configured"
      className={`flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200 ${className}`}
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>
        Not configured: {missing.join(', ')}. Documents print &quot;not configured&quot; until you set them in{' '}
        <Link to="/admin/settings" className="font-semibold underline">Admin Settings</Link>.
      </span>
    </div>
  );
}
