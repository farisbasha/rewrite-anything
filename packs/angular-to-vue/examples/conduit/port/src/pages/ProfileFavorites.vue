<script setup lang="ts">
// features/profile/components/profile-favorites.component: the profile is fetched again, then the list filtered by `favorited`.
import { ref } from 'vue';
import { useRoute } from 'vue-router';
import { profiles } from '../api/services';
import type { ArticleListConfig, Profile } from '../api/types';
import ArticleList from '../components/ArticleList.vue';

const route = useRoute();
const profile = ref<Profile | null>(null);
const config = ref<ArticleListConfig | null>(null);

void profiles.get(String(route.params.username)).then((p) => {
  profile.value = p;
  config.value = { type: 'all', filters: { favorited: p.username } };
});
</script>

<template>
  <app-profile-favorites><ArticleList v-if="config" :limit="10" :config="config" /></app-profile-favorites>
</template>
