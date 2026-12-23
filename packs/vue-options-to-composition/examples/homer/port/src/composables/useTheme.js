// The Composition API form of the original's src/mixins/theme.js (mixin.01, mixin.03, inject.03).
import { inject } from "vue";

const warned = new Set();

function warnOnce(message) {
  if (!warned.has(message)) {
    warned.add(message);
    console.warn(message);
  }
}

export function useTheme() {
  // The Options API default `() => () => false` is a factory: the injected value is `() => false` (inject.03).
  const isDark = inject("isDark", () => () => false, true);

  function themeVariant(value, name) {
    if (!value || typeof value !== "object") {
      return value;
    }

    const { light, dark } = value;
    if (!light && !dark) {
      warnOnce(`"${name}" needs a light or dark variant.`);
      return undefined;
    }
    if (!light || !dark) {
      const [given, missing] = light ? ["light", "dark"] : ["dark", "light"];
      warnOnce(
        `"${name}" has no ${missing} variant: using its ${given} one in both themes.`,
      );
    }
    return isDark() ? dark || light : light || dark;
  }

  return { isDark, themeVariant };
}
