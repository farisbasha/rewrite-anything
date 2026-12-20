---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://svelte.dev/docs/svelte/each
---
# JSX to templates: conditions, lists, keys, forms

Written before the port from the Svelte documentation (https://svelte.dev/docs/svelte/if, https://svelte.dev/docs/svelte/each,
https://svelte.dev/docs/svelte/bind, https://svelte.dev/docs/svelte/basic-markup) and the pinned sample.

| id | React | Svelte | Why |
|---|---|---|---|
| tpl.01 | `cond && <X />`, `a ? <X /> : <Y />` | `{#if cond}<X />{/if}`, `{#if a}<X />{:else}<Y />{/if}` | React renders nothing for `false`, `null` and `undefined` but prints `0`; check what the original's condition can be. |
| tpl.02 | `list.map((x) => <li key={x.id}>)` | `{#each list as x (x.id)}<li>{/each}` with the same key | Without the key Svelte reuses elements by index; state inside an item moves to another item. |
| tpl.03 | `className={\`btn ${a ? "active" : ""}\`}` | `class="btn {a ? 'active' : ''}"` with the same spaces | The structure check compares class names; keep the original's string, trailing spaces included. |
| tpl.04 | `style={{ color: "#d00" }}` | `style="color: #d00;"` (or `style:color`) | Both end as the same inline style; the computed colour is what the checks read. |
| tpl.05 | `{" "}` and text next to an element | Write the same space in the template; inline siblings that JSX writes on separate lines go on one line; a space at the start or end of an element's text goes in an expression (`<span>{' ( '}...`) | JSX drops line breaks between elements, Svelte keeps one space for whitespace between inline elements and trims it at the start and end of an element's content: a missing or extra space moves text by a few pixels. |
| tpl.06 | A controlled input (`value={x}` + `onChange` that sets state) | `bind:value={form.x}`, or `value={x}` + `oninput` when the handler does more than set the field | React's `onChange` fires on every `input` event; Svelte's `onchange` fires on blur. |
| tpl.07 | `onSubmit={(e) => { e.preventDefault(); ... }}` | `onsubmit={(e) => { e.preventDefault(); ... }}` | Svelte 5 event attributes are lower-case properties; there is no `|preventDefault` modifier. |
| tpl.08 | Fragments and a component that returns `false` (`tagList?.length > 0 && <ul>`) | No wrapper element; `{#if}` around the markup | An extra wrapper changes the structure and the CSS selectors that match. |
| tpl.09 | `autoFocus`, `minLength="5"`, `rows="8"` | `autofocus`, `minlength="5"`, `rows="8"` | React lower-cases these attributes in the DOM; React calls `focus()` for `autoFocus` on mount. |
| tpl.10 | Text next to expressions (`{icon && <i />} {text}`, `> ( {count} )<`) | One text node per JSX text or expression, for example a `Text.svelte` that renders `{value}`: `<Text value=" " /><Text value={text} />` | JSX keeps each literal and each `{expression}` as its own DOM text node; Svelte joins neighbours into one. Chrome shapes text per node, so a joined node moves glyphs by a pixel: the strict pixel check sees it. |
