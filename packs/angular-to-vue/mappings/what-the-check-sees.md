---
when: phase=prove|fix, mode=web
level: should
check: review
evidence: ../../angular-to-react/mappings/what-the-check-sees.md
---
# What the check sees

`rwa web compare` reads text, controls (accessible name and role), reading order, frames and colours; `--pixel` reads the
screenshots. These rows are what the Angular compiler and router put in the page and what Vue's compiler does instead. The Angular
side was measured on this same original by the `angular-to-react` proof
([its rows](../../angular-to-react/mappings/what-the-check-sees.md)); the Vue side is from the Vue API docs
(https://vuejs.org/api/application.html, `compilerOptions.whitespace`: "Whitespace characters between elements that contain newlines are
removed"; "Consecutive whitespace characters in text nodes are condensed into a single space") and Angular's
(https://angular.dev/api/core/Component, `preserveWhitespaces`: "Removes whitespace-only text nodes"; "Replaces a series of whitespace
characters in text nodes with a single space").

| id | Angular habit | What the Vue port must do | How it shows |
|---|---|---|---|
| check.01 | A whitespace-only text node is dropped **always**, with or without a newline (`<i class="ion-heart"></i> <ng-content>`). | Vue keeps a single space between two elements on one line: write them touching (`<i class="ion-heart"></i><slot />`). | Seeded defect `space-kept`; angular-to-react check.01 |
| check.02 | A text with words keeps ONE space at each end: `<a> Home </a>` is `" Home "`, `{{ tag }}` on its own line is `" dragons "`. | Vue's `condense` does the same for text inside an element: keep the template's line breaks around the text. | angular-to-react check.01: a lost leading space after an icon moves the label |
| check.03 | `&nbsp;` is a character, not whitespace, for both compilers. | Keep `&nbsp;` where the original has it. | Seeded defect `nbsp-removed`; angular-to-react check.03 |
| check.04 | Every component renders inside its host element (`<app-article-list>`, `<app-favorite-button class="pull-xs-right">`), an inline box that carries the parent's class. | Make each component's root the same custom element and tell the compiler: `compilerOptions.isCustomElement: tag => tag.startsWith('app-')` in the Vite plugin options. The parent's `class` falls through to that root. | angular-to-react check.04 |
| check.05 | `[hidden]` keeps the node with the `hidden` attribute; `@if` leaves a comment. | `:hidden` for `[hidden]`, `v-if` for `@if`. | A hidden node draws nothing; no check sees the difference (angular-to-react check.07) |
| check.06 | `routerLinkActive="active"` adds the class `active` and **no** `aria-current`; without the directive no class at all. | Compute the class yourself (`active` when the path starts with the link, or equals it with `exact`) on a `<RouterLink>` with `activeClass=""` and `exactActiveClass=""`, or on a plain `<a>` that calls `router.push`; drop Vue Router's `aria-current`. | angular-to-react check.05; seeded defect `home-active-everywhere` |
| check.07 | The app initializer holds the first render back until the stored token is checked. | `await` the user before `mount` (http.06). | Seeded defect `initializer-not-awaited` |
| check.08 | `<base href="/">` and relative asset URLs (`assets/conduit-logo.svg`). | Keep `<base href="/">` and the same relative URLs in `index.html` and the templates. | angular-to-react check.11 |
| check.09 | `ng build` inlines the Google Fonts CSS into `index.html`; the icon CSS stays a `<link>`. | Keep the same `<link>` tags; both builds then load the same fonts on the same runner. | angular-to-react check.13 |
| check.10 | The `markdown` pipe is async: the body `<div>` is empty for a moment, then filled. | Fill the same `<div>` from a watcher; the settled page is what is compared. | Not measured |
