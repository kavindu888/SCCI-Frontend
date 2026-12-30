import { matchPath } from 'react-router-dom';

// The label registry: which routes appear in the breadcrumb trail and how each is labelled. Adding a page to the
// trail means adding a row here, not editing the pages.
//   root:  a top-level destination (sidebar / palette): the trail restarts from it
//   kind:  'static' uses `label`; the others resolve a live label (participant name, member no., ...) in Breadcrumbs.jsx
// Order matters: '/applications/new' must precede '/applications/:id'.
const REGISTRY = [
  { pattern: '/intake/new', kind: 'static', label: 'New Intake', root: true },
  { pattern: '/applications/new', kind: 'static', label: 'New Application', root: true },
  { pattern: '/participants', kind: 'static', label: 'Search Participants', root: true },
  { pattern: '/arrears', kind: 'static', label: 'Arrears Report', root: true },
  { pattern: '/wings/:wingType', kind: 'static', label: 'Wing Directory', root: true },
  /* ── Sections B through H temporarily commented out pending Executive / Senior Director Approval ── */
  /*
  { pattern: '/training-programmes', kind: 'static', label: 'Training Academy', root: true },
  { pattern: '/lobbying-activities', kind: 'static', label: 'Lobbying & Advocacy', root: true },
  { pattern: '/projects-and-events', kind: 'static', label: 'Projects & Events', root: true },
  { pattern: '/foreign-tours', kind: 'static', label: 'Foreign Missions', root: true },
  { pattern: '/consultation-assignments', kind: 'static', label: 'Consultations & Diagnostics', root: true },
  { pattern: '/job-bank', kind: 'static', label: 'Job Bank Service', root: true },
  */
  { pattern: '/services', kind: 'static', label: 'Services', root: true },
  { pattern: '/ratings', kind: 'static', label: 'Ratings', root: true },
  { pattern: '/chamber-roles', kind: 'static', label: 'Chamber Roles', root: true },
  { pattern: '/missing-details', kind: 'static', label: 'Missing details', root: true },
  { pattern: '/scale-businesses', kind: 'static', label: 'Businesses by scale', root: true },
  { pattern: '/admin/settings', kind: 'static', label: 'Admin Settings & Profile', root: true },
  { pattern: '/participants/:id', kind: 'participant' },
  { pattern: '/applications/:id', kind: 'application' },
  { pattern: '/members/:id', kind: 'member' },
];

// Returns { path, kind, label?, id?, root } for a pathname, or null for pages that are not part of the trail
// (the dashboard is the implicit first crumb).
export function resolveCrumb(pathname) {
  for (const entry of REGISTRY) {
    const match = matchPath({ path: entry.pattern, end: true }, pathname);
    if (match) {
      return { path: pathname, kind: entry.kind, label: entry.label, id: match.params.id, root: Boolean(entry.root) };
    }
  }
  return null;
}

export const participantCrumb = (id) => ({ path: `/participants/${id}`, kind: 'participant', id, root: false });

// Pure trail update used when the location changes.
export function nextTrail(trail, crumb) {
  if (!crumb) return trail;
  if (crumb.root) return [crumb];
  const at = trail.findIndex((c) => c.path === crumb.path);
  return at >= 0 ? trail.slice(0, at + 1) : [...trail, crumb];
}

// Shows the parent a page registered (e.g. an application's participant) just before the page's own crumb, unless
// the user already came through it.
export function withParents(trail, parents) {
  const seen = new Set();
  const result = [];
  for (const crumb of trail) {
    const parent = parents[crumb.path];
    // a parent already earlier in the trail (participant -> application -> member) must not appear twice
    if (parent && !seen.has(parent.path) && parent.path !== crumb.path) {
      result.push(parent);
      seen.add(parent.path);
    }
    if (!seen.has(crumb.path)) {
      result.push(crumb);
      seen.add(crumb.path);
    }
  }
  return result;
}
