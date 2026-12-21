// app.routes.ts and features/profile/profile.routes.ts (routing.01 to routing.08). Same addresses, lazy pages, the same guards.
// No catch-all route: the original has none, so an unknown address draws the layout around an empty outlet (routing.05).
import { ref } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import { useUserStore } from './stores/user';

const Home = () => import('./pages/Home.vue');
const Auth = () => import('./pages/Auth.vue');
const Editor = () => import('./pages/Editor.vue');

// requireAuth: signed in, or a redirect to /login (a UrlTree in Angular, a returned location here)
const requireAuth = () => useUserStore().isAuthenticated || '/login';
// the guard of /login and /register: false cancels the navigation (routing.07)
const requireGuest = () => !useUserStore().isAuthenticated;

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Home },
    { path: '/tag/:tag', component: Home },
    { path: '/login', component: Auth, beforeEnter: requireGuest },
    { path: '/register', component: Auth, beforeEnter: requireGuest },
    { path: '/settings', component: () => import('./pages/Settings.vue'), beforeEnter: requireAuth },
    {
      path: '/profile/:username',
      component: () => import('./pages/Profile.vue'),
      children: [
        { path: '', component: () => import('./pages/ProfileArticles.vue') },
        { path: 'favorites', component: () => import('./pages/ProfileFavorites.vue') },
      ],
    },
    { path: '/editor', component: Editor, beforeEnter: requireAuth },
    { path: '/editor/:slug', component: Editor, beforeEnter: requireAuth },
    { path: '/article/:slug', component: () => import('./pages/Article.vue') },
  ],
});

// Router.navigated: false until a navigation ends with a matched route. RouterLinkActive does not mark any link before that, so
// after a cancelled first navigation (login-signed-in) or an address no route matches, no link is drawn active (check.11).
export const navigated = ref(false);
router.afterEach((to, _from, failure) => {
  if (!failure && to.matched.length) navigated.value = true;
});

export default router;
