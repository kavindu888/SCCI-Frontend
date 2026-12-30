import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import SidebarNav from '@/components/layout/SidebarNav';
import { PERMISSIONS } from '@/lib/permissions';
import { isAccountsPath, visibleSections } from '@/lib/sidebarNav';

vi.mock('@/hooks/useParticipants', () => ({ useParticipantList: ({ status }) => ({ data: { total: status === 'active' ? 12 : 3 } }) }));

const everything = () => true;

function Go({ to }) {
  const navigate = useNavigate();
  return <button type="button" onClick={() => navigate(to)}>go {to}</button>;
}

const show = (path = '/', { can = everything, isCollapsed = false, links = [] } = {}) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <aside>
        <SidebarNav can={can} isCollapsed={isCollapsed} />
      </aside>
      {links.map((to) => <Go key={to} to={to} />)}
    </MemoryRouter>,
  );

const applications = () => screen.getByRole('button', { name: 'Applications' });
const isOpen = () => applications().getAttribute('aria-expanded') === 'true';
const sections = () => screen.queryAllByTestId('nav-section').map((e) => e.textContent);

describe('sidebar sections', () => {
  it('lists everything in order for an administrator', () => {
    show();
    expect(sections()).toEqual(['Main', 'Membership', 'Chamber', 'Insights', 'Administration']);
    const labels = [...screen.getByTestId('sidebar-menu').querySelectorAll('a[aria-label], button[aria-controls]')].map((e) => e.getAttribute('aria-label') ?? e.textContent);
    expect(labels).toEqual(['Dashboard', 'New Intake', 'Applications', 'Services', 'Chamber Roles', 'Ratings', 'Businesses by scale', 'Admin Settings']);
    expect(within(screen.getByRole('navigation', { name: 'Settings' })).getByRole('link', { name: 'Admin Settings' })).toBeTruthy();
  });

  it('hides what a role may not open, and the header of an empty section', () => {
    const viewer = [PERMISSIONS.Participant.View];
    show('/', { can: (p) => viewer.includes(p) });
    expect(sections()).toEqual(['Main', 'Chamber']);
    expect(screen.queryByRole('button', { name: 'Applications' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Ratings' })).toBeNull();
    expect(screen.queryByRole('navigation', { name: 'Settings' })).toBeNull();
    expect(visibleSections(() => false).map((s) => s.id)).toEqual(['main']);
  });

  it('shows no headers when collapsed, and a tooltip on hover', () => {
    show('/', { isCollapsed: true });
    expect(sections()).toEqual([]);
    fireEvent.mouseEnter(screen.getByRole('link', { name: 'Ratings' }));
    expect(screen.getByRole('tooltip').textContent).toBe('Ratings');
  });
});

describe('Applications group', () => {
  it('knows which pages belong to it', () => {
    expect(['/participants', '/participants/abc'].every(isAccountsPath)).toBe(true);
    expect(['/', '/services', '/applications/1', '/participants-x', '/ratings'].some(isAccountsPath)).toBe(false);
  });

  it('is closed by default and opens and closes on click, by mouse, Enter and Space', async () => {
    const user = userEvent.setup();
    show('/');
    expect(isOpen()).toBe(false);
    expect(applications().getAttribute('aria-controls')).toBe('nav-accounts');
    expect(document.getElementById('nav-accounts').className).toContain('invisible');
    await user.click(applications());
    expect(isOpen()).toBe(true);
    expect(screen.getAllByTestId('nav-count').map((e) => e.textContent)).toEqual(['12', '3']);
    expect(applications().querySelector('svg.lucide-chevron-right').getAttribute('class')).toContain('rotate-90');
    await user.keyboard('{Enter}');
    expect(isOpen()).toBe(false);
    await user.keyboard(' ');
    expect(isOpen()).toBe(true);
  });

  it.each(['Dashboard', 'Services', 'Ratings', 'Admin Settings'])('closes when %s is clicked', async (other) => {
    const user = userEvent.setup();
    show('/services');
    await user.click(applications());
    await user.click(screen.getByRole('link', { name: other }));
    expect(isOpen()).toBe(false);
  });

  it('is open on a child page, with that child highlighted', () => {
    show('/participants?status=inactive');
    expect(isOpen()).toBe(true);
    expect(screen.getByRole('link', { name: /Deactivated Accounts/ }).className).toContain('font-semibold');
    expect(screen.getByRole('link', { name: /^Active Accounts/ }).className).not.toContain('font-semibold');
  });

  it('follows navigation from elsewhere: open on a child route, closed on any other', async () => {
    const user = userEvent.setup();
    show('/participants', { links: ['/ratings', '/participants/42', '/participants/42?tab=rating'] });
    expect(isOpen()).toBe(true);
    await user.click(screen.getByRole('button', { name: 'go /ratings' }));
    expect(isOpen()).toBe(false);
    await user.click(screen.getByRole('button', { name: 'go /participants/42' }));
    expect(isOpen()).toBe(true);
    await user.click(applications()); // closed by the user: a tab change on the same page leaves it closed
    await user.click(screen.getByRole('button', { name: 'go /participants/42?tab=rating' }));
    expect(isOpen()).toBe(false);
  });

  it('keeps a flyout with both lists when the sidebar is collapsed', async () => {
    const user = userEvent.setup();
    show('/', { isCollapsed: true });
    await user.hover(applications());
    expect(screen.getByRole('link', { name: /Deactivated Accounts/ })).toBeTruthy();
  });
});
