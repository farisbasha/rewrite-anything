# Port log: jquery-to-vue

Written while preparing the pre-registration and, later, during the port. The first entries came before any port file.

## What I read

- This repository: AGENTS.md, the pack cards in harness/contrib/pack/ and pack-web.md, docs/packs/STYLE.md, packs/wanted.yaml
  (jquery-to-vue), the whole jquery-to-react pack (its rules, proof folder, port log, planted defects and React port of this
  application), the web capture page script (src/modes/app/drivers/web/page-script.ts) and the prerequisite check
  (src/core/packs/done.ts).
- The original at fc2b91ef: the five pages of public/ and app.js, index.js, single.js, dashboard.js.
- Upstream: the jQuery API pages for `jQuery.ajax`, `jQuery.getJSON`, `.serialize` and `.fadeIn`; the Bootstrap 4 carousel and modal
  pages; the Vue guide pages on lifecycle, conditional rendering, forms, event handling, reactivity, composables and `<Transition>`,
  the Vue lifecycle and application API pages; Pinia's core concepts.

## Log

1. The wanted catalogue's sample is the TodoMVC jQuery example: one page, no request, no fade. The job board that jquery-to-react
   proved was chosen instead, with its pin, mock, placeholders and flow copied byte for byte, so both pairs are judged on one reference.
2. The original's links in the navigation are separated by line breaks only (`index.html`, `<a>Home</a>⏎<a>Sign In</a>`). Vue's
   default template compiler removes "whitespace characters between elements that contain newlines" (application API page): the
   links would touch. Written down before the port as `dom.03`.
3. `app.mount` "will replace any existing DOM nodes inside the container": mounting on `<body>` drops the page's script tags and
   static markup, so the template must hold all of `<body>`. Written down as `dom.02`.
4. The dashboard switches panels with `$('#a').fadeOut(); $('#b').fadeIn();` in one handler: both run at once for 400 ms. Vue's
   `mode="out-in"` runs them one after the other. Written down as `fade.04`; the flow's waits (900 ms after a switch) cover one
   400 ms fade, not two in a row.
5. The page script that reads the element tree skips comments and whitespace-only text (page-script.ts), so Vue's `<!--v-if-->`
   placeholders and the empty text anchors of fragments do not change the tree; their effect on pixels is to be measured.
6. The capture machine: this pair's first capture is the hosted preview (GitHub-hosted ubuntu); the machine that wrote the
   pre-registration has no browser budget. The pre-registration says so.

7. Port written whole before any comparison (pre-registration), each page's template pasted from the original's markup with
   `whitespace: 'preserve'`. The built sign-in page shows that even with 'preserve' Vue writes each whitespace-only run between
   elements as one space (dist/signin.html: `</span> <span class="float-right"><a href="index.html">Home</a> <a ...`): the browser
   draws a run and one space the same, so `dom.03` holds as written.
8. The carousel's indicators: Bootstrap leaves `class=""` on an indicator that lost `active`, and none on one that never had it. A
   `:class` binding writes `class=""` on every element (Vue normalises `undefined` to an empty string and sets `className`), so the
   indicators get their attributes from an object with `v-bind` that leaves the key out. Rule `dom.20`.
9. Sign-in and sign-up are prerendered and hydrated (`dom.19`). Vue forces `value` on every `<input>` while hydrating (Vue 3.5.48, `@vue/runtime-core` prod build,
   `hydrateElement`: `forcePatch = type === "input" || type === "option"`, then `patchProp` for every key ending in `value`), which would rewrite the submit label after the first paint, the cause
   of jquery-to-react's `dom.24`; and a `:value` that is `undefined` on the client would clear the label. The submit inputs take
   `value` from an object that only the server render fills (`serverOnly`, `src/mount.ts`). Rule `dom.21`.
10. The prerendered pages' fields are read from the form at submit, not with `v-model`: the server render of `v-model` writes a
    `value` attribute the original does not have (`@vue/compiler-ssr` compiles it to `ssrRenderAttr("value", x)`, which gives
    ` value=""` for an empty string). The dashboard, mounted on the client only, uses `v-model` (`dom.04`). Rule `dom.21`.
11. `#job_id` is a hidden input with no value until a job is opened; `:value` would write `value=""` at mount. It is written by hand
    from a template ref, as `$('#job_id').val(id)` does. Rule `dom.22`.
12. The dashboard's panels are `v-show` elements inside `<Transition :css="false">` with JavaScript hooks that fade like jQuery
    (`src/fade.ts`): three transitions, so the table's fade-out and the form's fade-in run at once (`fade.04`, `fade.07`).
13. Built with vue-tsc, Vite 6.4.6, Vue 3.5.48 and @vitejs/plugin-vue 5.2.4 (node 22, macOS) before any capture; no browser was run.
14. First complete hosted preview (run 51159815564, GitHub-hosted ubuntu, Chrome 159.0.8154.58, judge and port at the branch):
    36 of 36, structure, replica at the original's noise floor (0 px) and console, nothing changed after it. The port's own two
    captures at phone size differed once ("noise: galaxy-a22-5g/port captures differ (attempt 1)"), and the capture step took them
    again; the run does not say which state. Kept as it is.
15. Second hosted preview of the same port (run 51165974717): 36 of 36, noise floor 0 px, and no retry of the port's captures.
    Entry 14's retry did not come back; not explained.
16. Planted defects (hosted run 51165982593): 11 of 16 caught, control passes. `out-in-fades` (the fade-in started after the
    fade-out, as `mode="out-in"` does) was missed: both versions end before the flow's capture 900 ms after the click. A timing rule
    is only proven by a state captured while the fades run.

## Turned into rules

- dom.03: from entry 2
- dom.02: from entry 3
- fade.04: from entry 4
- pre-port.05: from entry 4
- dom.03: from entry 7
- dom.20: from entry 8
- dom.21: from entries 9 and 10
- dom.22: from entry 11
- fade.04: from entry 12
- fade.07: from entry 12
- fade.10: from entry 16

## Not turned into rules

- Entry 1: the choice of this application, not a rule of the pair.
- Entry 5: a property of the judge, not of the pair.
- Entry 6: how this proof was run, not a rule.
- Entry 13: a build, not a rule.
- Entries 14 and 15: results, not rules.
