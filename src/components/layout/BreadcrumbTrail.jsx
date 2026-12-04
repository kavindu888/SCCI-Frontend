import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { nextTrail, resolveCrumb, withParents } from '@/lib/breadcrumbs';

const STORAGE_KEY = 'scci_breadcrumb_trail';
const TrailContext = createContext({ trail: [], setParent: () => {} });

const load = () => {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

// Tracks the path the user actually took. Kept in sessionStorage so a reload of the same tab keeps the trail.
export function TrailProvider({ children }) {
  const { pathname } = useLocation();
  const [trail, setTrail] = useState(load);
  // path -> parent crumb registered by a page that knows its true parent
  const [parents, setParents] = useState({});

  useEffect(() => {
    if (pathname === '/') {
      setTrail([]); // the dashboard is the root: starting over
      return;
    }
    setTrail((prev) => nextTrail(prev, resolveCrumb(pathname)));
  }, [pathname]);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(trail));
    } catch {
      /* storage unavailable: trail just won't survive a reload */
    }
  }, [trail]);

  const setParent = useCallback((childPath, parent) => {
    setParents((prev) => (prev[childPath]?.path === parent.path ? prev : { ...prev, [childPath]: parent }));
  }, []);

  const value = useMemo(() => ({ trail: withParents(trail, parents), setParent }), [trail, parents, setParent]);
  return <TrailContext.Provider value={value}>{children}</TrailContext.Provider>;
}

export const useTrail = () => useContext(TrailContext);

// Called by detail pages that know their real parent, so "back" goes to THAT participant even when the user
// arrived by a link, the command palette or a typed URL.
export function useTrailParent(parent) {
  const { pathname } = useLocation();
  const { setParent } = useTrail();
  const parentPath = parent?.path;
  useEffect(() => {
    if (parent) setParent(pathname, parent);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, parentPath, setParent]);
}
