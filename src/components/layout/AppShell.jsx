import PoweredBy from '@/components/common/PoweredBy';
import PoweredByCeybase from '@/components/common/PoweredByCeybase';
import { useEffect, useState } from 'react';
import { useChamber } from '@/hooks/useChamber';
import { chamberName, chamberShortName } from '@/lib/chamber';
import { Outlet, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  LogOut,
  Menu,
  Moon,
  Search,
  Shield,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useTheme } from '@/hooks/useTheme';
import { logout, setStoredAvatar, getToken } from '@/lib/auth';
import { getCurrentUser } from '@/api/auth.api';
import { cn } from '@/lib/utils';
import Breadcrumbs from './Breadcrumbs';
import { TrailProvider } from './BreadcrumbTrail';
import CommandPalette from './CommandPalette';
import SidebarNav from './SidebarNav';
import { chipTone } from '@/components/common/Chip';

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
      badgeBg: chipTone('blue'),
      roleIcon: Shield,
      roleDisplay: 'System Administrator',
      emblemColor: 'text-amber-400',
    };
  }
  if (r.includes('exec') || r.includes('director') || r.includes('president') || r.includes('secretar')) {
    return {
      gradient: 'from-[#1e1b4b] via-[#312e81] to-[#4338ca]',
      ring: 'ring-indigo-500/40 dark:ring-indigo-400/50',
      badgeBg: chipTone('blue'),
      roleIcon: Award,
      roleDisplay: 'Chamber Executive',
      emblemColor: 'text-indigo-300',
    };
  }
  if (r.includes('finance') || r.includes('account')) {
    return {
      gradient: 'from-[#064e3b] via-[#047857] to-[#059669]',
      ring: 'ring-emerald-500/40 dark:ring-emerald-400/50',
      badgeBg: chipTone('green'),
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

// ─── Sidebar Logo (P7a-2) ──────────────────────────────────────────────────────
// Expanded: the wide logo; collapsed: the square S icon; picked by theme. Dark: inside a gradient-border box.
// Light: the coloured logo with no box, tightly cropped and centred.
function SCCILogo({ isCollapsed }) {
  const { isDark } = useTheme();
  const { chamber } = useChamber(); // QA1: the logo's alt text is the configured chamber name
  // Transparent PNGs: used directly on the sidebar glass, no box.
  const src = isCollapsed
    ? `/brand/scci-icon-${isDark ? 'dark' : 'light'}.png`
    : `/brand/scci-logo-${isDark ? 'dark' : 'light'}.png`;
  return (
    <div className="flex w-full items-center justify-center">
      <img
        src={src}
        alt={isCollapsed ? chamberShortName(chamber) : chamberName(chamber)}
        data-testid={isCollapsed ? 'sidebar-icon' : 'sidebar-logo'}
        className={cn('block object-contain select-none', isCollapsed ? 'h-11 w-auto' : 'h-[64px] w-auto max-w-[170px]')}
        draggable={false}
      />
    </div>
  );
}

function CollapsedTooltip({ children }) {
  return (
    <div className="absolute left-full ml-3.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shadow-xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 border border-slate-700/60">
      {children}
    </div>
  );
}

// ─── Profile card ────────────────────────────────────────────────────────────
function ProfileCard({ user, isCollapsed }) {
  const avatarCfg = getRoleAvatarConfig(user.role);
  const RoleIcon = avatarCfg.roleIcon;
  const initials = getInitials(user.name);
  const displayRole = Array.isArray(user.role)
    ? user.role[0]
    : typeof user.role === 'string' && user.role.trim()
      ? user.role
      : 'Enterprise Staff';

  const avatar = (size) => (
    <div className="relative shrink-0">
      {user.avatarUrl ? (
        <img src={user.avatarUrl} alt={user.name} className={cn(size, 'rounded-xl object-cover ring-2 shadow-xs', avatarCfg.ring)} />
      ) : (
        <div
          className={cn(
            size,
            'rounded-xl bg-[#1B3E9C] text-white font-bold text-xs tracking-wider flex items-center justify-center shadow-sm ring-1 ring-white/20'
          )}
        >
          {initials}
        </div>
      )}
      <span
        className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 border border-slate-700 shadow-xs"
        title={avatarCfg.roleDisplay}
      >
        <RoleIcon className={cn('h-2.5 w-2.5', avatarCfg.emblemColor)} />
      </span>
    </div>
  );

  if (isCollapsed) {
    return (
      <div className="py-3 flex justify-center">
        <div className="relative group cursor-default" title={`${user.name} (${displayRole})`}>
          {avatar('h-10 w-10')}
          <CollapsedTooltip>
            <p className="font-bold">{user.name}</p>
            <p className="text-[10px] text-slate-400">{displayRole}</p>
          </CollapsedTooltip>
        </div>
        <span data-testid="current-user" className="sr-only">
          {user.name}
        </span>
      </div>
    );
  }

  return (
    <div className="p-3">
      <div
        className="flex items-center gap-3 rounded-xl px-3 py-2.5 bg-white/70 dark:bg-white/[0.04] border border-[color:var(--glass-border)]"
        title={`${user.name} (${displayRole})`}
      >
        {avatar('h-9 w-9')}
        <div className="min-w-0 flex-1">
          <p data-testid="current-user" className="text-[13px] font-semibold text-slate-900 dark:text-white truncate leading-tight">
            {user.name}
          </p>
          <div className="flex items-center gap-1.5 mt-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2F9E44] shrink-0" />
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate uppercase tracking-wider">
              {displayRole}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Glass Sidebar with Collapse/Expand ─────────────────────────────────────────
function GlassSidebar({ visible, onClose, setPaletteOpen, isCollapsed, onToggleCollapse }) {
  const { user, can } = useCurrentUser();

  return (
    <>
      {visible && (
        <div className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm md:hidden" onClick={onClose} aria-hidden="true" />
      )}

      <aside
        className={cn(
          'glass-sidebar fixed z-40 flex flex-col transition-all duration-300 ease-in-out',
          isCollapsed ? 'md:left-0 md:top-0 md:bottom-0 md:w-[84px]' : 'md:left-0 md:top-0 md:bottom-0 md:w-[250px]',
          'top-0 bottom-0 left-0 w-72 md:rounded-none',
          visible ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
        aria-label="Sidebar navigation"
        data-collapsed={isCollapsed ? 'true' : 'false'}
      >
        {/* Round edge toggle: hides / shows the sidebar labels; the chevron rotates. */}
        <button
          onClick={onToggleCollapse}
          type="button"
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={isCollapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'}
          data-testid="sidebar-toggle"
          className="hidden md:flex absolute -right-3.5 top-11 z-50 h-7 w-7 items-center justify-center rounded-full bg-white dark:bg-[#1a2033] border border-[color:var(--glass-border)] text-slate-500 hover:text-[#2563EB] dark:text-slate-300 dark:hover:text-white shadow-md hover:scale-110 transition-all cursor-pointer"
        >
          <ChevronLeft
            className={cn('h-4 w-4 transition-transform duration-300', isCollapsed && 'rotate-180')}
          />
        </button>

        <div className={cn('relative', isCollapsed ? 'px-2 pt-5 pb-4' : 'px-5 pt-5 pb-4')}>
          <SCCILogo isCollapsed={isCollapsed} />
        </div>

        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-50 md:hidden text-slate-500 hover:text-slate-900 dark:hover:text-white p-1"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Quick find (Ctrl+K) */}
        <div className={cn('pb-3', isCollapsed ? 'flex justify-center' : 'px-3')}>
          <button
            onClick={() => {
              setPaletteOpen(true);
              onClose?.();
            }}
            aria-label="Quick find (Ctrl+K)"
            title="Quick find (Ctrl+K)"
            className={cn(
              'group flex items-center rounded-lg border border-[color:var(--glass-border)] bg-white/70 dark:bg-white/[0.03] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:border-[#2563EB]/40 transition-all cursor-pointer',
              isCollapsed ? 'h-11 w-11 justify-center' : 'w-full gap-2.5 px-3 py-2 text-[13px]'
            )}
          >
            <Search className="h-4 w-4 shrink-0" />
            {!isCollapsed && (
              <>
                <span className="flex-1 text-left truncate font-medium">Quick find</span>
                <kbd className="hidden sm:inline-flex items-center text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-slate-900/[0.06] dark:bg-white/[0.08] text-slate-500 dark:text-slate-400">
                  Ctrl+K
                </kbd>
              </>
            )}
          </button>
        </div>

        <SidebarNav can={can} isCollapsed={isCollapsed} onNavigate={onClose} />

        {user?.name && (
          <div className="border-t border-[color:var(--glass-border)]">
            <ProfileCard user={user} isCollapsed={isCollapsed} />
          </div>
        )}
      </aside>
    </>
  );
}

// ─── Top Header Bar: Dark/Light toggle + Log out at top right ─────────────────────
function TopHeaderBar({ onOpenSidebar, setPaletteOpen }) {
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleLogout = () => {
    logout();
    queryClient.clear();
    navigate('/login', { replace: true });
  };

  const pill =
    'flex items-center gap-2 rounded-lg px-4 h-10 text-[13px] font-semibold border border-[color:var(--glass-border)] bg-white/65 dark:bg-white/[0.05] backdrop-blur-md shadow-xs transition-all cursor-pointer';

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between px-4 sm:px-6 md:px-8">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenSidebar}
          className="md:hidden text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white p-1 cursor-pointer"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
        <img src={`/brand/scci-icon-${isDark ? 'dark' : 'light'}.png`} alt="" className="h-7 w-auto md:hidden" />
        <PoweredByCeybase variant="topbar" dark={isDark} className="md:-ml-2" />
      </div>

      <div className="flex items-center gap-2">
        <span
          data-testid="system-online"
          className="hidden sm:inline-flex items-center gap-1.5 mr-2 text-[11px] font-medium text-slate-500 dark:text-slate-400"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#2F9E44]" />
          System online
        </span>
        <button
          onClick={() => setPaletteOpen(true)}
          className={cn(pill, 'md:hidden w-9 justify-center px-0 text-slate-600 dark:text-slate-300')}
          aria-label="Quick find"
        >
          <Search className="h-4 w-4" />
        </button>

        <button
          onClick={toggleTheme}
          type="button"
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          data-testid="theme-toggle"
          className={cn(pill, 'text-slate-700 dark:text-slate-200 hover:border-[#2563EB]/40')}
        >
          {isDark ? <Sun className="h-4 w-4 text-[#D9A021] shrink-0" /> : <Moon className="h-4 w-4 text-[#1B3E9C] shrink-0" />}
          <span className="hidden sm:inline">{isDark ? 'Light Mode' : 'Dark Mode'}</span>
        </button>

        <button
          onClick={handleLogout}
          type="button"
          aria-label="Log out"
          title="Log out"
          className={cn(pill, 'text-slate-700 dark:text-slate-200 hover:text-[#C2362F] hover:border-[#C2362F]/40')}
        >
          <LogOut className="h-4 w-4 shrink-0" />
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
      <div className="min-h-screen flex flex-col md:flex-row overflow-x-hidden transition-colors">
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
            isCollapsed ? 'md:pl-[84px]' : 'md:pl-[250px]'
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
          <main className="flex-1 px-4 pb-8 pt-2 sm:px-6 md:px-8 min-w-0">
            <div className="mx-auto max-w-[1400px] w-full min-w-0">
              <Outlet />
            </div>
          </main>
          <footer data-print-hide className="px-4 pb-3 text-center text-slate-500 dark:text-slate-400">
            <PoweredBy />
          </footer>
        </div>

        {/* Quick Find Command Palette */}
        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      </div>
    </TrailProvider>
  );
}
