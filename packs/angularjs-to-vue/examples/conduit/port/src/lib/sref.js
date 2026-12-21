// The ui-sref directive's behaviour on an <a>: its href is bound in the template (stateHref), this directive adds the
// click hook ($state.go on a plain left click, the default action prevented), as ui-router 0.4.3's clickHook does.
import { srefClick } from '../router/state.js';

export const vSref = {
  mounted(el) {
    el.addEventListener('click', srefClick);
  },
  beforeUnmount(el) {
    el.removeEventListener('click', srefClick);
  },
};
