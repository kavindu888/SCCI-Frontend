import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PAGE_SIZES, pageCount, pageItems, pageRange } from '@/lib/pagination';
import { cn } from '@/lib/utils';

const button =
  'inline-flex h-7 min-w-7 items-center justify-center gap-1 rounded-lg border px-1.5 text-xs font-semibold tabular-nums ' +
  'transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#2563EB]';
const idle =
  'cursor-pointer border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800';
const active = 'border-[#2563EB] bg-[#2563EB] text-white';
// aria-disabled, not disabled: the button keeps the keyboard focus when the last page is reached.
const off = 'cursor-not-allowed border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-600 opacity-60';

/** "Showing 1-5 of 20", Previous / page numbers / Next and the page size. Shown whenever the list has items. */
export default function Pager({ page, pageSize, total, onPageChange, onPageSizeChange, label, className, sizes = PAGE_SIZES }) {
  if (!total) return null;
  const count = pageCount(total, pageSize);
  const { from, to } = pageRange(page, total, pageSize);
  const step = (label_, target, enabled, children) => (
    <button
      type="button"
      aria-label={label_}
      aria-disabled={!enabled}
      onClick={() => enabled && onPageChange(target)}
      className={cn(button, enabled ? idle : off)}
    >
      {children}
    </button>
  );

  return (
    <nav
      aria-label={`${label} pages`}
      data-testid="pager"
      className={cn('flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400', className)}
    >
      <p data-testid="pager-status" aria-live="polite" className="tabular-nums">
        Showing {from}-{to} of {total}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1.5">
          Per page
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="h-7 cursor-pointer rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1 text-xs text-slate-700 dark:text-slate-200"
          >
            {sizes.map((size) => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
        </label>
        <ul className="flex flex-wrap items-center gap-1">
          <li>{step('Previous page', page - 1, page > 1, <><ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /><span className="hidden sm:inline">Previous</span></>)}</li>
          {pageItems(page, count).map((item) => (
            <li key={item}>
              {typeof item === 'number' ? (
                <button
                  type="button"
                  aria-label={`Page ${item}`}
                  aria-current={item === page ? 'page' : undefined}
                  onClick={() => onPageChange(item)}
                  className={cn(button, item === page ? active : idle)}
                >
                  {item}
                </button>
              ) : (
                <span aria-hidden="true" className="px-1">…</span>
              )}
            </li>
          ))}
          <li>{step('Next page', page + 1, page < count, <><span className="hidden sm:inline">Next</span><ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /></>)}</li>
        </ul>
      </div>
    </nav>
  );
}
