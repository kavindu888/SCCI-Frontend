// Light is the default (the dashboard opens white); the theme button switches to dark and that choice is kept.
// Browsers that saved a theme before this default was set start in light once; after that the saved choice rules.
const MARKER = 'scci_theme_default_light';

export function readInitialTheme() {
  try {
    if (!localStorage.getItem(MARKER)) {
      localStorage.setItem(MARKER, '1');
      localStorage.setItem('scci_theme', 'light');
      return 'light';
    }
    return localStorage.getItem('scci_theme') === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}
