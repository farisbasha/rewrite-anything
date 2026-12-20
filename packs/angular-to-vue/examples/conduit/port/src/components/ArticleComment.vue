<script setup lang="ts">
// features/article/components/article-comment.component. canModify$ (the user stream mapped to "is the author") is a computed.
import { computed } from 'vue';
import type { Comment } from '../api/types';
import { defaultImage, longDate } from '../lib/pipes';
import { useUserStore } from '../stores/user';
import NavLink from './NavLink.vue';

const props = defineProps<{ comment: Comment }>();
const emit = defineEmits<{ delete: [boolean] }>();
const user = useUserStore();
const canModify = computed(() => user.currentUser?.username === props.comment.author.username);
const profile = (name: string) => `/profile/${encodeURIComponent(name)}`;
</script>

<template>
  <app-article-comment>
    <div v-if="comment" class="card">
      <div class="card-block">
        <p class="card-text">{{ ` ${comment.body} ` }}</p>
      </div>
      <div class="card-footer">
        <NavLink class="comment-author" :to="profile(comment.author.username)">
          <img :src="defaultImage(comment.author.image)" class="comment-author-img" />
        </NavLink>
        &nbsp;
        <NavLink class="comment-author" :to="profile(comment.author.username)">{{ ` ${comment.author.username} ` }}</NavLink>
        <span class="date-posted">{{ ` ${longDate(comment.createdAt)} ` }}</span>
        <span v-if="canModify" class="mod-options">
          <i class="ion-trash-a" @click="emit('delete', true)"></i>
        </span>
      </div>
    </div>
  </app-article-comment>
</template>
