---
when: phase=port|fix, mode=web, area=components|templates
level: should
check: review
evidence: https://vuejs.org/guide/essentials/template-syntax.html
---
# Components and templates

Angular standalone components become single-file components with `<script setup lang="ts">`. Written from the Vue guide
(https://vuejs.org/guide/essentials/template-syntax.html, https://vuejs.org/guide/components/props.html,
https://vuejs.org/guide/components/slots.html) and the Conduit sample ([article-preview.component.ts](https://github.com/realworld-apps/angular-realworld-example-app/blob/a7a19c511b0b25aab1d929a4c0fe6ba55aaeff5c/src/app/features/article/components/article-preview.component.ts),
[home.component.html](https://github.com/realworld-apps/angular-realworld-example-app/blob/a7a19c511b0b25aab1d929a4c0fe6ba55aaeff5c/src/app/features/article/pages/home/home.component.html)).

| id | Angular | Vue | Why |
|---|---|---|---|
| comp.01 | `@Component({ selector: 'app-x', template })`, standalone, `imports: [...]` | one `X.vue` per component; import the children it uses in `<script setup>` | Nothing is global: a child that is not imported renders as an unknown element and draws nothing. |
| comp.02 | `@Input() article!: Article`; `input.required<T>()` | `defineProps<{ article: Article }>()` | Props are read-only; the sample never writes an input. |
| comp.03 | `@Input() set errors(v) { this.list = f(v) }` (an input setter) | `const list = computed(() => f(props.errors))` | A setter runs on every new value; a computed does the same without a watcher. |
| comp.04 | an input copied into a signal (`set articleInput(v) { this.article.set(v) }`) and then updated locally | `const article = ref(props.articleInput)` plus `watch(() => props.articleInput, v => article.value = v)` | The preview updates its own copy after a favourite; a plain `ref(props.x)` alone stops following the parent. |
| comp.05 | `@Output() toggle = new EventEmitter<boolean>()`; `this.toggle.emit(v)` | `const emit = defineEmits<{ toggle: [boolean] }>()`; `emit('toggle', v)` | Declare every event: an undeclared one is also added as a native listener on the root. |
| comp.06 | `<ng-content></ng-content>` | `<slot />` | Projected text keeps the spaces the parent template gives it (check.01). |
| comp.07 | `@if (x) { } @else { }`, `@if (x; as a)` | `v-if` / `v-else`, a `computed` or `<template v-if>` for the alias | Both leave a comment node and nothing else. |
| comp.08 | `@for (a of list; track a.slug) { } @empty { }` | `v-for="a in list" :key="a.slug"` plus a `v-if="!list.length"` sibling for `@empty` | Vue has no `@empty`; the empty message is its own element. |
| comp.09 | `[hidden]="x"` | `:hidden="x"` on the same element | The node must stay in the page (check.05); `v-if` or `v-show` is another DOM. |
| comp.10 | `[ngClass]="{ active: a, disabled: b }"` next to a static `class` | `:class="{ active: a, disabled: b }"` next to the same `class` | Vue merges static and bound classes in the same order. |
| comp.11 | `(click)="f()"`, `(keyup.enter)="addTag()"` | `@click="f()"`, `@keyup.enter="addTag()"` | Same key modifier names. |
| comp.12 | `[innerHTML]="html"` | `v-html="html"` on the same element | Angular sanitises `[innerHTML]` itself; `v-html` does not (pipe.04). |
| comp.13 | a structural directive (`*ifAuthenticated="true"`: `TemplateRef` + `ViewContainerRef`) | `v-if` on a store getter (`v-if="auth.isAuthenticated"`) | A Vue custom directive cannot add or remove its own element; the condition belongs in the template. |
| comp.14 | `*rxLet="tags$; let tags"` (rx-angular) | `v-if="tags !== undefined"` around the block, `tags` a `ref` filled by the request | `rxLet` draws nothing until the stream emits: the sidebar is missing, not empty, while tags load. |
| comp.15 | `ngOnInit` | the body of `<script setup>` or `onMounted` | `<script setup>` runs before the first render, like the constructor plus `ngOnInit`. |
| comp.16 | `ngOnChanges(changes)` reacting to inputs | `watch(() => [props.config, props.currentPage], ..., { immediate: true })` | `immediate` stands for the first `ngOnChanges` call, which runs before the first render. |
| comp.17 | `DestroyRef` + `takeUntilDestroyed` | nothing for a single request; `onUnmounted` to cancel a timer or an `AbortController` | A late answer after the page left must not write into the next page. |
| comp.18 | component `styles` / `styleUrls` (emulated encapsulation) | `<style scoped>` | Same scoping idea: the selector gets an attribute. |
