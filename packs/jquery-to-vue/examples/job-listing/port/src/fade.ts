/**
 * jQuery's `fadeIn` / `fadeOut` as the JavaScript hooks of a `<Transition :css="false">` around a `v-show` element (fade.01,
 * fade.07): opacity eased with "swing" over 400 ms (fade.03), timed with `Date.now()` on animation frames like jQuery, and the same
 * end state (fade.05): `v-show` writes `display: none` once a fade-out is done, and no opacity is left inline after either fade.
 * Two transitions started in one handler run at the same time, as jQuery's do (fade.04). A fade started on an element whose fade is
 * still running replaces it.
 */
const runs = new WeakMap<Element, number>();

function fade(el: Element, from: number, to: number, done: () => void) {
  const style = (el as HTMLElement).style;
  const id = (runs.get(el) ?? 0) + 1;
  runs.set(el, id);
  const start = Date.now();
  style.opacity = String(from);
  const frame = () => {
    if (runs.get(el) !== id) return;
    const p = Math.min(1, (Date.now() - start) / 400);
    if (p < 1) {
      style.opacity = String(from + (to - from) * (0.5 - Math.cos(p * Math.PI) / 2));
      requestAnimationFrame(frame);
    } else {
      style.removeProperty('opacity');
      done();
    }
  };
  requestAnimationFrame(frame);
}

export const fadeIn = (el: Element, done: () => void) => fade(el, 0, 1, done);
export const fadeOut = (el: Element, done: () => void) => fade(el, 1, 0, done);
/** A cancelled fade stops changing opacity; the fade that replaced it takes over. */
export const stopFade = (el: Element) => runs.set(el, (runs.get(el) ?? 0) + 1);
