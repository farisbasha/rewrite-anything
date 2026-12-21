<script setup>
// components/buttons/follow-btn.component.js + follow-btn.html. `user` is bound with '=': the button changes the
// object it was given (rule comp.03).
import { reactive } from 'vue';
import { useUserStore } from '../../stores/user.js';
import { Profile } from '../../services/profile.js';
import { go } from '../../router/state.js';

const props = defineProps({ user: { type: Object, required: true } });
const User = useUserStore();
const ctrl = reactive({ isSubmitting: undefined });

function submit() {
  ctrl.isSubmitting = true;

  if (!User.current) {
    go('app.register');
    return;
  }

  // If following already, unfollow
  if (props.user.following) {
    Profile.unfollow(props.user.username).then(() => {
      ctrl.isSubmitting = false;
      props.user.following = false;
    });

    // Otherwise, follow them
  } else {
    Profile.follow(props.user.username).then(() => {
      ctrl.isSubmitting = false;
      props.user.following = true;
    });
  }
}
</script>

<template><follow-btn><button
  class="btn btn-sm action-btn"
  :class="{ 'disabled': ctrl.isSubmitting,
              'btn-outline-secondary': !user.following,
              'btn-secondary': user.following }"
  @click="submit()">
  <i class="ion-plus-round"></i>
  &nbsp;
  {{ user.following ? 'Unfollow' : 'Follow' }} {{ user.username }}
</button>
</follow-btn></template>
