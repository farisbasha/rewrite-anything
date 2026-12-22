// The theme atom of the original (diesel `atom` + `useCoilPersistedState`, provided by wrapRootElement): one value kept in
// localStorage under "diesel:theme-atom" as JSON ({"mode":"dark"}), the key the inline script of onRenderBody reads. The theme
// switch is an island (pack rule islands.05): it reads and writes the value itself, and sets the class on <html> as the
// original's Layout effect did.
import { useCallback, useEffect, useState } from "react";

import { getDefaultColorMode } from "@/utils/get-default-color-mode";

interface Theme {
  mode: "dark" | "light";
}

export const themeAtomKey = "diesel:theme-atom";

function read(): Theme {
  try {
    const stored = window.localStorage.getItem(themeAtomKey);
    const parsed = stored ? (JSON.parse(stored) as Theme) : null;
    if (parsed?.mode) return parsed;
  } catch {}
  return { mode: getDefaultColorMode() };
}

const useTheme = (): readonly [Theme, () => void] => {
  // the switch draws nothing before hydration (as the original's), so reading the browser here cannot mismatch the server HTML
  const [theme, setTheme] = useState<Theme>(() => (typeof window === "undefined" ? { mode: "light" } : read()));

  useEffect(() => {
    document.documentElement.className = theme.mode;
  }, [theme]);

  const toggle = useCallback(() => {
    setTheme((current) => {
      const next: Theme = { mode: current.mode === "dark" ? "light" : "dark" };
      window.localStorage.setItem(themeAtomKey, JSON.stringify(next));
      return next;
    });
  }, []);

  return [theme, toggle] as const;
};

export { useTheme };
