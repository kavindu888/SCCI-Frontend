// Page arithmetic for the Pager (Dashboard lists and tables). Pure, so it is unit tested without a browser.
export const PAGE_SIZES = [5, 10, 20];

export const pageCount = (total, size) => Math.max(1, Math.ceil(total / size));

export const clampPage = (page, total, size) => Math.min(Math.max(1, page), pageCount(total, size));

/** The 1-based first and last item on the page, for "Showing from-to of total". */
export function pageRange(page, total, size) {
  if (total <= 0) return { from: 0, to: 0 };
  const current = clampPage(page, total, size);
  return { from: (current - 1) * size + 1, to: Math.min(current * size, total) };
}

/**
 * The page buttons: every page up to 7; beyond that the first, the last and the neighbours of the current page, with
 * 'gap-start' / 'gap-end' where pages are left out. Always 7 entries then, so the buttons do not jump about.
 */
export function pageItems(page, count) {
  const run = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  if (count <= 7) return run(1, count);
  if (page <= 4) return [...run(1, 5), 'gap-end', count];
  if (page >= count - 3) return [1, 'gap-start', ...run(count - 4, count)];
  return [1, 'gap-start', page - 1, page, page + 1, 'gap-end', count];
}
