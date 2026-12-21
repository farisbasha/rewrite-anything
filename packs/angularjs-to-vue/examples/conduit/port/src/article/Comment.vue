<script setup>
// article/comment.component.js + comment.html. `canModify` is decided once, when the component is made. The parent's
// `delete-cb` expression (`$ctrl.deleteComment(cmt.id, $index)`) moves into its listener of the `deleteCb` event
// (rule comp.04).
import { useRoute } from 'vue-router';
import { useUserStore } from '../stores/user.js';
import { stateHref } from '../router/state.js';
import { longDate } from '../lib/filters.js';

const props = defineProps({ data: { type: Object, required: true } });
const emit = defineEmits(['deleteCb']);
const route = useRoute();
const User = useUserStore();

const canModify = User.current ? User.current.username === props.data.author.username : false;
const profileHref = stateHref(route, 'app.profile.main', { username: props.data.author.username });
</script>

<template><comment><div class="card">
  <div class="card-block">
    <p class="card-text">{{ data.body }}</p>
  </div>
  <div class="card-footer">
    <a class="comment-author" :href="profileHref" v-sref>
      <img :src="data.author.image || undefined" class="comment-author-img" />
    </a>
    &nbsp;
    <a class="comment-author" :href="profileHref" v-sref>{{ data.author.username }}</a>
    <span class="date-posted">{{ longDate(data.createdAt) }}</span>
    <span class="mod-options" :class="{ 'ng-hide': !canModify }">
      <i class="ion-trash-a" @click="emit('deleteCb')"></i>
    </span>
  </div>
</div>
</comment></template>
