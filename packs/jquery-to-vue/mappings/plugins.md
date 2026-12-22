---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://vuejs.org/api/composition-api-lifecycle.html
---
# Replacing jQuery plugins

A plugin is a library that writes its own DOM. To keep the page the same, the port must render that DOM, so first read what the
plugin renders in the built original, not its options. The sample has one plugin, the Bootstrap 4 carousel (`carousel.01`).

| id | Situation | Do | Why |
|---|---|---|---|
| plugins.01 | Any plugin | Capture the original's DOM for every state the plugin is in (empty, filled, open, closed) before choosing | The options do not say which wrappers, classes and generated ids end up in the page. |
| plugins.02 | The plugin's stylesheet is the look (`bootstrap.min.css`, `datatables.min.css`) | Keep the stylesheet unchanged and render the class names it styles | Rewriting the look is a second migration. |
| plugins.03 | A Vue version of the same library exists | Use it only after a capture shows the same DOM | A wrapper of the same name often renders other markup. |
| plugins.04 | The plugin's part is small (a carousel, one modal, a pager) | Write the component and render the plugin's DOM from state | Fewer moving parts than a wrapper; the check proves the markup. |
| plugins.05 | A large plugin (a grid with editing, a tree, a rich editor) | Wrap it: a template ref, create it in `onMounted`, destroy it in `onBeforeUnmount` | In `onBeforeUnmount` "the component instance is still fully functional", so the plugin's own `destroy` can still reach its element. Without it, listeners and timers leak. *Docs only.* |
| plugins.06 | A wrapped plugin that changes its own DOM | Keep that DOM out of Vue's render: an empty element owned by the plugin, nothing inside it in the template | Vue patches what it rendered; a plugin that moved those nodes leaves Vue patching nodes that are gone. *Docs only.* |
| plugins.07 | A wrapped plugin whose options come from state | `watch` the state and call the plugin's update method | Creating the plugin again on each change loses its own state (the sort column, the open node). *Docs only.* |
| plugins.08 | A timer or a document listener started by the component (an automatic slide, a click outside) | Clear it in `onUnmounted` | "Use this hook to clean up manually created side effects such as timers, DOM event listeners". |
| carousel.01 | Bootstrap 4 carousel (`data-ride="carousel"`, `.carousel-control-next`) | Render `.carousel`, `.carousel-item.active` and the indicators from an index `ref`; move `active` on the arrows; keep the 5 s automatic slide | Bootstrap's `interval` default is 5000 ms; "The `.active` class needs to be added to one of the slides". The sample's home page. The automatic slide is not compared (the flow captures in less than 5 s). |
| modal.01 | Bootstrap `$('#m').modal('show')` | State `open`, and render what Bootstrap writes: `display: block` and `.show` on the modal, `modal-open` on `body`, a `.modal-backdrop` element | Bootstrap "adds `.modal-open` to the `<body>`" and "generates a `.modal-backdrop`": both sit outside the modal's markup. *Docs only.* |
| validation.01 | jQuery Validation (`$('form').validate()`) messages | Render the same `label.error` elements after the same events (`keyup`, `focusout`, submit) | *Docs only*: the sample uses the browser's `required`. |
