import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';

import SignIn from './pages/SignIn.vue';
import SignUp from './pages/SignUp.vue';

/** The first render of the pages that need no data, written into their HTML at build time (scripts/prerender.mjs, dom.19). */
export const pages: Record<string, () => Promise<string>> = {
  'signin.html': () => renderToString(createSSRApp(SignIn)),
  'signup.html': () => renderToString(createSSRApp(SignUp)),
};
