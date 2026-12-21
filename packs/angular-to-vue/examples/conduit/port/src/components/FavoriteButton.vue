<script setup lang="ts">
// features/article/components/favorite-button.component. The switchMap over isAuthenticated becomes one read of the store
// in the click handler (rxjs.07): signed out, to /register; else favourite or unfavourite, then emit the new state.
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { articles } from '../api/services';
import type { Article } from '../api/types';
import { useUserStore } from '../stores/user';

const props = defineProps<{ article: Article }>();
const emit = defineEmits<{ toggle: [boolean] }>();
const router = useRouter();
const user = useUserStore();
const isSubmitting = ref(false);

async function toggleFavorite() {
  isSubmitting.value = true;
  if (!user.isAuthenticated) {
    void router.push('/register');
    return;
  }
  try {
    if (!props.article.favorited) await articles.favorite(props.article.slug);
    else await articles.unfavorite(props.article.slug);
    isSubmitting.value = false;
    emit('toggle', !props.article.favorited);
  } catch {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <!-- no space between the icon and the slot: Angular drops that whitespace-only node (check.01) -->
  <app-favorite-button>
    <button
      class="btn btn-sm"
      :class="{
        disabled: isSubmitting,
        'btn-outline-primary': !article.favorited,
        'btn-primary': article.favorited,
      }"
      @click="toggleFavorite()"
    >
      <i class="ion-heart"></i><slot />
    </button>
  </app-favorite-button>
</template>
