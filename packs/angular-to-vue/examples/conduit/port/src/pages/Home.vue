<script setup lang="ts">
// features/article/pages/home. Routes "/" and "/tag/:tag" share this page; ?feed=following is the signed-in feed, ?page=n the
// page. combineLatest over the user, the params and the query becomes one immediate watcher (rxjs.05, routing.04).
import { ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { tags as tagsService } from '../api/services';
import type { ArticleListConfig } from '../api/types';
import ArticleList from '../components/ArticleList.vue';
import NavLink from '../components/NavLink.vue';
import { useIfAuthenticated } from '../lib/if-authenticated';
import { useUserStore } from '../stores/user';

const route = useRoute();
const router = useRouter();
const user = useUserStore();
const showSignedOut = useIfAuthenticated(false);
const showSignedIn = useIfAuthenticated(true);

const listConfig = ref<ArticleListConfig>({ type: 'all', filters: {} });
const currentPage = ref(1);
const isFollowingFeed = ref(false);

// tags$ through *rxLet: nothing is drawn until the answer; tap() sets the loaded flag with the data (comp.14, rxjs.08)
const tags = ref<string[] | undefined>(undefined);
const tagsLoaded = ref(false);
void tagsService.getAll().then((t) => {
  tagsLoaded.value = true;
  tags.value = t;
});

watch(
  () => [user.currentUser, route.params.tag, route.query.feed, route.query.page] as const,
  ([currentUser, tag, feed, pageParam]) => {
    const isAuthenticated = !!currentUser;
    const page = pageParam ? Number.parseInt(String(pageParam), 10) : 1;

    // If feed=following but not authenticated, redirect to login
    if (feed === 'following' && !isAuthenticated) {
      void router.push('/login');
      return;
    }

    let type: string;
    let filters: { tag?: string } = {};
    if (tag) {
      type = 'all';
      filters = { tag: String(tag) };
    } else if (feed === 'following') {
      type = 'feed';
    } else {
      type = 'all';
    }

    currentPage.value = page;
    listConfig.value = { type, filters };
    isFollowingFeed.value = type === 'feed';
  },
  { immediate: true },
);

function onPageChange(page: number) {
  const query: { page?: string; feed?: string } = {};
  // Preserve feed param if present
  const currentFeed = route.query.feed;
  if (currentFeed) query.feed = String(currentFeed);
  // Only add page param if not page 1
  if (page > 1) query.page = String(page);
  void router.push({ path: route.path, query });
}
</script>

<template>
  <app-home-page>
    <div class="home-page">
      <div v-if="showSignedOut" class="banner">
        <div class="container">
          <h1 class="logo-font"><img src="assets/conduit-logo.svg" alt="Conduit" class="banner-logo" /></h1>
          <p>
            This is the
            <a href="https://github.com/realworld-apps/angular-realworld-example-app">Angular frontend</a> demo from the
            <a href="https://github.com/realworld-apps/realworld">Realworld</a> project.<br />
            This demo is connected to a demo backend that enforces session isolation.
          </p>
        </div>
      </div>

      <div class="container page">
        <div class="row">
          <div class="col-md-9">
            <div class="feed-toggle">
              <ul class="nav nav-pills outline-active">
                <li v-if="showSignedIn" class="nav-item">
                  <NavLink class="nav-link" :class="{ active: listConfig.type === 'feed' }" to="/?feed=following">
                    Your Feed
                  </NavLink>
                </li>
                <li class="nav-item">
                  <NavLink class="nav-link" :class="{ active: listConfig.type === 'all' && !listConfig.filters.tag }" to="/">
                    Global Feed
                  </NavLink>
                </li>
                <li class="nav-item" :hidden="!listConfig.filters.tag">
                  <a class="nav-link active"><i class="ion-pound"></i>{{ ` ${listConfig.filters.tag ?? ''} ` }}</a>
                </li>
              </ul>
            </div>

            <ArticleList
              :limit="10"
              :config="listConfig"
              :current-page="currentPage"
              :is-following-feed="isFollowingFeed"
              @page-change="onPageChange"
            />
          </div>

          <div v-if="tags !== undefined" class="col-md-3">
            <div class="sidebar">
              <p>Popular Tags</p>

              <div class="tag-list">
                <NavLink v-for="tag in tags" :key="tag" class="tag-default tag-pill" :to="`/tag/${encodeURIComponent(tag)}`">{{ ` ${tag} ` }}</NavLink>
              </div>

              <div :hidden="tagsLoaded">Loading tags...</div>

              <div :hidden="!tagsLoaded || tags.length > 0">No tags are here... yet.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </app-home-page>
</template>

<style scoped>
.nav-link {
  cursor: pointer;
}

.tag-pill {
  cursor: pointer;
}
</style>
