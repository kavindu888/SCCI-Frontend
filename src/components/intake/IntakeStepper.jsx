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
    <div className="glass relative rounded-2xl p-5">
      <h2 className="mb-3 text-[13px] font-bold uppercase tracking-wide text-slate-900 dark:text-white">Intake steps</h2>
      <ol
        className="flex flex-col gap-1.5"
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
              className="flex items-center"
            >
              <button
                type="button"
                disabled={!reachable}
                onClick={() => onGo(i)}
                className={cn(
                  'group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all duration-200 outline-none select-none',
                  // Active Step: Clear Solid Theme Color
                  isCurrent &&
                    'bg-[#2563EB]/12 dark:bg-[#2563EB]/25 text-[#1B3E9C] dark:text-white font-semibold',
                  // Completed Step: Clean Emerald
                  isDone &&
                    'text-[#22753a] dark:text-[#7ddc95] hover:bg-[#2F9E44]/15 cursor-pointer',
                  // Upcoming reachable step: Clean Neutral Outline
                  !isDone && !isCurrent && reachable &&
                    'text-slate-700 dark:text-slate-300 hover:border-[#2563EB]/40 cursor-pointer',
                  // Upcoming unreachable step
                  !reachable &&
                    'text-slate-400 dark:text-slate-500 opacity-70 cursor-not-allowed',
                )}
              >
                {/* Step badge / number */}
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-all duration-200',
                    isCurrent && 'bg-[#1B3E9C] text-white',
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
      <div className="mt-4" data-testid="intake-progress">
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>Progress</span>
          <span className="font-bold text-slate-700 dark:text-slate-200">{Math.round(((current + 1) / INTAKE_STEPS.length) * 100)}%</span>
        </div>
        <div className="mt-1.5 h-1.5 rounded-full bg-slate-900/[0.08] dark:bg-white/[0.1] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#1B3E9C] to-[#1BA3C6]"
            style={{ width: `${((current + 1) / INTAKE_STEPS.length) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
