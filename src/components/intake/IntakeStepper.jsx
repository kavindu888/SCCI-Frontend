import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export const INTAKE_STEPS = [
  'Participant',
  'Business',
  'Representatives & Wings',
  'Application',
  'Submit',
];

export default function IntakeStepper({ current, maxReached, onGo }) {
  return (
    <div className="glass relative rounded-2xl p-2.5">
      <ol
        className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 overflow-x-auto"
        aria-label="Intake progress"
        data-testid="intake-stepper"
      >
        {INTAKE_STEPS.map((label, i) => {
          const isCurrent = i === current;
          const isDone = i < maxReached && !isCurrent;
          const reachable = i <= maxReached;

          return (
            <li
              key={label}
              aria-current={isCurrent ? 'step' : undefined}
              data-state={isCurrent ? 'current' : isDone ? 'done' : 'upcoming'}
              className="flex items-center gap-2 flex-1 min-w-[125px]"
            >
              <button
                type="button"
                disabled={!reachable}
                onClick={() => onGo(i)}
                className={cn(
                  'group relative flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-all duration-200 outline-none select-none',
                  // Active Step: Clear Solid Theme Color
                  isCurrent &&
                    'bg-gradient-to-r from-[#2563EB] to-[#1B3E9C] text-white shadow-[0_8px_18px_-8px_rgba(37,99,235,0.9)] font-semibold',
                  // Completed Step: Clean Emerald
                  isDone &&
                    'bg-[#2F9E44]/10 border border-[#2F9E44]/30 text-[#22753a] dark:text-[#7ddc95] hover:bg-[#2F9E44]/15 cursor-pointer',
                  // Upcoming reachable step: Clean Neutral Outline
                  !isDone && !isCurrent && reachable &&
                    'bg-white/60 dark:bg-white/[0.04] border border-[color:var(--glass-border)] text-slate-700 dark:text-slate-300 hover:border-[#2563EB]/40 cursor-pointer',
                  // Upcoming unreachable step
                  !reachable &&
                    'bg-slate-50/70 dark:bg-white/[0.02] border border-slate-200/50 dark:border-slate-800/40 text-slate-400 dark:text-slate-500 opacity-60 cursor-not-allowed',
                )}
              >
                {/* Step badge / number */}
                <span
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-bold transition-all duration-200',
                    isCurrent && 'bg-white text-[#2563EB] shadow-xs',
                    isDone && 'bg-[#2F9E44] text-white',
                    !isDone && !isCurrent && 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400',
                  )}
                >
                  {isDone ? <Check className="h-3 w-3 stroke-[2.5]" /> : <span>{i + 1}</span>}
                </span>

                {/* Step label */}
                <span className="truncate tracking-wide">
                  {label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
