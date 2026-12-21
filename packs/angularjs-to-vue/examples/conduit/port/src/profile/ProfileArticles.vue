<script setup>
// profile/profile-articles.controller.js + profile-articles.html: the view of the child states app.profile.main and
// app.profile.favorites (one controller, the list filtered by author or by favourites). The profile is the parent
// state's resolve, which the child reads as ui-router injects it.
import { reactive } from 'vue';
import { useRoute } from 'vue-router';
import { setPageTitle } from '../lib/pageTitle.js';
import ArticleList from '../components/article-helpers/ArticleList.vue';

const route = useRoute();
const profile = route.meta.$locals.profile;
const profileState = route.matched[route.matched.length - 1].meta.state.replace('app.profile.', '');

// Both favorites and author articles require the 'all' type
const ctrl = reactive({ listConfig: { type: 'all' } });

// `main` state's filter should be by author
if (profileState === 'main') {
  ctrl.listConfig.filters = { author: profile.username };
  setPageTitle('@' + profile.username);
} else if (profileState === 'favorites') {
  ctrl.listConfig.filters = { favorited: profile.username };
  setPageTitle(`Articles favorited by ${profile.username}`);
}
</script>

<template><ArticleList :limit="5" :list-config="ctrl.listConfig" />
</template>
