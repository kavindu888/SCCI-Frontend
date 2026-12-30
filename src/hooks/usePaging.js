import { useState } from 'react';
import { clampPage, PAGE_SIZES } from '@/lib/pagination';

/**
 * Page and page size for one list. `total` is the number of items in the whole (filtered) list, or undefined while it
 * is not known yet. When the list shrinks (a decision, a deleted record, a refresh) the page moves back to the last
 * one that exists, so an empty page is never shown.
 */
export function usePaging(total, sizes = PAGE_SIZES, initial) {
  const [page, setPage] = useState(initial?.page ?? 1);
  const [pageSize, setSize] = useState(initial?.pageSize ?? sizes[0]);
  const current = total === undefined ? page : clampPage(page, total, pageSize);
  if (current !== page) setPage(current);

  return {
    page: current,
    pageSize,
    setPage,
    setPageSize: (size) => {
      setSize(size);
      setPage(1);
    },
    /** For lists the API returns whole: the items on this page. */
    slice: (items) => items.slice((current - 1) * pageSize, current * pageSize),
  };
}
