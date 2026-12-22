import { type Component, createApp, createSSRApp } from 'vue';

/**
 * Each page renders into its <body>, as the original's markup sits directly in <body>: no wrapper element (dom.02). `mount`
 * replaces what the body held (the page's script tag), as the original's own scripts leave the markup in place.
 */
export const mount = (page: Component) => createApp(page).mount(document.body);

/**
 * For a page whose first render needs no data (sign-in, sign-up): the build writes that render into the page's HTML
 * (src/prerender.ts, scripts/prerender.mjs) and Vue hydrates it (dom.19).
 */
export const hydrate = (page: Component) => createSSRApp(page).mount(document.body);

const onServer = typeof document === 'undefined';

/**
 * Attributes that only the server render writes. While hydrating, Vue sets `value` on every <input> again (it forces `value` on
 * inputs), which for a submit input rewrites its label after the page was drawn. Bound with `v-bind`, an object without the key on
 * the client gives hydration nothing to write.
 */
export const serverOnly = (attrs: Record<string, string>): Record<string, string> => (onServer ? attrs : {});
