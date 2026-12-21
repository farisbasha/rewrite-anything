<script setup>
// components/buttons/favorite-btn.component.js + favorite-btn.html. Transcluded content goes into <ng-transclude>
// (rule comp.07); the parent writes AngularJS's <span class="ng-scope"> around top-level text (rule comp.08).
// `article` is bound with '=': the button changes the object it was given (rule comp.03).
import { reactive } from 'vue';
import { useUserStore } from '../../stores/user.js';
import { Articles } from '../../services/articles.js';
import { go } from '../../router/state.js';

const props = defineProps({ article: { type: Object, required: true } });
const User = useUserStore();
const ctrl = reactive({ isSubmitting: undefined });

function submit() {
  ctrl.isSubmitting = true;

  if (!User.current) {
    go('app.register');
    return;
  }

  if (props.article.favorited) {
    Articles.unfavorite(props.article.slug).then(() => {
      ctrl.isSubmitting = false;
      props.article.favorited = false;
      props.article.favoritesCount--;
    });
  } else {
    Articles.favorite(props.article.slug).then(() => {
      ctrl.isSubmitting = false;
      props.article.favorited = true;
      props.article.favoritesCount++;
    });
  }
}
</script>

<template><favorite-btn><button class="btn btn-sm"
  :class="{ 'disabled' : ctrl.isSubmitting,
              'btn-outline-primary': !article.favorited,
              'btn-primary': article.favorited }"
  @click="submit()">
  <i class="ion-heart"></i> <ng-transclude><slot /></ng-transclude>
</button>
</favorite-btn></template>
