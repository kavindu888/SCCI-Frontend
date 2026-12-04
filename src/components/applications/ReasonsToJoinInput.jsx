import { useState } from 'react';
import { Plus, X, Sparkles, Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { MAX_REASONS } from '@/lib/enums';
import { useAddReason, useRemoveReason } from '@/hooks/useMembershipApplications';

const COMMON_REASONS = [
  'Business Networking & B2B Linkages',
  'Access to Trade Fairs & Foreign Delegations',
  'Policy Advocacy & Government Liaison',
  'Executive & Vocational Training Academy',
  'Certificate of Origin & SCCI Endorsements',
  'Access to Low-Interest Credit & SME Financing',
  'Legal & Business Advisory Services',
  'Chamber Complex Infrastructure & Facilities Access',
];

export default function ReasonsToJoinInput({ application, editable }) {
  const [text, setText] = useState('');
  const addMutation = useAddReason(application.id, { onSuccess: () => setText('') });
  const removeMutation = useRemoveReason(application.id);
  const reasons = application.reasonsToJoin ?? [];
  const full = reasons.length >= MAX_REASONS;

  const add = (event) => {
    event?.preventDefault();
    const reason = text.trim();
    if (reason && !full && !reasons.includes(reason)) {
      addMutation.mutate(reason);
    }
  };

  const handleToggleCommon = (commonReason) => {
    if (reasons.includes(commonReason)) {
      removeMutation.mutate(commonReason);
    } else if (!full) {
      addMutation.mutate(commonReason);
    }
  };

  return (
    <div className="space-y-4">
      {/* Current Selected Reasons Chips with Delete (X) */}
      <div>
        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
          Selected Reasons to Join ({reasons.length} of {MAX_REASONS}):
        </p>
        <div className="flex flex-wrap gap-2 min-h-8" data-testid="reason-chips">
          {reasons.length === 0 && (
            <p className="text-xs text-slate-400 italic">No reasons recorded yet. Select from common reasons below or add custom reasons.</p>
          )}
          {reasons.map((r) => (
            <Badge
              key={r}
              variant="secondary"
              className="px-3 py-1 text-xs font-medium bg-blue-50 dark:bg-blue-950/60 text-blue-950 dark:text-sky-200 border border-blue-200 dark:border-blue-800 flex items-center gap-1.5 shadow-2xs"
            >
              <span>{r}</span>
              {editable && (
                <button
                  type="button"
                  onClick={() => removeMutation.mutate(r)}
                  disabled={removeMutation.isPending}
                  className="rounded-full p-0.5 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                  title="Remove reason"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </Badge>
          ))}
        </div>
      </div>

      {/* Suggested Quick-Select Common Reasons */}
      {editable && !full && (
        <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            <span>Common Chamber Membership Benefits (Click to Select)</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {COMMON_REASONS.map((cr) => {
              const isSelected = reasons.includes(cr);
              return (
                <button
                  key={cr}
                  type="button"
                  onClick={() => handleToggleCommon(cr)}
                  disabled={addMutation.isPending || removeMutation.isPending}
                  className={`text-xs px-2.5 py-1 rounded-lg border transition-all cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                      : 'bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400 hover:text-blue-600'
                  }`}
                >
                  {isSelected ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3 opacity-60" />}
                  {cr}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Custom Reason Input */}
      {editable && (
        <form onSubmit={add} className="flex gap-2">
          <Input
            aria-label="Reason to join"
            placeholder={full ? `Maximum of ${MAX_REASONS} reasons reached` : 'Type a custom reason and click Add...'}
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={full}
            maxLength={255}
            className="text-xs"
          />
          <LoadingButton
            type="submit"
            variant="outline"
            loading={addMutation.isPending}
            disabled={full || !text.trim()}
            className="text-xs"
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add Custom
          </LoadingButton>
        </form>
      )}
    </div>
  );
}
