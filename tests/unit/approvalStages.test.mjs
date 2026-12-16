import test from 'node:test';
import assert from 'node:assert/strict';
import { askedByStage, currentStage, stageState, stageStep } from '../../src/lib/approvalStages.js';

const step = (stepType, decision, createdAt) => ({ stepType, decision, createdAt });
const states = (app) => ['Eligibility', 'Committee', 'Board'].map((s) => stageState(app, s));

test('each status has one current stage and keeps the earlier approvals', () => {
  assert.deepEqual(states({ status: 'Draft' }), ['upcoming', 'upcoming', 'upcoming']);
  assert.deepEqual(states({ status: 'EligibilityReview' }), ['current', 'upcoming', 'upcoming']);
  assert.deepEqual(states({ status: 'UnderReview' }), ['approved', 'current', 'upcoming']);
  assert.deepEqual(states({ status: 'CommitteeApproved' }), ['approved', 'approved', 'current']);
  assert.deepEqual(states({ status: 'Approved' }), ['approved', 'approved', 'approved']);
});

test('pending further information stays at the stage that asked', () => {
  const app = { status: 'NeedsMoreInformation', askedByStage: 'Board' };
  assert.equal(currentStage(app), 'Board');
  assert.deepEqual(states(app), ['approved', 'approved', 'current']);
  assert.equal(currentStage({ status: 'NeedsMoreInformation', askedByStage: 'Eligibility' }), 'Eligibility');
  assert.equal(askedByStage({ status: 'NeedsMoreInformation' }), 'Committee');
  assert.equal(askedByStage({ status: 'UnderReview', askedByStage: 'Board' }), null);
});

test('a refused application keeps what was approved before the refusal', () => {
  const app = {
    status: 'Rejected',
    approvalSteps: [step('EligibilityScreening', 'Approved', '2026-01-01'), step('MembershipDevelopmentCommittee', 'NotApproved', '2026-01-02')],
  };
  assert.deepEqual(states(app), ['approved', 'refused', 'upcoming']);
  assert.equal(currentStage(app), null);
});

test('the latest approval of a stage is shown, under old stage names too', () => {
  const app = { approvalSteps: [step('Committee', 'Approved', '2026-02-01'), step('Committee', 'Approved', '2026-01-01')] };
  assert.equal(stageStep(app, 'Committee').createdAt, '2026-02-01');
  assert.equal(stageStep(app, 'Board'), null);
});
