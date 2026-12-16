import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

// P7a-3: glassy folder tabs. Colours cycle blue, cyan, green, gold; each tab has an icon tile. The active tab joins the
// panel below it (same surface, no bottom edge); inactive tabs have a solid tinted background so they stay readable
// over the hero. When the tabs overflow, edge arrows appear: hovering one scrolls continuously, clicking jumps.
const TAB_COLORS = ['#2563EB', '#1BA3C6', '#2F9E44', '#D9A021'];

export default function FolderTabs({ tabs, activeId, onChange, className }) {
  const scroller = useRef(null);
  const timer = useRef(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setEdges({ left: el.scrollLeft > 2, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
  }, []);

  useEffect(() => {
    measure();
    const el = scroller.current;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (el && ro) ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
      clearInterval(timer.current);
    };
  }, [measure]);

  // Keep the active tab in view.
  useEffect(() => {
    const el = scroller.current?.querySelector(`[data-tab-id="${activeId}"]`);
    el?.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [activeId]);

  const startScroll = (dir) => {
    clearInterval(timer.current);
    timer.current = setInterval(() => {
      scroller.current?.scrollBy({ left: dir * 14 });
      measure();
    }, 16);
  };
  const stopScroll = () => clearInterval(timer.current);
  const jump = (dir) => {
    scroller.current?.scrollBy({ left: dir * 240, behavior: 'smooth' });
    setTimeout(measure, 320);
  };

  const arrow = (dir) => {
    const Icon = dir < 0 ? ChevronLeft : ChevronRight;
    return (
      <button
        type="button"
        aria-label={dir < 0 ? 'Scroll tabs left' : 'Scroll tabs right'}
        data-testid={dir < 0 ? 'tabs-arrow-left' : 'tabs-arrow-right'}
        onMouseEnter={() => startScroll(dir)}
        onMouseLeave={stopScroll}
        onClick={() => jump(dir)}
        className={cn(
          'absolute top-1 z-20 flex h-8 w-8 items-center justify-center rounded-full glass-strong text-slate-600 dark:text-slate-200 hover:text-[#2563EB] cursor-pointer',
          dir < 0 ? 'left-0' : 'right-0'
        )}
      >
        <Icon className="h-4 w-4" />
      </button>
    );
  };

  return (
    <div className={cn('relative', className)} data-testid="folder-tabs">
      {edges.left && arrow(-1)}
      <div
        ref={scroller}
        onScroll={measure}
        className={cn('no-scrollbar flex items-end gap-1.5 overflow-x-auto', edges.left && 'pl-9', edges.right && 'pr-9')}
      >
        {tabs.map((tab, i) => {
          const Icon = tab.icon;
          const color = TAB_COLORS[i % TAB_COLORS.length];
          const active = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              data-tab-id={tab.id}
              data-testid={tab.testId ?? `dashboard-tab-${tab.id}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => onChange(tab.id)}
              style={{ '--tab-color': color }}
              className={cn('folder-tab group', active ? 'folder-tab-active' : 'folder-tab-idle')}
            >
              <span className="folder-tab-icon">
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="whitespace-nowrap">{tab.label}</span>
              {tab.badge > 0 && (
                <span className="ml-0.5 rounded-full px-1.5 text-[10px] font-bold text-white" style={{ background: '#D9A021' }}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {edges.right && arrow(1)}
    </div>
  );
}
