---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://api.jquery.com/fadeIn/
---
# Show, hide and fades

jQuery shows and hides by writing `display` and animates `opacity` itself, timed with `Date.now()`. Vue shows and hides with
`v-show` or `v-if` and animates with `<Transition>` and CSS. The end state and the timing differ unless you choose. The sample's
dashboard switches three panels with `fadeIn` and `fadeOut` (`fade.01` to `fade.04`).

| id | jQuery | Vue | Why |
|---|---|---|---|
| fade.01 | `.show()`, `.hide()`, `.fadeIn()`, `.fadeOut()` on an element that stays in the page | `v-show` | "an element with `v-show` will always be rendered and remain in the DOM; `v-show` only toggles the `display` CSS property", as jQuery does. `v-if` removes it: selectors, form values and refs inside it are gone. |
| fade.02 | Markup that starts hidden with `style="display: none"` | `v-show="false"` as the first state, no inline style in the template | Both write `display: none`; an inline style in the template as well fights `v-show`. |
| fade.03 | `fadeIn()` / `fadeOut()` with no duration | 400 ms, "swing" easing (`0.5 - cos(p * PI) / 2`) | jQuery: "the default duration of 400 milliseconds", easing "default: swing"; `'fast'` is 200 ms and `'slow'` 600 ms. A CSS `ease` curve over another duration shows other frames, and a flow that waits a fixed time can catch another frame. |
| fade.04 | `$('#a').fadeOut(); $('#b').fadeIn();` in one handler | Two `<Transition>`s (or one per panel) that run at the same time; never `mode="out-in"` | jQuery runs both at once: for 400 ms both panels are on screen. `mode="out-in"` waits for the leave "and the entering element ... only ... after", 800 ms in all, and the layout jumps in between. |
| fade.05 | The end state after a fade: `display: none` after `fadeOut`, no inline style after `fadeIn` | Let `v-show` write `display` and the transition remove its classes; check the element after the fade | A hand-written fade that leaves `opacity: 1` or `display: block` changes the tree; the structure check reads inline styles. |
| fade.06 | `fadeIn()` on a shown element, `fadeOut()` on a hidden one | Nothing happens | jQuery skips it; a component that replays the animation flashes the panel. |
| fade.07 | A fade timed with JavaScript (`requestAnimationFrame`, `Date.now()`) in a `<Transition>` | `:css="false"` with `@enter` / `@leave` and call `done` | "this also prevents CSS rules from accidentally interfering with the transition"; without `done` the leave never ends and `display: none` is never written. |
| fade.08 | `slideUp()`, `slideDown()`, `animate({...})` | A `<Transition>` with JavaScript hooks that animate the same properties over the same duration | CSS cannot animate `height: auto`; a CSS-only slide jumps at the end. *Docs only.* |
| fade.09 | `.toggle()` / `.is(':visible')` used as state | A boolean `ref` | Reading visibility from the DOM in Vue reads the frame before the next render. *Docs only.* |
| fade.10 | A rule of this file that the port relies on (`fade.03`, `fade.04`) | Add a flow state that captures while the fade runs (a `wait` of about half the duration after the click), with `"clock": "running"` | Measured: a fade-in started 400 ms late (`out-in`) passed every check of the job board's flow, which captures 900 ms after the click (hosted run 51165982593, `out-in-fades`). An end-state capture cannot see timing. |
