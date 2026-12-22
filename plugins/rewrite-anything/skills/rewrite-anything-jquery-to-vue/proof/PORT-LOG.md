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

## Turned into rules

- dom.03: from entry 2
- dom.02: from entry 3
- fade.04: from entry 4
- pre-port.05: from entry 4

## Not turned into rules

- Entry 1: the choice of this application, not a rule of the pair.
- Entry 5: a property of the judge, not of the pair.
- Entry 6: how this proof was run, not a rule.
