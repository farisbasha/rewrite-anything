---
when: phase=prove|fix, mode=web
level: should
check: review
evidence: ../../angularjs-to-angular/mappings/what-the-check-sees.md
---
# What the check sees

`rwa web compare` reads text, controls (accessible name and role), reading order, frames and colours; `--pixel` reads the
screenshots. These rows are what AngularJS 1.5 puts in the page and what Vue's compiler does instead. The AngularJS side was
measured on this same original by the `angularjs-to-react` and `angularjs-to-angular` proofs
([their rows](../../angularjs-to-angular/mappings/what-the-check-sees.md)); the Vue side is from the Vue API docs
(https://vuejs.org/api/application.html#app-config-compileroptions-whitespace: with `'condense'`, "whitespace-only text nodes
between element nodes that contain newlines are removed") and the angular-to-vue proof
([its rows](../../angular-to-vue/mappings/what-the-check-sees.md)).

| id | AngularJS output | What the Vue port must do | How it shows |
|---|---|---|---|
| check.01 | A template's whitespace is kept: newlines and indentation between elements are text nodes and draw a space between inline boxes, both between two elements and as the first or last child inside one (`follow-btn.html` ends with a newline after `</button>`, so `<follow-btn>` holds a trailing space of its own) | `compilerOptions.whitespace: 'preserve'` in `@vitejs/plugin-vue` **and** a pre-transform that keeps whitespace-only runs as they are: even in `preserve` mode `@vue/compiler-core` 3.5 `condenseWhitespace` drops a whitespace-only node that is a first or last child and turns the others into one space (port `vite/ng-whitespace.js`, PORT-LOG entry 5) | PORT-LOG entry 5. Seeded defect `buttons-whitespace-dropped` (the text between the two buttons removed) is missed: the trailing space inside `<follow-btn>` still draws the gap (PORT-LOG entry 14) |
| check.02 | `&nbsp;` is U+00A0 | keep `&nbsp;` in the template | Seeded defect `nbsp-removed` |
| check.03 | `ng-show` / `ng-hide` add the class `ng-hide`; AngularJS injects `.ng-hide:not(.ng-hide-animate){display:none !important}` at start-up | put that rule in `index.html` and bind the class (comp.17) | The app's stylesheet does not have it. |
| check.04 | Every component's element stays (`<article-list>`, `<favorite-btn>`, `<list-errors>`, `<ng-transclude>`), and `<div ui-view>` holds each state's template | draw the same custom elements as each component's root and a `<div ui-view>` around each `<RouterView>`; `isCustomElement` for those tags | angularjs-to-angular check.05 |
| check.05 | `show-authed` sets an inline `display: inherit` or `none` | the same inline style (comp.09) | `inherit` is not the element's own display: an `li` takes its list's display. |
| check.06 | `ui-sref-active` adds `active` and nothing else | compute the class (routing.12); no `aria-current` | Vue Router's `RouterLink` adds `aria-current="page"` on an exact match. |
| check.07 | HTML comments of a template stay in the DOM | nothing: comments draw nothing (`comments: false` is fine) | |
| check.08 | A bug of the original that shows (`<list-errors from="...">` binds nothing) | keep it, with a comment naming it | The check compares with the original. Fix it after the proof, as its own change. |
| check.09 | a `<textarea>`'s text | decide a state with typed text by its pixels too | The structure check does not read a textarea's value. |
| check.10 | `index.html` links `main.css`, the Ionicons and Google Fonts stylesheets | the same `<link>` tags in the same order, and `main.css` copied next to `index.html` | Both builds load the same fonts on the same runner. |
