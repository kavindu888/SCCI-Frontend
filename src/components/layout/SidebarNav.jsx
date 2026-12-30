import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChartColumn, ChevronRight, FolderKanban, Handshake, Landmark, LayoutDashboard, Settings, Star, UserPlus } from 'lucide-react';
import { useParticipantList } from '@/hooks/useParticipants';
import { isAccountsPath, visibleSections } from '@/lib/sidebarNav';
import { cn } from '@/lib/utils';

const ICONS = {
  '/': LayoutDashboard,
  '/intake/new': UserPlus,
  '/services': Handshake,
  '/chamber-roles': Landmark,
  '/ratings': Star,
  '/scale-businesses': ChartColumn,
  '/admin/settings': Settings,
};

const navBase =
  'group relative flex items-center rounded-lg text-sm transition-all duration-200 select-none outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-[#2563EB]';
const navIdle =
  'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/[0.05]';
const navActive =
  'text-[#1B3E9C] dark:text-white bg-[#2563EB]/[0.09] dark:bg-[#2563EB]/[0.22] font-semibold';

// Blue edge bar on the left of the active item (as on the design boards)
const navEdge =
  "before:content-[''] before:absolute before:-left-0 before:top-0 before:bottom-0 before:w-[3px] before:rounded-r before:bg-[#2563EB]";

function NavIcon({ icon: Icon, active }) {
  return (
    <span
      className={cn(
        'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors',
        active
          ? 'bg-[#2563EB] text-white'
          : 'text-slate-500 dark:text-slate-400 group-hover:text-[#2563EB] dark:group-hover:text-white'
      )}
    >
      <Icon className="h-[18px] w-[18px]" />
    </span>
  );
}

/**
 * Where a box beside a collapsed item goes. The menu scrolls, which would clip an absolute box, so it is fixed:
 * the sidebar is transformed, so "fixed" is measured from the sidebar itself.
 */
function beside(el) {
  const r = el.getBoundingClientRect();
  const a = el.closest('aside')?.getBoundingClientRect() ?? { top: 0, left: 0 };
  return { top: r.top - a.top, left: r.right - a.left };
}

function useBeside() {
  const [at, setAt] = useState(null);
  const show = (e) => setAt(beside(e.currentTarget));
  return { at, hide: () => setAt(null), handlers: { onMouseEnter: show, onMouseLeave: () => setAt(null), onFocus: show, onBlur: () => setAt(null) } };
}

function Tooltip({ at, children }) {
  if (!at) return null;
  return (
    <span
      role="tooltip"
      style={{ top: at.top + 8, left: at.left + 14 }}
      className="fixed z-50 whitespace-nowrap rounded-lg border border-slate-700/60 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-xl pointer-events-none"
    >
      {children}
    </span>
  );
}

function SideNavItem({ to, label, icon, end, onClick, isCollapsed }) {
  const location = useLocation();
  const tip = useBeside();
  const isSelected = location.pathname === to;

  if (isCollapsed) {
    return (
      <div className="flex justify-center py-0.5">
        <NavLink to={to} end={end} onClick={onClick} aria-label={label} {...tip.handlers}
          className={cn(navBase, 'h-11 w-11 justify-center', isSelected ? navActive : navIdle)}>
          <NavIcon icon={icon} active={isSelected} />
        </NavLink>
        <Tooltip at={tip.at}>{label}</Tooltip>
      </div>
    );
  }

  return (
    <NavLink to={to} end={end} onClick={onClick} aria-label={label}
      className={cn(navBase, 'gap-3 mr-3 pl-3 pr-2 py-1.5 font-medium', isSelected ? cn(navActive, navEdge) : navIdle)}>
      <NavIcon icon={icon} active={isSelected} />
      <span className="relative z-10 truncate">{label}</span>
    </NavLink>
  );
}

function CountBadge({ value, selected }) {
  return (
    <span
      data-testid="nav-count"
      className={cn(
        'ml-auto min-w-[1.75rem] rounded-full px-2 py-0.5 text-center text-[11px] font-bold tabular-nums',
        selected
          ? 'bg-[#1B3E9C] text-white dark:bg-[#2563EB]'
          : 'bg-slate-900/[0.07] text-slate-600 dark:bg-white/[0.08] dark:text-slate-300'
      )}
    >
      {value ?? '–'}
    </span>
  );
}

