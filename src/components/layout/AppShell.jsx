import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { motion, LayoutGroup } from 'framer-motion';
import {
  Award,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Command,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Globe,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Shield,
  Stethoscope,
  Sun,
  TriangleAlert,
  User,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useTheme } from '@/hooks/useTheme';
import { logout, setStoredAvatar, getToken } from '@/lib/auth';
import { getCurrentUser } from '@/api/auth.api';
import { PERMISSIONS } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import Breadcrumbs from './Breadcrumbs';
import { TrailProvider } from './BreadcrumbTrail';
import CommandPalette from './CommandPalette';

// ─── Professional Corporate Role & Avatar Configuration ─────────────────────
function getRoleAvatarConfig(role) {
  let r = '';
  if (Array.isArray(role)) {
    r = role.join(' ').toLowerCase();
  } else if (typeof role === 'string') {
    r = role.toLowerCase();
  } else if (role) {
    r = String(role).toLowerCase();
  }
  if (r.includes('admin') || r.includes('super')) {
    return {
      gradient: 'from-[#0f2852] via-[#1e3a8a] to-[#2563eb]',
      ring: 'ring-blue-500/40 dark:ring-blue-400/50',
      badgeBg: 'bg-blue-900/90 text-blue-200 border-blue-700/60',
      roleIcon: Shield,
      roleDisplay: 'System Administrator',
      emblemColor: 'text-amber-400',
    };
  }
  if (r.includes('exec') || r.includes('director') || r.includes('president') || r.includes('secretar')) {
    return {
      gradient: 'from-[#1e1b4b] via-[#312e81] to-[#4338ca]',
      ring: 'ring-indigo-500/40 dark:ring-indigo-400/50',
      badgeBg: 'bg-indigo-900/90 text-indigo-200 border-indigo-700/60',
      roleIcon: Award,
      roleDisplay: 'Chamber Executive',
      emblemColor: 'text-indigo-300',
    };
  }
  if (r.includes('finance') || r.includes('account')) {
    return {
      gradient: 'from-[#064e3b] via-[#047857] to-[#059669]',
      ring: 'ring-emerald-500/40 dark:ring-emerald-400/50',
      badgeBg: 'bg-emerald-900/90 text-emerald-200 border-emerald-700/60',
      roleIcon: CheckCircle2,
      roleDisplay: 'Finance & Compliance',
      emblemColor: 'text-emerald-300',
    };
  }
  return {
    gradient: 'from-[#0f172a] via-[#1e293b] to-[#334155]',
    ring: 'ring-slate-500/40 dark:ring-slate-400/50',
    badgeBg: 'bg-slate-800 text-slate-200 border-slate-700/60',
    roleIcon: User,
    roleDisplay: 'Chamber Officer',
    emblemColor: 'text-slate-300',
  };
}

function getInitials(name = '') {
  if (!name) return 'SC';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// ─── Shell Canvas & Interior Theme Sync ────────────────────────────────────────
function useShellCanvas() {
  const { theme } = useTheme();
  useEffect(() => {
    document.body.classList.add('shell-canvas');
    document.body.classList.remove('glass-canvas');
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }
  }, [theme]);
}

// ─── Nav items with explicit icons & names ────────────────────────────────────
const TOP_NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/intake/new', label: 'New Intake', icon: UserPlus, permission: PERMISSIONS.Participant.Register },
];

const BOTTOM_NAV_ITEMS = [
  { to: '/admin/settings', label: 'Admin Settings', icon: Settings, permission: PERMISSIONS.Admin.Settings },
];

// ─── Sidebar Logo — Official SCCI Brand, Adaptive Light/Dark ──────────────────
function SCCILogo({ isCollapsed }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  /* ── COLLAPSED: Official 3D Ribbon S-Icon Tile (from brand sheet) ───────── */
  if (isCollapsed) {
    return (
      <div className="flex items-center justify-center p-0.5 transition-all duration-300">
        <img
          src={isDark ? '/scci-icon-dark.png' : '/scci-icon-light.png'}
          alt="SCCI"
          className="h-10 w-10 object-contain transition-transform duration-200 hover:scale-105"
        />
      </div>
    );
  }

  /* ── EXPANDED: Official Full Logo — Clean, Centered & Unboxed ─────────── */
  return (
    <div className="flex items-center justify-center flex-1 min-w-0 transition-all duration-300">
      <img
        src={isDark ? '/scci-full-dark.png' : '/scci-full-light.png'}
        alt="SCCI – Sabaragamuwa Chamber of Commerce & Industry"
        className="h-14 sm:h-16 w-auto max-w-[210px] object-contain transition-all duration-300 drop-shadow-xs"
      />
    </div>
  );
}

