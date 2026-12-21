<script setup>
// home/home.config.js (state app.home) + home.controller.js + home.html (rule comp.02).
// changeList(): the original broadcasts 'setListTo' to <article-list>, which takes the new configuration and writes it
// back into $ctrl.listConfig through its '=' binding; here the page assigns it and the list watches it (rule comp.12).
import { reactive } from 'vue';
import { AppConstants } from '../config.js';
import { useUserStore } from '../stores/user.js';
import { Tags } from '../services/tags.js';
import { lowercase } from '../lib/filters.js';
import { useShowAuthed } from '../lib/showAuthed.js';
import ArticleList from '../components/article-helpers/ArticleList.vue';

const User = useUserStore();
const showAuthed = useShowAuthed();

const ctrl = reactive({
  appName: AppConstants.appName,
  tagsLoaded: undefined,
  tags: undefined,
  // Set current list to either feed or all, depending on auth status.
  listConfig: { type: User.current ? 'feed' : 'all' },
});

// Get list of all tags
Tags.getAll().then((tags) => {
  ctrl.tagsLoaded = true;
  ctrl.tags = tags;
});

function changeList(newList) {
  ctrl.listConfig = newList;
}
</script>

<template> <div class="home-page">

  <!-- Splash banner that only shows when not logged in -->
  <div class="banner" show-authed="false" :style="showAuthed('false')">
    <div class="container">
      <h1 class="logo-font">{{ lowercase(ctrl.appName) }}</h1>
      <p>A place to share your knowledge.</p>
    </div>
  </div>

  <div class="container page">
    <div class="row">


      <!-- Main view - contains tabs & article list -->
      <div class="col-md-9">
        <!-- Tabs for toggling between feed, article lists -->
        <div class="feed-toggle">
          <ul class="nav nav-pills outline-active">

            <li class="nav-item" show-authed="true" :style="showAuthed('true')">
              <a href="" class="nav-link"
                :class="{ active: ctrl.listConfig.type === 'feed' }"
                @click.prevent="changeList({ type: 'feed' })">
                Your Feed
              </a>
            </li>

            <li class="nav-item">
              <a href="" class="nav-link"
                :class="{ active: ctrl.listConfig.type === 'all' && !ctrl.listConfig.filters }"
                @click.prevent="changeList({ type: 'all' })">
                Global Feed
              </a>
            </li>

            <li class="nav-item" :class="{ 'ng-hide': !(ctrl.listConfig.filters && ctrl.listConfig.filters.tag) }">
              <a href="" class="nav-link active" @click.prevent>
                <i class="ion-pound"></i> {{ctrl.listConfig.filters && ctrl.listConfig.filters.tag}}
              </a>
            </li>

          </ul>
        </div>

        <!-- List the current articles -->
        <ArticleList :limit="10" :list-config="ctrl.listConfig" />

      </div>

      <!-- Sidebar where popular tags are listed -->
      <div class="col-md-3">
        <div class="sidebar">

          <p>Popular Tags</p>

          <div class="tag-list" :class="{ 'ng-hide': !ctrl.tags }">
            <a href="" class="tag-default tag-pill"
              @click.prevent="changeList({ type: 'all', filters: { tag: tagName } })"
              v-for="tagName in ctrl.tags" :key="tagName">{{ tagName }}</a>
          </div>

          <div :class="{ 'ng-hide': ctrl.tagsLoaded }">
            Loading tags...
          </div>

          <div class="post-preview"
            :class="{ 'ng-hide': !(ctrl.tagsLoaded && !(ctrl.tags && ctrl.tags.length)) }">
            No tags are here... yet.
          </div>

        </div>
      </div>

      <!-- End the row & container divs -->
    </div>
  </div>

</div>
</template>
