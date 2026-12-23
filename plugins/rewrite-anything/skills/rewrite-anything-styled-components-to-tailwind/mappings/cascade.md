---
when: phase=scaffold|port|fix, mode=web, area=cascade
level: must
check: rwa web compare
evidence: https://v3.tailwindcss.com/docs/preflight
---
# Reset, order and specificity

styled-components injects one class per component into a `<style>` tag at the end of `<head>`, after the bundled CSS. Tailwind's
classes live in the bundled CSS, in a fixed order. What wins a conflict changes. Upstream: [Tailwind Preflight](https://v3.tailwindcss.com/docs/preflight),
[rule order](https://v3.tailwindcss.com/docs/adding-custom-styles#using-css-and-layer), [styled-components and existing CSS](https://styled-components.com/docs/advanced#existing-css).

| id | styled-components | Tailwind CSS | Why |
|---|---|---|---|
| cascade.01 | The original imports its own reset (`sanitize.css`, `normalize.css`) and no Preflight | `corePlugins: { preflight: false }` and keep the original's reset import first | "Preflight removes all of the default margins from elements like headings, blockquotes, paragraphs"; with both resets every heading and paragraph moves. |
| cascade.02 | Component styles after the global CSS ("styled-components injects a `<style>` tag at the end of `<head>`") | The reset import before `@tailwind base; @tailwind components; @tailwind utilities;` in one entry CSS file, imported where the original imported the reset | Utilities must come after the reset, as the injected styles did; a reset imported later overrides them at equal specificity. |
| cascade.03 | `styled(Base)` overrides a declaration of `Base` (the extension's class is injected later) | Drop the base class for that property where you add the override; never rely on the order of names in `className` | "the order of the rules in your stylesheet decides which declaration wins"; `p-2 p-4` gives whichever comes later in Tailwind's CSS, not the last one written. |
| cascade.04 | A nested rule (`.wrapper input[type='radio'] + label`) beats a single class | Put the classes on the element itself, or match the specificity with an arbitrary variant | A utility is one class; the original's nested selectors had higher specificity and won over other single-class rules. |
| cascade.05 | `&&` or `&&&` to raise specificity | `!` (important) only on the declarations that needed it, after checking what they had to beat | Doubled class selectors were there to beat a specific rule; find it before choosing. |
