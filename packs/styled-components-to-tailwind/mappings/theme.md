---
when: phase=scaffold|port|fix, mode=web, area=theme
level: must
check: rwa web compare
evidence: https://v3.tailwindcss.com/docs/dark-mode
---
# ThemeProvider, dark mode, global styles and keyframes

styled-components reads `props.theme` at render time; Tailwind classes are fixed at build time. A theme object becomes one set of
CSS variables per theme, switched by one class on `<html>`. Upstream: [styled-components theming](https://styled-components.com/docs/advanced#theming)
("`ThemeProvider` is a no-op in RSC environments ... Use CSS custom properties for theming"), [Tailwind dark mode](https://v3.tailwindcss.com/docs/dark-mode),
[colours as CSS variables](https://v3.tailwindcss.com/docs/customizing-colors#using-css-variables), [`@layer base`](https://v3.tailwindcss.com/docs/adding-custom-styles#adding-base-styles),
[animation keyframes](https://v3.tailwindcss.com/docs/animation#customizing-your-theme), [screens](https://v3.tailwindcss.com/docs/screens).

| id | styled-components | Tailwind CSS | Why |
|---|---|---|---|
| theme.01 | `themes = { light: {...}, dark: {...} }` passed to `<ThemeProvider theme={...}>` | One CSS variable per key, `:root { --primary: rgba(215,113,88,1) }` and `.dark { --primary: ... }`, copied value for value; `colors: { primary: 'var(--primary)' }` in `tailwind.config.js` | Same colour, same alpha, no rounding; one class switches every element at once, as a new theme object did. |
| theme.02 | Theme values with alpha (`rgba(58,52,51,0.7)`) used as text and border colours | Keep the full `rgba(...)` in the variable and use `text-text-secondary`, not `text-text/70` | The opacity modifier needs channel-only variables ("define those variables as just the color channels"); the original's alpha is already in the value. |
| theme.03 | The theme chosen in state (`'system' \| 'light' \| 'dark'`) | Toggle `dark` on `document.documentElement` from the same state, with `darkMode: 'selector'`; for `system` read `matchMedia('(prefers-color-scheme: dark)')` exactly where and when the original read it | The original evaluates `isSystemDark` once at module load; a port that listens for changes behaves differently after an OS switch. |
| theme.04 | A one-off difference between themes in one component | `dark:` on that utility | Use `dark:` only where a theme changes more than a colour value; theme.01 covers the rest. |
| theme.05 | A value computed from the theme at runtime (`p.theme.primary.replace(/.../, 'rgba$1,0.2)')`) | Compute it per theme by hand and add it as its own variable (`--primary-ring: rgba(215,113,88,0.2)`) | Tailwind cannot run code per render; the variable keeps the same output per theme. |
| theme.06 | `createGlobalStyle\`body { ... }\`` rendered in `App` | The same rules in `@layer base` of the entry CSS, theme values through the variables of theme.01 | Global styles have no element to carry classes; `@layer base` keeps them under the utilities. |
| theme.07 | `keyframes\`...\`` used as `animation: ${rotate} 2.625s linear infinite` | `theme.extend.keyframes.rotate` and `theme.extend.animation.rotate: 'rotate 2.625s linear infinite'`, durations computed from the original's constants | `keyframes` generates a unique name per instance; a config keyframe is global, so give it a name no other keyframe uses. |
| theme.08 | A `media` helper with its own breakpoints (`small: 600, medium: 1024, ...`) | `theme.screens` replaced (not extended) with the original's values | Tailwind's default `sm` is 640px and `md` 768px; the original's 600px breakpoint would move. |
