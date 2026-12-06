import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

// P7b-4: pill sub-tabs over sections that stay on the page. A pill scrolls to its section and is marked while that
// section is in view; nothing is hidden, so every setting, preview and history works as before.
const PILL_COLORS = ['#2563EB', '#1BA3C6', '#2F9E44', '#D9A021'];

export default function SectionPills({ items, label = 'Sections' }) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const obs = new IntersectionObserver(
      (entries) => {
        const seen = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (seen[0]) setActive(seen[0].target.id);
      },
      { rootMargin: '-80px 0px -55% 0px' }
    );
    items.forEach((i) => {
      const el = document.getElementById(i.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [items]);

  return (
    <nav aria-label={label} data-testid="section-pills" className="glass sticky top-14 z-10 flex flex-wrap gap-1.5 rounded-2xl p-1.5">
      {items.map((i, n) => {
        const on = active === i.id;
        const color = PILL_COLORS[n % PILL_COLORS.length];
        return (
          <a
            key={i.id}
            href={`#${i.id}`}
            aria-current={on ? 'true' : undefined}
            onClick={(e) => {
              e.preventDefault();
              document.getElementById(i.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              setActive(i.id);
            }}
            style={on ? { background: color, boxShadow: `0 6px 14px -6px ${color}` } : { '--pill': color }}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
              on ? 'text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-white/[0.06]'
            )}
          >
            {!on && <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />}
            {i.label}
          </a>
        );
      })}
    </nav>
  );
}
