// The three decision stages of an application, in order: Eligibility, Committee, Board. Same rules as ApprovalStages on
// the API: a stage that approved stays approved, "Pending further information" remembers the stage that asked, and the
// current stage can be decided until the Board approves. The API enforces them; this only decides what the screens show.

import { normalizeStatus } from './applicationStatus.js';

export const STAGES = ['Eligibility', 'Committee', 'Board'];

export const STAGE_TITLES = {
  Eligibility: 'Eligibility screening',
  Committee: 'Membership Development Committee',
  Board: 'Board of Directors',
};

const STEP_TYPES = {
  Eligibility: ['EligibilityScreening'],
  Committee: ['MembershipDevelopmentCommittee', 'Committee'],
  Board: ['BoardOfDirectors', 'Board'],
};

const ordered = (application) => [...(application?.approvalSteps ?? [])].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));

/** The stage that asked for further information, or null when the application is not waiting for it. */
export function askedByStage(application) {
  if (normalizeStatus(application?.status) !== 'NeedsMoreInformation') return null;
  return STAGES.includes(application.askedByStage) ? application.askedByStage : 'Committee';
}

/** The stage whose decision is open now; null for a draft and for a closed application. */
export function currentStage(application) {
  switch (normalizeStatus(application?.status)) {
    case 'EligibilityReview':
      return 'Eligibility';
    case 'UnderReview':
      return 'Committee';
    case 'CommitteeApproved':
      return 'Board';
    case 'NeedsMoreInformation':
      return askedByStage(application);
    default:
      return null;
  }
}

/** The latest logged decision of a stage with the given outcome. */
export function stageStep(application, stage, decision = 'Approved') {
  return ordered(application)
    .filter((s) => STEP_TYPES[stage].includes(s.stepType) && s.decision === decision)
    .pop() ?? null;
}

/** How the comment of a decision changed afterwards starts (the same texts as the API). */
const REVISION_PREFIXES = ['Changed later: ', 'Corrected, the earlier approval was given by mistake: '];
const isRevision = (s) => REVISION_PREFIXES.some((p) => s.comments?.startsWith(p));

/** What a passed stage stands at now: its latest approval, skip or later change. */
export function effectiveStep(application, stage) {
  return ordered(application)
    .filter((s) => STEP_TYPES[stage].includes(s.stepType) && (s.decision === 'Approved' || s.decision === 'Skipped' || isRevision(s)))
    .pop() ?? null;
}

const STATE_OF = { Approved: 'approved', Skipped: 'skipped', NotApproved: 'refused', NeedsMoreInformation: 'returned' };

/** 'approved' | 'skipped' | 'current' | 'refused' | 'returned' | 'upcoming'. */
export function stageState(application, stage) {
  const status = normalizeStatus(application?.status);
  const effective = STATE_OF[effectiveStep(application, stage)?.decision];
  if (status === 'Approved') return effective ?? 'approved';
  if (status === 'Rejected') return effective ?? (stageStep(application, stage, 'NotApproved') ? 'refused' : 'upcoming');
  const current = currentStage(application);
  if (!current) return 'upcoming';
  const at = STAGES.indexOf(stage) - STAGES.indexOf(current);
  return at < 0 ? (effective ?? 'approved') : at === 0 ? 'current' : 'upcoming';
}

/** "asked by Board", for badges and lists; empty when nothing is waiting. */
export function askedByLabel(application) {
  const stage = askedByStage(application);
  return stage ? `Asked by ${stage}` : '';
}