// ─── Vertical Nav Link with Gliding Floating Pill & Aligned Icons ─────────────
function SideNavItem({ to, label, icon: Icon, end, onClick, isCollapsed }) {
  const location = useLocation();
  const currentFull = location.pathname + location.search;
  const isSelected = to.includes('?')
    ? currentFull === to
    : location.pathname === to && !location.search.includes('status=inactive');

  // Collapsed Mode: Pixel-perfect 40x40px Icon Tile aligned on vertical center axis
  if (isCollapsed) {
    return (
      <div className="flex justify-center py-1">
        <NavLink
          to={to}
          end={end}
          onClick={onClick}
          aria-label={label}
          className={cn(
            'group relative flex h-10 w-10 items-center justify-center rounded-xl text-sm font-medium transition-all duration-200 select-none outline-none cursor-pointer',
            isSelected
              ? 'text-blue-600 dark:text-sky-400 bg-blue-50/80 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800/80 shadow-xs'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/60 dark:hover:bg-slate-800/40'
          )}
        >
          {isSelected && (
            <div className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r bg-blue-600 dark:bg-sky-400" />
          )}
          <Icon className="h-5 w-5 shrink-0" />

          {/* Floating Tooltip Pill when Collapsed */}
          <div className="absolute left-full ml-3.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white dark:bg-slate-800 text-xs font-semibold whitespace-nowrap shadow-xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 border border-slate-700/60 font-roboto">
            {label}
          </div>
        </NavLink>
      </div>
    );
  }

  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      aria-label={label}
      className={() =>
        cn(
          'group relative flex items-center rounded-xl text-sm font-medium transition-all duration-200 select-none outline-none gap-3.5 mx-2.5 px-3 py-2',
          isSelected
            ? 'text-slate-900 dark:text-white'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/50 dark:hover:bg-slate-800/30'
        )
      }
    >
      {() => (
        <>
          {/* Gliding Neutral Corporate Pill with Subtle Accent */}
          {isSelected && (
            <motion.div
              layoutId="activeGlidingPill"
              className="absolute inset-0 rounded-xl bg-slate-100 dark:bg-[#151926] border border-slate-200 dark:border-slate-800 pointer-events-none"
              transition={{
                type: 'spring',
                stiffness: 380,
                damping: 30,
                mass: 0.8,
              }}
            >
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r bg-blue-600 dark:bg-sky-400" />
            </motion.div>
          )}

          {/* Dedicated Icon Badge Effect */}
          <div className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center">
            {isSelected && (
              <motion.div
                layoutId="activeIconBadge"
                className="absolute inset-0 rounded-xl bg-white dark:bg-[#1b2030] border border-slate-200 dark:border-slate-700/80 shadow-xs pointer-events-none"
                transition={{
                  type: 'spring',
                  stiffness: 380,
                  damping: 30,
                  mass: 0.8,
                }}
              />
            )}
            <Icon
              className={cn(
                'relative z-10 h-5 w-5 shrink-0 transition-colors duration-200',
                isSelected
                  ? 'text-blue-600 dark:text-sky-400 font-bold'
                  : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white'
              )}
            />
          </div>

          {/* Clear text label when expanded */}
          <span
            className={cn(
              'relative z-10 truncate tracking-wide text-sm font-roboto transition-all duration-200',
              isSelected
                ? 'font-bold text-slate-900 dark:text-white'
                : 'font-medium text-slate-700 dark:text-slate-300/90 group-hover:text-slate-900 dark:group-hover:text-white'
            )}
          >
            {label}
          </span>
        </>
      )}
    </NavLink>
  );
}

