---
when: phase=port|fix, mode=web, area=styles
level: must
check: rwa web compare
evidence: https://v3.tailwindcss.com/docs/hover-focus-and-other-states
---
# Static styles, nested selectors and props

A styled component is a class plus a set of rules; in Tailwind the same declarations become classes on the element that is drawn.
Values come from the original's template literals, never from a capture. Upstream: [Tailwind arbitrary values](https://v3.tailwindcss.com/docs/adding-custom-styles#using-arbitrary-values),
[arbitrary variants](https://v3.tailwindcss.com/docs/hover-focus-and-other-states#using-arbitrary-variants), [dynamic class names](https://v3.tailwindcss.com/docs/content-configuration#dynamic-class-names),
[styled-components: component selectors](https://styled-components.com/docs/advanced#referring-to-other-components), [the `as` prop](https://styled-components.com/docs/basics#extending-styles),
[`.attrs`](https://styled-components.com/docs/basics#attaching-additional-props).

| id | styled-components | Tailwind CSS | Why |
|---|---|---|---|
| style.01 | `const Title = styled.h1` with declarations | `<h1 className="...">` with one utility per declaration, the element unchanged; keep the component as a small function when several files use it | The DOM must stay the same: the structure check compares elements, roles and order, not class names. |
| style.02 | A value on Tailwind's scale (`margin: 1rem 0`, `font-weight: 500`) | The scale class (`my-4`, `font-medium`) only when it is exactly that value; otherwise an arbitrary value (`pl-[1.375rem]`, `text-[3.375rem]`, `w-[960px]`) | Tailwind's spacing step is 0.25rem; rounding `1.375rem` to `pl-5` (1.25rem) moves every label 2 px. |
| style.03 | `font-size: 32px` with no `line-height` | `text-[32px]`, not `text-3xl` | "Tailwind's default theme configures a sensible default `line-height` for each `font-size` utility" (`text-3xl` is 1.875rem with 2.25rem); the original inherits its line height. |
| style.04 | `&:hover`, `&:active`, `&:focus`, `&:disabled`, `&:nth-child(odd)` | `hover:`, `active:`, `focus:`, `disabled:`, `odd:` on the same element | One variant per pseudo-class; `odd:` is `:nth-child(odd)`. |
| style.05 | A rule for a child inside the parent: `.icon { margin-right: 0.25rem }`, `span { font-size: 3.125rem }`, `a { color }` | Put the classes on the child where you render it; when the child is not yours (an SVG imported as a component, markup from a library), an arbitrary variant on the parent: `[&_.icon]:mr-1`, `[&_span]:text-[3.125rem]` | `[&_x]` matches descendants like the original's nested selector; `[&>x]` only direct children. |
| style.06 | A component selector: `${FormLabel} { margin-bottom: 0.625rem }` inside a wrapper | The extra classes on that `FormLabel` instance (pass `className` and merge it), never on every `FormLabel` | The rule applies only inside that wrapper; moving it into `FormLabel` changes every other place it is used. |
| style.07 | Sibling and pseudo-element chains: `input:checked + label::before { background }` | `peer` on the input, `peer-checked:before:bg-...` on the label, `before:content-['']` on every `::before`/`::after` that the original gives `content: ''` | With Preflight off (`cascade.01`) "the content property will not be set to an empty string by default, and you will need to include `content-['']` any time you use the `before` and `after` modifiers"; without it the radio dot is not drawn. |
| style.08 | Props in the template: `height: ${p => (p.small ? '1.25rem' : '3rem')}` | A ternary between complete class strings: `small ? 'h-5 w-5' : 'h-12 w-12'`, or a `data-*` attribute with `data-[small=true]:` | Tailwind finds only "complete unbroken strings"; `h-[${size}]` is never generated. |
| style.09 | `<Title as="h2">` | Render the element the `as` prop names (`<h2 className={title}>`) with the same classes | `as` swaps the element and keeps the styles; the structure check sees `h2`, a heading of level 2. |
| style.10 | `styled(RouterLink)`, `styled(A)` (extending another component) | The wrapped component with the extra classes merged after its own `className` | Same element and props as the original; only the classes change. |
| style.11 | `.attrs({ type: 'text' })` or `.attrs(p => ({ ... }))` | The attributes written on the element (or defaulted in the wrapper's props) | `.attrs` sets real DOM attributes; dropping it changes the element, not only its look. |
| style.12 | A shared `css\`...\`` fragment used in several components | One exported class string (`const buttonBase = '...'`) concatenated where it was interpolated | Keeps one source for the shared declarations, as the fragment did. |
| style.13 | One block declares a property twice (`display: none;` then `display: inline-block;` in the radio's `&::after`) | Port the declaration that wins, the last one: here the dot is always drawn, in the background colour until checked | In CSS the later declaration of a property in one rule wins; porting the first one (`after:hidden`) hides the dot. Seen in the original's `Radio` (PORT-LOG 8). |
