import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilePlus2, LayoutDashboard, Search, User, UserPlus } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useDebounce } from '@/hooks/useDebounce';
import { useParticipantSearch } from '@/hooks/useParticipants';
import { PERMISSIONS } from '@/lib/permissions';

// Global quick-find, opened with Ctrl/Cmd+K from anywhere (listener lives in AppShell) or the header icon. It is a
// MODAL, not a route, so opening it never unmounts the page underneath: unsaved form input is not lost.
const PAGES = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/intake/new', label: 'New Intake', icon: UserPlus, permission: PERMISSIONS.Participant.Register },
  { to: '/participants', label: 'Search Participant', icon: Search, permission: PERMISSIONS.Participant.Search },
  { to: '/applications/new', label: 'Applications', icon: FilePlus2, permission: PERMISSIONS.Application.Create },
  // { to: '/arrears', label: 'Arrears Report', icon: TriangleAlert, permission: PERMISSIONS.Member.ViewArrears },
];

export default function CommandPalette({ open, onOpenChange }) {
  const navigate = useNavigate();
  const { can } = useCurrentUser();
  const [text, setText] = useState('');
  const query = useDebounce(text.trim(), 300);
  const canSearch = can(PERMISSIONS.Participant.Search);
  const { data: rawResults, isFetching } = useParticipantSearch(open && canSearch ? query : '');
  const results = Array.isArray(rawResults) ? rawResults : (rawResults?.id ? [rawResults] : (rawResults ? [] : []));

  // start fresh every time it opens
  useEffect(() => {
    if (open) setText('');
  }, [open]);

  const go = (to) => {
    onOpenChange(false);
    navigate(to);
  };

  const needle = text.trim().toLowerCase();
  const pages = PAGES.filter((p) => (!p.permission || can(p.permission)) && (!needle || p.label.toLowerCase().includes(needle)));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="overflow-hidden p-0 border-0 shadow-none bg-transparent max-w-xl"
        data-testid="command-palette"
      >
        <DialogTitle className="sr-only">Quick find</DialogTitle>
        <DialogDescription className="sr-only">
          Find a participant by NIC or registration number, or jump to a page.
        </DialogDescription>

        {/* Glass overlay wrapper */}
        <div className="palette-glass rounded-2xl overflow-hidden">
          {/* shouldFilter=false: results are matched by the server (by NIC), not by their displayed text */}
          <Command shouldFilter={false} className="bg-transparent">
            {/* Search input */}
            <div className="flex items-center border-b border-slate-200 dark:border-slate-800 px-4">
              <Search className="h-4 w-4 shrink-0 text-slate-500 mr-3" />
              <CommandInput
                value={text}
                onValueChange={setText}
                placeholder={canSearch ? 'Name / NIC / SCCI ID / member no., or jump to a page…' : 'Jump to a page…'}
                aria-label="Quick find"
                className="flex-1 bg-transparent border-none outline-none py-4 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:ring-0"
              />
            </div>

            <CommandList className="max-h-[360px] overflow-y-auto p-2">
              {/* Participant results */}
              {canSearch && query && (
                <CommandGroup
                  heading="Participants"
                  className="[&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-slate-600 dark:[&_[cmdk-group-heading]]:text-slate-400 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5"
                >
                  {results?.map((p) => (
                    <CommandItem
                      key={p.id}
                      value={`participant-${p.id}`}
                      onSelect={() => go(`/participants/${p.id}`)}
                      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-800 dark:text-slate-300 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white data-[selected=true]:bg-slate-100 dark:data-[selected=true]:bg-slate-800 data-[selected=true]:text-slate-900 dark:data-[selected=true]:text-white transition-colors"
                    >
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700">
                        <User className="h-3.5 w-3.5 text-slate-700 dark:text-slate-300" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="truncate font-medium">{p.displayName}</span>
                        <span className="text-xs text-slate-500 truncate">
                          {p.type} · {p.scciCode} · {p.identifier} · {p.isMember ? 'Member' : 'Non-member'}
                          {p.lifeMemberNo ? ` · Life Member No: ${p.lifeMemberNo} (Member No: ${p.memberNo})` : ''}
                        </span>
                      </div>
                    </CommandItem>
                  ))}
                  {results?.length === 0 && !isFetching && (
                    <CommandEmpty className="py-6 text-center text-xs text-slate-500">
                      No participant matches "{query}".
                    </CommandEmpty>
                  )}
                  {isFetching && (
                    <div className="py-2 px-3 text-xs text-slate-500">Searching…</div>
                  )}
                </CommandGroup>
              )}

              {/* Page navigation */}
              <CommandGroup
                heading="Jump to"
                className="[&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-slate-500 dark:[&_[cmdk-group-heading]]:text-slate-500 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5"
              >
                {pages.map(({ to, label, icon: Icon }) => (
                  <CommandItem
                    key={to}
                    value={`page-${to}`}
                    onSelect={() => go(to)}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-300 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white data-[selected=true]:bg-slate-100 dark:data-[selected=true]:bg-slate-800 data-[selected=true]:text-slate-900 dark:data-[selected=true]:text-white transition-colors"
                  >
                    <Icon className="h-4 w-4 text-slate-600 dark:text-slate-400 shrink-0" />
                    <span className="font-medium">{label}</span>
                  </CommandItem>
                ))}
              </CommandGroup>

              {!canSearch && pages.length === 0 && (
                <CommandEmpty className="py-6 text-center text-xs text-slate-500">No matches.</CommandEmpty>
              )}
            </CommandList>

            {/* Keyboard shortcut legend footer */}
            <div className="flex items-center justify-between border-t border-slate-200/70 dark:border-slate-800/70 px-4 py-2.5 bg-slate-50/60 dark:bg-slate-900/60 text-[11px] text-slate-500 select-none">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[10px] font-mono">↑↓</kbd> Navigate
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[10px] font-mono">↵</kbd> Select
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[10px] font-mono">ESC</kbd> Close
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[10px] font-mono">Ctrl+B</kbd> Sidebar
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[10px] font-mono">Alt+T</kbd> Theme
                </span>
              </div>
            </div>
          </Command>
        </div>
      </DialogContent>
    </Dialog>
  );
}