// ─── Applications Accordion / Dropdown Nav Item ───────────────────────────────
function ApplicationsNavDropdown({ isCollapsed, onClose }) {
  const location = useLocation();
  const currentPath = location.pathname;
  const currentSearch = location.search;

  // Determine if any application/participant route is active
  const isParticipantsRoute = currentPath === '/participants' || currentPath.startsWith('/participants/');
  const isApplicationsRoute = currentPath.startsWith('/applications');
  const isDeactivated = isParticipantsRoute && currentSearch.includes('status=inactive');
  const isActiveAccounts = (isParticipantsRoute && !currentSearch.includes('status=inactive'));
  const isAnyChildActive = isParticipantsRoute || isApplicationsRoute;

  // Auto-expand when navigating into any participant/application page
  const [isOpen, setIsOpen] = useState(true);
  const [flyoutOpen, setFlyoutOpen] = useState(false);

  useEffect(() => {
    if (isAnyChildActive) {
      setIsOpen(true);
    }
  }, [isAnyChildActive]);

  // Collapsed Mode: Clean 40x40px Icon centered with hover/click flyout menu
  if (isCollapsed) {
    return (
      <div
        className="relative group flex justify-center py-1"
        onMouseEnter={() => setFlyoutOpen(true)}
        onMouseLeave={() => setFlyoutOpen(false)}
      >
        <button
          type="button"
          onClick={() => setFlyoutOpen((prev) => !prev)}
          className={cn(
            'relative flex h-10 w-10 items-center justify-center rounded-xl text-sm font-medium transition-all duration-200 outline-none select-none cursor-pointer',
            isAnyChildActive
              ? 'text-blue-600 dark:text-sky-400 bg-blue-50/80 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800/80 shadow-xs'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/60 dark:hover:bg-slate-800/40'
          )}
          aria-label="Applications"
          title="Applications"
        >
          {isAnyChildActive && (
            <div className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r bg-blue-600 dark:bg-sky-400" />
          )}
          <FolderKanban className="h-5 w-5 shrink-0" />
        </button>

        {/* Floating popover in collapsed mode */}
        {flyoutOpen && (
          <div className="absolute left-full top-0 ml-3.5 w-52 rounded-xl bg-white dark:bg-[#121520] border border-slate-200 dark:border-slate-800 shadow-xl p-2 z-50 space-y-1 animate-in fade-in duration-150">
            <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Applications
            </div>
            <NavLink
              to="/participants"
              end
              onClick={() => {
                setFlyoutOpen(false);
                onClose?.();
              }}
              className={() =>
                cn(
                  'flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
                  isActiveAccounts
                    ? 'text-blue-600 dark:text-sky-400 bg-blue-50 dark:bg-blue-950/40 font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                )
              }
            >
              <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
              <span>Active Accounts</span>
            </NavLink>
            <NavLink
              to="/participants?status=inactive"
              onClick={() => {
                setFlyoutOpen(false);
                onClose?.();
              }}
              className={() =>
                cn(
                  'flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
                  isDeactivated
                    ? 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                )
              }
            >
              <span className="h-2 w-2 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0" />
              <span>Deactivated Accounts</span>
            </NavLink>
          </div>
        )}
      </div>
    );
  }

  // Expanded Mode: Accordion with animated Chevron & Indented sub-items
  return (
    <div className="mx-2.5 space-y-1">
      {/* Main Accordion Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          'group relative flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200 select-none outline-none cursor-pointer',
          isAnyChildActive
            ? 'text-slate-900 dark:text-white bg-slate-100/70 dark:bg-[#151926] border border-slate-200/80 dark:border-slate-800'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/50 dark:hover:bg-slate-800/30'
        )}
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-3.5">
          <div className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center">
            {isAnyChildActive && (
              <div className="absolute inset-0 rounded-xl bg-white dark:bg-[#1b2030] border border-slate-200 dark:border-slate-700/80 shadow-xs pointer-events-none" />
            )}
            <FolderKanban
              className={cn(
                'relative z-10 h-5 w-5 shrink-0 transition-colors duration-200',
                isAnyChildActive
                  ? 'text-blue-600 dark:text-sky-400 font-bold'
                  : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white'
              )}
            />
          </div>
          <span
            className={cn(
              'relative z-10 truncate tracking-wide text-sm font-roboto transition-all duration-200',
              isAnyChildActive
                ? 'font-bold text-slate-900 dark:text-white'
                : 'font-medium text-slate-700 dark:text-slate-300/90 group-hover:text-slate-900 dark:group-hover:text-white'
            )}
          >
            Applications
          </span>
        </div>

        {/* Chevron animated icon */}
        <div className="text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-transform duration-200">
          {isOpen ? (
            <ChevronDown className="h-4 w-4 stroke-[2.5]" />
          ) : (
            <ChevronRight className="h-4 w-4 stroke-[2.5]" />
          )}
        </div>
      </button>

      {/* Expandable sub-items with smooth styling */}
      {isOpen && (
        <div className="ml-5 pl-3.5 border-l-2 border-slate-200 dark:border-slate-800 space-y-1 pt-1 pb-0.5 animate-in fade-in slide-in-from-top-1 duration-150">
          {/* 1. Active Accounts */}
          <NavLink
            to="/participants"
            end
            onClick={onClose}
            className={() =>
              cn(
                'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all select-none',
                isActiveAccounts
                  ? 'text-blue-600 dark:text-sky-400 bg-blue-50/90 dark:bg-blue-950/40 font-semibold shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100/60 dark:hover:bg-slate-800/40'
              )
            }
          >
            <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', isActiveAccounts ? 'bg-emerald-500 ring-2 ring-emerald-200 dark:ring-emerald-900' : 'bg-emerald-500/70')} />
            <span className="truncate">Active Accounts</span>
          </NavLink>

          {/* 2. Deactivated Accounts */}
          <NavLink
            to="/participants?status=inactive"
            onClick={onClose}
            className={() =>
              cn(
                'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all select-none',
                isDeactivated
                  ? 'text-rose-600 dark:text-rose-400 bg-rose-50/90 dark:bg-rose-950/40 font-semibold shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100/60 dark:hover:bg-slate-800/40'
              )
            }
          >
            <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', isDeactivated ? 'bg-rose-500 ring-2 ring-rose-200 dark:ring-rose-900' : 'bg-slate-400 dark:bg-slate-500')} />
            <span className="truncate">Deactivated Accounts</span>
          </NavLink>
        </div>
      )}
    </div>
  );
}

// ─── Floating Vertical Glass Sidebar with Collapse/Expand ────────────────────
function GlassSidebar({ visible, onClose, setPaletteOpen, isCollapsed, onToggleCollapse }) {
  const { user, can } = useCurrentUser();

  const topNav = TOP_NAV_ITEMS.filter((item) => !item.permission || can(item.permission));
  const bottomNav = BOTTOM_NAV_ITEMS.filter((item) => !item.permission || can(item.permission));

  return (
    <>
      {/* Mobile backdrop */}
      {visible && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Modern floating frosted vertical sidebar */}
      <aside
        className={cn(
          'fixed z-40 flex flex-col',
          'bg-white dark:bg-[#0c0e15] border border-slate-200 dark:border-slate-800 shadow-sm md:shadow-md',
          'transition-all duration-300 ease-in-out',
          // Desktop: floating vertical dock with collapse support
          isCollapsed
            ? 'md:left-3 md:top-4 md:bottom-4 md:w-20 md:rounded-2xl md:translate-x-0'
            : 'md:left-4 md:top-4 md:bottom-4 md:w-64 md:rounded-2xl md:translate-x-0',
          // Mobile: slide-in drawer (always full width)
          'top-0 bottom-0 left-0 w-72 rounded-r-2xl md:rounded-2xl',
          visible ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
        aria-label="Sidebar navigation"
      >
        {/* Desktop Collapse / Expand Edge Pill Button — Floating outside on the sidebar border */}
        <button
          onClick={onToggleCollapse}
          type="button"
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={isCollapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'}
          className="hidden md:flex absolute -right-3 top-7 z-50 items-center justify-center h-6 w-6 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121520] text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white shadow-md hover:shadow-lg hover:scale-110 dark:shadow-[0_0_12px_rgba(56,189,248,0.3)] transition-all cursor-pointer"
        >
          {isCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </button>

        {/* Brand header with Logo Only (Zero clutter) */}
        <div
          className={cn(
            'relative border-b border-slate-200/60 dark:border-slate-800 transition-all duration-300',
            isCollapsed
              ? 'flex items-center justify-center py-4 px-2'
              : 'flex items-center justify-center px-4 py-4 pt-4 pb-3.5'
          )}
        >
          <SCCILogo isCollapsed={isCollapsed} />
        </div>

        {/* Mobile close button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-50 md:hidden text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors p-1"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Quick Find Button */}
        <div className={cn('pt-3 pb-1 transition-all', isCollapsed ? 'flex justify-center px-0' : 'px-3.5')}>
          {isCollapsed ? (
            <button
              onClick={() => {
                setPaletteOpen(true);
                onClose?.();
              }}
              aria-label="Quick find (Ctrl+K)"
              title="Quick find (Ctrl+K)"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 border border-slate-200/60 dark:border-slate-800/60 bg-slate-100/60 dark:bg-slate-800/30 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 hover:text-slate-900 dark:hover:text-slate-100 transition-all shadow-xs group cursor-pointer"
            >
              <Search className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-slate-900 dark:group-hover:text-white" />
            </button>
          ) : (
            <button
              onClick={() => {
                setPaletteOpen(true);
                onClose?.();
              }}
              aria-label="Quick find (Ctrl+K)"
              className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-400 border border-slate-200/50 dark:border-slate-800/40 bg-slate-100/60 dark:bg-slate-800/30 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 hover:text-slate-900 dark:hover:text-slate-100 hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200 group shadow-xs font-roboto cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 shrink-0 text-slate-500 group-hover:text-slate-900 dark:group-hover:text-white transition-colors" />
              <span className="flex-1 text-left truncate font-medium">Quick find</span>
              <kbd className="hidden sm:inline-flex items-center text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200/60 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 font-medium">
                Ctrl+K
              </kbd>
            </button>
          )}
        </div>

        {/* Nav Links with Gliding Pills */}
        <LayoutGroup id="sidebar-gliding-dock">
          <nav className="flex-1 overflow-y-auto overflow-x-hidden py-2 space-y-1" aria-label="Main">
            {topNav.map(({ to, label, icon, end }) => (
              <SideNavItem
                key={to}
                to={to}
                label={label}
                icon={icon}
                end={end}
                onClick={onClose}
                isCollapsed={isCollapsed}
              />
            ))}

            {/* Applications Accordion / Dropdown */}
            {can(PERMISSIONS.Participant.Search) && (
              <ApplicationsNavDropdown isCollapsed={isCollapsed} onClose={onClose} />
            )}

            {bottomNav.map(({ to, label, icon, end }) => (
              <SideNavItem
                key={to}
                to={to}
                label={label}
                icon={icon}
                end={end}
                onClick={onClose}
                isCollapsed={isCollapsed}
              />
            ))}
          </nav>
        </LayoutGroup>

        {/* User Card */}
        {user?.name && (() => {
          const avatarCfg = getRoleAvatarConfig(user.role);
          const RoleIcon = avatarCfg.roleIcon;
          const initials = getInitials(user.name);
          const displayRole = Array.isArray(user.role)
            ? user.role[0]
            : (typeof user.role === 'string' && user.role.trim() ? user.role : 'Enterprise Staff');

          // Collapsed Mode: Clean centered 40x40px avatar with zero bulky margins
          if (isCollapsed) {
            return (
              <div className="border-t border-slate-200/80 dark:border-slate-800/80 py-2.5 flex justify-center">
                <div className="relative group cursor-pointer" title={`${user.name} (${displayRole})`}>
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className={cn('h-10 w-10 rounded-xl object-cover ring-2 shadow-xs', avatarCfg.ring)}
                    />
                  ) : (
                    <div
                      className={cn(
                        'h-10 w-10 rounded-xl bg-gradient-to-br text-white font-black text-xs font-mono tracking-wider flex items-center justify-center shrink-0 shadow-sm ring-1 ring-white/20 transition-transform duration-200 group-hover:scale-105',
                        avatarCfg.gradient,
                        avatarCfg.ring
                      )}
                    >
                      <span className="drop-shadow-xs">{initials}</span>
                    </div>
                  )}

                  {/* Micro Role Emblem Pill at bottom right corner */}
                  <span
                    className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 border border-slate-700 shadow-xs"
                    title={avatarCfg.roleDisplay}
                  >
                    <RoleIcon className={cn('h-2.5 w-2.5', avatarCfg.emblemColor)} />
                  </span>

                  {/* Floating tooltip when collapsed */}
                  <div className="absolute left-full ml-3.5 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-lg bg-slate-900 text-white dark:bg-slate-800 text-xs font-semibold whitespace-nowrap shadow-xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 border border-slate-700/60 font-roboto">
                    <p className="font-bold">{user.name}</p>
                    <p className="text-[10px] text-slate-400">{displayRole}</p>
                  </div>
                </div>
                {/* Keep accessible text node in DOM even when collapsed for test queries */}
                <span data-testid="current-user" className="sr-only">
                  {user.name}
                </span>
              </div>
            );
          }

          // Expanded Mode: Full Card
          return (
            <div className="border-t border-slate-200/80 dark:border-slate-800/80 p-3">
              <div
                className="group flex items-center rounded-2xl bg-white dark:bg-[#111422] border border-slate-200/80 dark:border-slate-800 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm gap-3 px-3 py-2.5"
                title={`${user.name} (${displayRole})`}
              >
                {/* Executive Corporate Avatar with Dual Initials & Micro Role Shield */}
                <div className="relative shrink-0">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className={cn('h-9 w-9 rounded-xl object-cover ring-2 shadow-xs', avatarCfg.ring)}
                    />
                  ) : (
                    <div
                      className={cn(
                        'h-9 w-9 rounded-xl bg-gradient-to-br text-white font-black text-xs font-mono tracking-wider flex items-center justify-center shrink-0 shadow-sm ring-1 ring-white/20 transition-transform duration-200 group-hover:scale-105',
                        avatarCfg.gradient,
                        avatarCfg.ring
                      )}
                    >
                      <span className="drop-shadow-xs">{initials}</span>
                    </div>
                  )}

                  {/* Micro Role Emblem Pill at bottom right corner */}
                  <span
                    className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 border border-slate-700 shadow-xs"
                    title={avatarCfg.roleDisplay}
                  >
                    <RoleIcon className={cn('h-2.5 w-2.5', avatarCfg.emblemColor)} />
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <p data-testid="current-user" className="text-xs font-bold font-roboto text-slate-900 dark:text-white truncate leading-tight">
                    {user.name}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate uppercase tracking-wider font-roboto">
                      {displayRole}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </aside>
    </>
  );
}

// ─── Top Header Bar (Unified Desktop & Mobile Header with Dark Mode & Logout) ─
function TopHeaderBar({ onOpenSidebar, setPaletteOpen }) {
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleLogout = () => {
    logout();
    queryClient.clear();
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between px-4 sm:px-6 md:px-8 border-b border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-[#0c0e15]/95 backdrop-blur-md transition-colors">
      {/* Left: Mobile Toggle & ERP Label */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenSidebar}
          className="md:hidden text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors p-1 cursor-pointer"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 md:hidden">
          <span className="text-sm font-bold text-slate-900 dark:text-white tracking-wide font-roboto">SCCI</span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold">ERP</span>
        </div>
      </div>

      {/* Right Header Bar: Theme Toggle & Logout Controls for maximum accessibility */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Mobile quick-find icon */}
        <button
          onClick={() => setPaletteOpen(true)}
          className="md:hidden flex items-center justify-center h-8 w-8 rounded-lg border border-slate-200/50 dark:border-slate-800/50 bg-slate-100/60 dark:bg-slate-800/30 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all"
          aria-label="Quick find"
        >
          <Search className="h-4 w-4 text-slate-600 dark:text-slate-400" />
        </button>

        {/* Dark / Light Mode Toggle Button */}
        <button
          onClick={toggleTheme}
          type="button"
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold border border-slate-200/60 dark:border-slate-800/60 bg-slate-100/70 dark:bg-[#121520] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800/80 dark:shadow-[0_0_12px_rgba(56,189,248,0.2)] dark:hover:shadow-[0_0_16px_rgba(56,189,248,0.35)] transition-all font-roboto cursor-pointer shadow-xs"
        >
          {isDark ? (
            <>
              <Sun className="h-4 w-4 text-amber-400 shrink-0" />
              <span className="hidden sm:inline">Light Mode</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4 text-slate-700 shrink-0" />
              <span className="hidden sm:inline">Dark Mode</span>
            </>
          )}
        </button>

        {/* Log Out Button */}
        <button
          onClick={handleLogout}
          type="button"
          aria-label="Log out"
          title="Log out"
          className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 bg-slate-100/70 dark:bg-[#121520] hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200/60 dark:border-slate-800/60 hover:border-rose-200 dark:hover:border-rose-900/50 transition-all font-roboto cursor-pointer shadow-xs"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
          <span className="hidden sm:inline">Log out</span>
        </button>
      </div>
    </header>
  );
}

// ─── Main App Shell ───────────────────────────────────────────────────────────
export default function AppShell() {
  useShellCanvas();
  const { toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem('scci_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('scci_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  // Sync avatar and profile from backend on shell mount
  useEffect(() => {
    if (getToken()) {
      getCurrentUser()
        .then((res) => {
          if (res?.avatarUrl !== undefined) {
            setStoredAvatar(res.avatarUrl || null);
          }
        })
        .catch(() => {});
    }
  }, []);

  // Global Keyboard Shortcuts (Keybindings across the entire ERP)
  useEffect(() => {
    const onKeyDown = (e) => {
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      const isInputFocused =
        activeTag === 'input' ||
        activeTag === 'textarea' ||
        activeTag === 'select' ||
        document.activeElement?.isContentEditable;

      // 1. Ctrl/Cmd + K: Toggle Quick find Command Palette
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }

      // 2. / (Slash key): Focus quick find when not inside an input field
      if (e.key === '/' && !isInputFocused && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setPaletteOpen(true);
        return;
      }

      // 3. Ctrl/Cmd + B: Toggle Floating Sidebar collapse/expand
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleCollapse();
        return;
      }

      // 4. Alt + T or Ctrl + Shift + L: Toggle Dark / Light Theme
      if (
        (e.altKey && e.key.toLowerCase() === 't') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'l')
      ) {
        e.preventDefault();
        toggleTheme();
        return;
      }

      // 5. Escape: Close mobile navigation drawer if open
      if (e.key === 'Escape' && mobileOpen) {
        setMobileOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleCollapse, toggleTheme, mobileOpen]);

  // Close mobile sidebar on resize to desktop
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const handler = (e) => {
      if (e.matches) setMobileOpen(false);
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return (
    <TrailProvider>
      <div className="min-h-screen flex flex-col md:flex-row font-roboto overflow-x-hidden bg-[#f1f5f9] dark:bg-[#090b10] transition-colors">
        {/* Floating Vertical Glass Sidebar with Collapse/Expand */}
        <GlassSidebar
          visible={mobileOpen}
          onClose={() => setMobileOpen(false)}
          setPaletteOpen={setPaletteOpen}
          isCollapsed={isCollapsed}
          onToggleCollapse={toggleCollapse}
        />

        {/* Main Content Area — Offset for floating sidebar on desktop (responsive to collapse state) */}
        <div
          className={cn(
            'flex min-w-0 flex-1 flex-col transition-all duration-300 ease-in-out',
            isCollapsed ? 'md:pl-[104px]' : 'md:pl-[280px]'
          )}
        >
          {/* Universal Top Header Bar (Desktop & Mobile) */}
          <TopHeaderBar
            onOpenSidebar={() => setMobileOpen(true)}
            setPaletteOpen={setPaletteOpen}
          />

          {/* Breadcrumbs trail */}
          <Breadcrumbs />

          {/* Page Outlet */}
          <main className="flex-1 p-4 sm:p-6 md:p-8 min-w-0 bg-[#f1f5f9] dark:bg-[#090b10] transition-colors">
            <div className="mx-auto max-w-[1400px] w-full min-w-0">
              <Outlet />
            </div>
          </main>
        </div>

        {/* Quick Find Command Palette */}
        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      </div>
    </TrailProvider>
  );
}
