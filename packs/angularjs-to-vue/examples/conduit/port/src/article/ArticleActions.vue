<script setup>
// article/article-actions.component.js + article-actions.html. `canModify` is decided once, when the component is made,
// from the signed-in user, as the controller's constructor does. The article is the page's reactive object ('=' binding,
// rule comp.03): <favorite-btn> and <follow-btn> change it and both <article-actions> of the page follow.
// The transcluded content of <favorite-btn> starts with a non-blank text node, which AngularJS 1.5 wraps in
// <span class="ng-scope"> (rule comp.08); the whitespace-only text after the counter is not wrapped.
import { reactive } from 'vue';
import { useRoute } from 'vue-router';
import { useUserStore } from '../stores/user.js';
import { Articles } from '../services/articles.js';
import { go, stateHref } from '../router/state.js';
import ArticleMeta from '../components/article-helpers/ArticleMeta.vue';
import FollowBtn from '../components/buttons/FollowBtn.vue';
import FavoriteBtn from '../components/buttons/FavoriteBtn.vue';

const props = defineProps({ article: { type: Object, required: true } });
const route = useRoute();
const User = useUserStore();

const ctrl = reactive({
  canModify: User.current ? User.current.username === props.article.author.username : false,
  isDeleting: undefined,
});

function deleteArticle() {
  ctrl.isDeleting = true;
  Articles.destroy(props.article.slug).then(
    () => go('app.home'),
    () => go('app.home'),
  );
}

const editorHref = (slug) => stateHref(route, 'app.editor', { slug });
</script>

<template><article-actions><ArticleMeta :article="article">

  <span :class="{ 'ng-hide': !ctrl.canModify }">
    <a class="btn btn-sm btn-outline-secondary"
      :href="editorHref(article.slug)" v-sref>
      <i class="ion-edit"></i> Edit Article
    </a>

    <button class="btn btn-sm btn-outline-danger"
      :class="{disabled: ctrl.isDeleting}"
      @click="deleteArticle()">
      <i class="ion-trash-a"></i> Delete Article
    </button>
  </span>

  <span :class="{ 'ng-hide': ctrl.canModify }">
    <FollowBtn :user="article.author" />
    <FavoriteBtn :article="article"><span class="ng-scope">
      {{ article.favorited ? 'Unfavorite' : 'Favorite' }} Article </span><span class="counter">({{article.favoritesCount}})</span>
    </FavoriteBtn>
  </span>

</ArticleMeta>
</article-actions></template>
