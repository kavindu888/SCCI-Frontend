// Release 1.1 Stage 3: "today" is the Sri Lanka date (Asia/Colombo, UTC+05:30), whatever the computer's own zone is.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { currentYear, isPastIso, todayDate, todayIso } from '../../src/lib/dates.js';

const at = (utc, fn) => {
  mock.timers.enable({ apis: ['Date'], now: new Date(utc) });
  try { fn(); } finally { mock.timers.reset(); }
};

test('00:30 Sri Lanka time is already the new day (UTC is still the day before)', () => {
  at('2026-12-16T19:00:00Z', () => {
    assert.equal(todayIso(), '2026-12-17');
    assert.equal(isPastIso('2026-12-16'), true);
    assert.equal(isPastIso('2026-12-17'), false);
    assert.equal(todayDate().getDate(), 17);
  });
});

test('23:30 Sri Lanka time is still the same day (UTC is already past midnight in other zones)', () => {
  at('2026-12-17T18:00:00Z', () => {
    assert.equal(todayIso(), '2026-12-17');
    assert.equal(isPastIso('2026-12-17'), false);
    assert.equal(isPastIso('2026-12-16'), true);
  });
});

test('the year turns over at midnight in Sri Lanka, not in UTC', () => {
  at('2026-12-31T18:29:00Z', () => assert.equal(currentYear(), 2026)); // 23:59 SL
  at('2026-12-31T18:31:00Z', () => assert.equal(currentYear(), 2027)); // 00:01 SL on 1 Jan
});
