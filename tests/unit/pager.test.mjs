// Pager: page arithmetic and the rendered markup. Run with: npm run test:unit
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { clampPage, pageCount, pageItems, pageRange } from '../../src/lib/pagination.js';

let vite;
let Pager;
before(async () => {
  vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
  Pager = (await vite.ssrLoadModule('/src/components/common/Pager.jsx')).default;
});
after(() => vite.close());

const render = (props) =>
  renderToStaticMarkup(createElement(Pager, { label: 'Things', onPageChange() {}, onPageSizeChange() {}, ...props }));

test('page counts and clamping', () => {
  assert.equal(pageCount(0, 5), 1);
  assert.equal(pageCount(5, 5), 1);
  assert.equal(pageCount(6, 5), 2);
  assert.equal(clampPage(9, 11, 5), 3);
  assert.equal(clampPage(0, 11, 5), 1);
  assert.equal(clampPage(2, 0, 5), 1);
});

test('page ranges', () => {
  assert.deepEqual(pageRange(1, 20, 5), { from: 1, to: 5 });
  assert.deepEqual(pageRange(4, 18, 5), { from: 16, to: 18 });
  assert.deepEqual(pageRange(7, 18, 5), { from: 16, to: 18 });
  assert.deepEqual(pageRange(1, 0, 5), { from: 0, to: 0 });
});

test('page buttons use an ellipsis beyond seven pages', () => {
  assert.deepEqual(pageItems(1, 1), [1]);
  assert.deepEqual(pageItems(3, 7), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(pageItems(1, 20), [1, 2, 3, 4, 5, 'gap-end', 20]);
  assert.deepEqual(pageItems(4, 20), [1, 2, 3, 4, 5, 'gap-end', 20]);
  assert.deepEqual(pageItems(10, 20), [1, 'gap-start', 9, 10, 11, 'gap-end', 20]);
  assert.deepEqual(pageItems(17, 20), [1, 'gap-start', 16, 17, 18, 19, 20]);
  assert.deepEqual(pageItems(20, 20), [1, 'gap-start', 16, 17, 18, 19, 20]);
});

test('markup: status text, current page and disabled ends', () => {
  const first = render({ page: 1, pageSize: 5, total: 20 });
  assert.match(first, /<nav aria-label="Things pages"/);
  assert.match(first, /Showing 1-5 of 20/);
  assert.match(first, /aria-label="Page 1" aria-current="page"/);
  assert.equal(first.match(/aria-current/g).length, 1);
  assert.match(first, /aria-label="Previous page" aria-disabled="true"/);
  assert.match(first, /aria-label="Next page" aria-disabled="false"/);
  assert.match(first, /<option value="5" selected="">5<\/option>/);

  const last = render({ page: 4, pageSize: 5, total: 18 });
  assert.match(last, /Showing 16-18 of 18/);
  assert.match(last, /aria-label="Next page" aria-disabled="true"/);
});

test('nothing is shown for an empty list', () => {
  assert.equal(render({ page: 1, pageSize: 5, total: 0 }), '');
});
