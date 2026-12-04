import React, { createContext, useEffect, useState } from 'react';

export const ThemeContext = createContext({
  theme: 'dark',
  isDark: true,
  toggleTheme: () => {},
  setTheme: () => {},
});

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    // Always start in dark mode unless the user EXPLICITLY switched to light in this session.
    // We use sessionStorage so every NEW browser session resets to dark — no stale localStorage
    // from old test sessions ever causes a white-flash or wrong theme on load.
    const sessionTheme = sessionStorage.getItem('scci_session_theme');
    if (sessionTheme === 'light') return 'light';
    // Enforce dark and clear any stale localStorage override
    localStorage.setItem('scci_theme', 'dark');
    return 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }
    // Use sessionStorage so theme survives navigation but resets on new browser session → always dark by default
    sessionStorage.setItem('scci_session_theme', theme);
    localStorage.setItem('scci_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const setTheme = (newTheme) => {
    if (newTheme === 'dark' || newTheme === 'light') {
      setThemeState(newTheme);
    }
  };

  const value = {
    theme,
    isDark: theme === 'dark',
    toggleTheme,
    setTheme,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
