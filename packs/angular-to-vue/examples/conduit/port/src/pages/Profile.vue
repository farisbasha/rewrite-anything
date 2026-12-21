<script setup lang="ts">
// features/profile/pages/profile. The profile request, then combineLatest of it with the user (switchMap, rxjs.05): own
// profile shows Edit Profile Settings, another one the follow button. Child routes render in the nested outlet.
import { getCurrentScope, ref, watch } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import { profiles } from '../api/services';
import type { Errors, Profile } from '../api/types';
import FollowButton from '../components/FollowButton.vue';
import ListErrors from '../components/ListErrors.vue';
import NavLink from '../components/NavLink.vue';
import { defaultImage } from '../lib/pipes';
import { useUserStore } from '../stores/user';

const route = useRoute();
const userService = useUserStore();
const profile = ref<Profile | null>(null);
const isUser = ref(false);
const errors = ref<Errors | null>(null);
const scope = getCurrentScope();

void (async () => {
  let p: Profile;
  try {
    p = await profiles.get(String(route.params.username));
  } catch (error) {
    // the original stores `error.errors` (the inner object), so the list it draws is empty: kept as it is
    errors.value = ((error as Errors).errors || { error: ['Failed to load profile'] }) as unknown as Errors;
    return;
  }
  scope?.run(() =>
    watch(
      () => userService.currentUser,
      (user) => {
        profile.value = p;
        isUser.value = p.username === user?.username;
      },
      { immediate: true },
    ),
  );
})();

function onToggleFollowing(p: Profile) {
  profile.value = p;
}
const link = (...parts: string[]) => `/profile/${parts.map(encodeURIComponent).join('/')}`;
</script>

<template>
  <app-profile-page>
    <div class="profile-page">
      <div v-if="errors" class="container">
        <div class="row">
          <div class="col-xs-12 col-md-10 offset-md-1">
            <ListErrors :errors="errors" />
          </div>
        </div>
      </div>
      <template v-if="profile">
        <div class="user-info">
          <div class="container">
            <div class="row">
              <div class="col-xs-12 col-md-10 offset-md-1">
                <img :src="defaultImage(profile.image)" class="user-img" />
                <h4>{{ profile.username }}</h4>
                <p>{{ profile.bio ?? '' }}</p>
                <FollowButton v-if="!isUser" :profile="profile" @toggle="onToggleFollowing" />
                <NavLink v-if="isUser" to="/settings" class="btn btn-sm btn-outline-secondary action-btn">
                  <i class="ion-gear-a"></i> Edit Profile Settings
                </NavLink>
              </div>
            </div>
          </div>
        </div>

        <div class="container">
          <div class="row">
            <div class="col-xs-12 col-md-10 offset-md-1">
              <div class="articles-toggle">
                <ul class="nav nav-pills outline-active">
                  <li class="nav-item">
                    <NavLink class="nav-link" active exact :to="link(profile.username)">
                      My Posts
                    </NavLink>
                  </li>
                  <li class="nav-item">
                    <NavLink class="nav-link" active exact :to="link(profile.username, 'favorites')">
                      Favorited Posts
                    </NavLink>
                  </li>
                </ul>
              </div>

              <router-outlet></router-outlet>
              <RouterView v-slot="{ Component, route: child }">
                <component :is="Component" :key="child.matched[1]?.path" />
              </RouterView>
            </div>
          </div>
        </div>
      </template>
    </div>
  </app-profile-page>
</template>
