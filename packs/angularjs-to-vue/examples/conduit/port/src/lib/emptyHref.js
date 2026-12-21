// angular.js 1.5.11 htmlAnchorDirective: a click on an <a> whose href attribute is empty is cancelled by a native listener
// on the element (`element.on('click', ...)`, rule forms.08). Used where an ancestor has a Vue click handler (the
// pagination's <li ng-click>): a Vue `@click.prevent` on the <a> would set the event's Vue timestamp, and Vue's runtime-dom
// skips a handler whose attach time is not earlier than that timestamp (invoker `e._vts <= invoker.attached`), which is
// every handler when the clock does not move (PORT-LOG entry 12). A native listener leaves the event to Vue untouched.
function cancelEmptyHref(event) {
  if (!event.currentTarget.getAttribute('href')) event.preventDefault();
}

export const vEmptyHref = {
  mounted(el) {
    el.addEventListener('click', cancelEmptyHref);
  },
  beforeUnmount(el) {
    el.removeEventListener('click', cancelEmptyHref);
  },
};
