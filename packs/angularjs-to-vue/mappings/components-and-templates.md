---
when: phase=port|fix, mode=web, area=components|templates
level: should
check: review
evidence: https://vuejs.org/guide/essentials/template-syntax.html
---
# Components, directives, filters and templates

AngularJS 1.x `.component()`, state controllers, attribute directives and filters to Vue 3 single-file components with
`<script setup lang="ts">`. Written before the port from the pinned sample
([article-list.component.js](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/components/article-helpers/article-list.component.js),
[show-authed.directive.js](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/components/show-authed.directive.js), [home.html](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/home/home.html)), the Vue guide
(https://vuejs.org/guide/essentials/template-syntax.html, https://vuejs.org/guide/components/props.html,
https://vuejs.org/guide/components/slots.html, https://vuejs.org/guide/essentials/list.html) and the AngularJS-side rows of
[angularjs-to-angular components.md](../../angularjs-to-angular/mappings/components.md), which were measured on this original.
A row marked *docs only* is not used by the sample.

| id | AngularJS | Vue | Why |
|---|---|---|---|
| comp.01 | `.component('articleList', { bindings, controller, templateUrl })` | one `ArticleList.vue` whose root element is the custom element `<article-list>`, with `compilerOptions.isCustomElement` for the original's tag names | AngularJS keeps the host element in the DOM, an inline box; a Vue component has no host, so the template draws it (check.04). |
| comp.02 | a state's controller (`controller: 'HomeCtrl', controllerAs: '$ctrl'`) and its `templateUrl` | the routed component; `$ctrl.x` in the template becomes `x` | The view and its controller become one component. |
| comp.03 | `bindings: { article: '=' }` and the child mutates the object (`this.article.favorited = true`) | pass the same reactive object as a prop and let the child mutate it, or emit and let the owner change it | Every view of the object saw the change after the digest. A prop holding a `reactive` object still tracks mutations of its fields; a copy (`{ ...props.article }`) does not. |
| comp.04 | `bindings: { deleteCb: '&' }`, called `$ctrl.deleteCb()` | `defineEmits`, `@delete-cb="..."` in the parent | The parent's expression moves into the listener. |
| comp.05 | `bindings: { x: '<' }` | `defineProps` | *Docs only.* |
| comp.06 | a constructor that reads a binding (`this.article.author`) | read the prop in `<script setup>` or a `computed` | AngularJS 1.5 pre-assigned bindings before the constructor; props are set before setup runs, so the same read works. |
| comp.07 | `transclude: true` + `<ng-transclude>` | `<ng-transclude><slot /></ng-transclude>` | `<slot />` leaves no element; the original's `<ng-transclude>` element is an inline box around the content. |
| comp.08 | transcluded text at the top level (`<favorite-btn>{{n}}</favorite-btn>`) | write `<span class="ng-scope">` around that text in the parent's template | AngularJS 1.5 wraps each top-level non-blank text node of transcluded content in a span ([angularjs-to-angular components.08](../../angularjs-to-angular/mappings/components.md)). |
| comp.09 | an attribute directive whose `link` sets `element.css(...)` (`show-authed`) | a `:style="{ display: user ? 'inherit' : 'none' }"` binding on the same element (or a custom directive with `mounted` + `updated`) | Port what `link` does to the element: an inline `display: inherit` or `none`, not `v-show` (which removes the property when shown). |
| comp.10 | `$scope.$watch('User.current', fn)` that copies a value | read the store in the template, or a `computed` | A watch that only copies is a derived value. |
| comp.11 | `$scope.$emit('setPageTo', n)` up to the list | `emit('setPage', n)` from the pagination, handled by the list | Name the receiver before porting: the event names do not survive. |
| comp.12 | `$scope.$broadcast('setListTo', config)` down from the home page to `<article-list>` | the home page holds the list configuration in a `ref`, the list gets it as a prop and `watch`es it (`{ immediate: true }`) to fetch | A list that reads its configuration once stops following the tabs and tags (defect `list-ignores-new-config`). |
| comp.13 | filters `date:'longDate'`, `date:'yyyy'`, `lowercase` | plain functions: `longDate` is "MMMM d, y" in en-US (`Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric' })`), `yyyy` the full year, `toLowerCase()` | Vue 3 has no filters (https://v3-migration.vuejs.org/breaking-changes/filters.html). AngularJS formats in the local time zone; so does `Intl` without `timeZone`. |
| comp.14 | a custom filter `.filter('x', ...)` | a function or a `computed` | *Docs only.* |
| comp.15 | `ng-repeat="x in xs"` on an element | `v-for="x in xs" :key="..."` on the same element | Both put no whitespace between the copies. |
| comp.16 | `ng-repeat="(k, v) in obj"` | `v-for="(v, k) in obj"` (value first in Vue) | Vue iterates `Object.keys` order, the object's own order, as AngularJS 1.5 did; never sort. |
| comp.17 | `ng-show` / `ng-hide` | `:class="{ 'ng-hide': !x }"` plus the `.ng-hide` rule of check.03 | The node stays in the DOM, as in the original; `v-show` writes an inline `display: none` instead of the class. |
| comp.18 | `ng-if` | `v-if` | *Docs only.* Both remove the node. |
| comp.19 | `ng-bind="x"` on an element with whitespace inside | `<a>{{ x }}</a>` (or `v-text`) with nothing else inside | `ng-bind` replaces the element's content, the whitespace included. |
| comp.20 | `ng-class="{ a: x }"` next to `class="..."` | `:class="{ a: x }"` next to the same `class` | Vue merges static and bound classes. |
| comp.21 | `ng-src="{{url}}"` | `:src="url || undefined"` | ng-src sets no attribute while the value is empty; Vue removes an attribute bound to `undefined` or `null`. |
| comp.22 | `ng-bind-html="$sce.trustAsHtml(marked(body, { sanitize: true }))"` | `v-html` of HTML that is escaped or sanitised first (http.05) | `v-html` inserts the string as it is. |
| comp.23 | one-time bindings `::x` | a plain read | The value never changes after the first digest in the sample. |
