<script setup lang="ts">
// features/profile/components/follow-button.component: signed out, to /login; else follow or unfollow and emit the profile.
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { profiles } from '../api/services';
import type { Profile } from '../api/types';
import { useUserStore } from '../stores/user';

const props = defineProps<{ profile: Profile }>();
const emit = defineEmits<{ toggle: [Profile] }>();
const router = useRouter();
const user = useUserStore();
const isSubmitting = ref(false);

async function toggleFollowing() {
  isSubmitting.value = true;
  if (!user.isAuthenticated) {
    void router.push('/login');
    return;
  }
  try {
    const profile = props.profile.following
      ? await profiles.unfollow(props.profile.username)
      : await profiles.follow(props.profile.username);
    isSubmitting.value = false;
    emit('toggle', profile);
  } catch {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <app-follow-button>
    <button
      class="btn btn-sm action-btn"
      :class="{
        disabled: isSubmitting,
        'btn-outline-secondary': !profile.following,
        'btn-secondary': profile.following,
      }"
      @click="toggleFollowing()"
    >
      <i class="ion-plus-round"></i>
      &nbsp;
      {{ profile.following ? 'Unfollow' : 'Follow' }} {{ profile.username }}
    </button>
  </app-follow-button>
</template>
