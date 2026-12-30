// The sidebar menu: its sections, what each role sees, and which pages keep the "Applications" group open.
// No React here so the rules can be tested on their own. Icons are chosen in components/layout/SidebarNav.jsx.
import { PERMISSIONS } from './permissions';

export const NAV_SECTIONS = [
  { id: 'main', label: 'Main', items: [
    { to: '/', label: 'Dashboard', end: true },
    { to: '/intake/new', label: 'New Intake', permission: PERMISSIONS.Participant.Register },
  ] },
  { id: 'membership', label: 'Membership', items: [
    { group: 'accounts', label: 'Applications', permission: PERMISSIONS.Participant.Search },
  ] },
  { id: 'chamber', label: 'Chamber', items: [
    { to: '/services', label: 'Services', permission: PERMISSIONS.Participant.View },
    { to: '/chamber-roles', label: 'Chamber Roles', permission: PERMISSIONS.ChamberRole.View },
    { to: '/ratings', label: 'Ratings', permission: PERMISSIONS.Rating.Manage },
  ] },
  { id: 'insights', label: 'Insights', items: [
    { to: '/scale-businesses', label: 'Businesses by scale', permission: PERMISSIONS.Admin.Settings },
  ] },
  { id: 'administration', label: 'Administration', items: [
    { to: '/admin/settings', label: 'Admin Settings', permission: PERMISSIONS.Admin.Settings },
  ] },
];

/** The sections a user sees: items they may not open are left out, and so is a section with nothing in it. */
export const visibleSections = (can) =>
  NAV_SECTIONS
    .map((s) => ({ ...s, items: s.items.filter((i) => !i.permission || can(i.permission)) }))
    .filter((s) => s.items.length > 0);

/** The Active / Deactivated Accounts lists and the account pages opened from them. */
export const isAccountsPath = (pathname) => pathname === '/participants' || pathname.startsWith('/participants/');
