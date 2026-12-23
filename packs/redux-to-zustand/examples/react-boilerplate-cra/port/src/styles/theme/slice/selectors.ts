import { themes } from '../themes';
import { isSystemDark } from '../utils';
import type { ThemeStore } from '.';

// select.03: returns one of the module's theme objects, a stable reference
export const selectTheme = (theme: ThemeStore) => {
  if (theme.selected === 'system') {
    return isSystemDark ? themes.dark : themes.light;
  }
  return themes[theme.selected];
};

export const selectThemeKey = (theme: ThemeStore) => theme.selected;