// "Applications" with Active Accounts [count] / Deactivated Accounts [count]. Closed unless one of those pages is open or
// the user opens it. The counts come from the same participants list call the pages use (page size 1, total only).
function AccountsGroup({ label, open, onToggle, onNavigate, isCollapsed }) {
  const { pathname, search } = useLocation();
  const onAccounts = isAccountsPath(pathname);
  const isDeactivated = onAccounts && search.includes('status=inactive');
  const isActive = onAccounts && !isDeactivated;

  const activeCount = useParticipantList({ page: 1, pageSize: 1, status: 'active' }).data?.total;
  const inactiveCount = useParticipantList({ page: 1, pageSize: 1, status: 'inactive' }).data?.total;

  const [flyout, setFlyout] = useState(null);

  const subLink = (to, text, selected, count, dot, extra = {}) => (
    <NavLink
      to={to}
      {...extra}
      onClick={() => {
        setFlyout(null);
        onNavigate?.();
      }}
      className={() =>
        cn(
          'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] transition-all select-none',
          selected
            ? 'bg-white/70 dark:bg-white/[0.05] ring-1 ring-[#2563EB]/40 text-[#1B3E9C] dark:text-white font-semibold'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-white/[0.04]'
        )
      }
    >
      <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', dot)} />
      <span className="leading-tight">{text}</span>
      <CountBadge value={count} selected={selected} />
    </NavLink>
  );

  const links = (
    <>
      {subLink('/participants', 'Active Accounts', isActive, activeCount, 'bg-[#2F9E44]', { end: true })}
      {subLink('/participants?status=inactive', 'Deactivated Accounts', isDeactivated, inactiveCount, 'bg-slate-400 dark:bg-slate-500')}
    </>
  );

  if (isCollapsed) {
    return (
      <div className="flex justify-center py-0.5" onMouseLeave={() => setFlyout(null)}>
        <button
          type="button"
          onMouseEnter={(e) => setFlyout(beside(e.currentTarget))}
          onClick={(e) => setFlyout(flyout ? null : beside(e.currentTarget))}
          className={cn(navBase, 'h-11 w-11 justify-center', onAccounts ? navActive : navIdle)}
          aria-label={label}
          aria-expanded={Boolean(flyout)}
        >
          <NavIcon icon={FolderKanban} active={onAccounts} />
        </button>
        {flyout && (
          <div style={flyout} className="fixed z-50 pl-3">
            <div className="w-60 space-y-1 rounded-xl border border-[color:var(--glass-border)] bg-card p-2 shadow-xl">
              <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</div>
              {links}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mr-3">
      <button
        type="button"
        onClick={onToggle}
        className={cn(navBase, 'w-full gap-3 pl-3 pr-2 py-1.5 font-medium', onAccounts && !open ? cn(navActive, navEdge) : navIdle)}
        aria-expanded={open}
        aria-controls="nav-accounts"
      >
        <NavIcon icon={FolderKanban} active={onAccounts} />
        <span className="relative z-10 truncate flex-1 text-left">{label}</span>
        <ChevronRight
          aria-hidden="true"
          className={cn('h-4 w-4 text-slate-400 transition-transform duration-200 motion-reduce:transition-none', open && 'rotate-90')}
        />
      </button>
      {/* Height and opacity animate (0 -> 1 row); "invisible" also takes the closed links out of the tab order. */}
      <div
        id="nav-accounts"
        data-testid="nav-accounts"
        data-open={open ? 'true' : 'false'}
        className={cn(
          'grid transition-[grid-template-rows,opacity,visibility] duration-200 ease-out motion-reduce:transition-none',
          open ? 'visible grid-rows-[1fr] opacity-100' : 'invisible grid-rows-[0fr] opacity-0'
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="ml-7 mt-1 space-y-1 border-l border-[#2563EB]/35 py-px pl-3 pr-px dark:border-[#2563EB]/40">{links}</div>
        </div>
      </div>
    </div>
  );
}

/** The whole menu, top to bottom in sections. Only the user card below it is pinned to the bottom of the sidebar. */
export default function SidebarNav({ can, isCollapsed, onNavigate }) {
  const { pathname, search } = useLocation();
  const onAccounts = isAccountsPath(pathname);
  // Every change of page decides again: open on an accounts page, closed anywhere else. (A change of tab on the same
  // page is not a new page.) Adjusted while rendering, so the old state is never shown for a frame.
  const page = `${pathname}|${search.includes('status=inactive')}`;
  const [state, setState] = useState({ page, open: onAccounts });
  if (state.page !== page) setState({ page, open: onAccounts });
  const { open } = state;
  const setOpen = (value) => setState({ page, open: value });

  const clickedOther = () => {
    setOpen(false);
    onNavigate?.();
  };

  const section = (s) => (
    <div key={s.id} role="group" aria-label={s.label} className="space-y-1">
      {!isCollapsed && (
        <p aria-hidden="true" data-testid="nav-section" className="px-4 pt-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
          {s.label}
        </p>
      )}
      {s.items.map((item) =>
        item.group ? (
          <AccountsGroup key={item.group} label={item.label} open={open} onToggle={() => setOpen(!open)} onNavigate={onNavigate} isCollapsed={isCollapsed} />
        ) : (
          <SideNavItem key={item.to} to={item.to} label={item.label} end={item.end} icon={ICONS[item.to]} onClick={clickedOther} isCollapsed={isCollapsed} />
        )
      )}
    </div>
  );

  const sections = visibleSections(can);
  const admin = sections.filter((s) => s.id === 'administration');

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden pb-2" data-testid="sidebar-menu">
      <nav className="space-y-1" aria-label="Main">
        {sections.filter((s) => s.id !== 'administration').map(section)}
      </nav>
      {admin.length > 0 && (
        <nav className="mt-3 border-t border-[color:var(--glass-border)] pt-1" aria-label="Settings">
          {admin.map(section)}
        </nav>
      )}
    </div>
  );
}
