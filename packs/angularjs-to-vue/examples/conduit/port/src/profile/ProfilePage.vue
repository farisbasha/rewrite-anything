<script setup>
// profile/profile.config.js (abstract state app.profile, url '/@:username', resolve `profile`) + profile.controller.js +
// profile.html (rules comp.02, routing.07, routing.09). The profile comes resolved from the transition; it is made
// reactive because <follow-btn> changes it in place ('=' binding, rule comp.03). The child states' views are drawn in
// the inner <div ui-view>, keyed so that a child view is made again exactly when ui-router would make it again.
import { reactive } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import { useUserStore } from '../stores/user.js';
import { stateHref, stateIncludes } from '../router/state.js';
import FollowBtn from '../components/buttons/FollowBtn.vue';

const route = useRoute();
const User = useUserStore();

const ctrl = reactive({ profile: route.meta.$locals.profile, isUser: undefined });

if (User.current) {
  // profile.controller.js line 8 logs the resolved profile when someone is signed in; kept (the console is compared).
  console.log(route.meta.$locals.profile);
  ctrl.isUser = User.current.username === ctrl.profile.username;
} else {
  ctrl.isUser = false;
}

const settingsHref = stateHref(route, 'app.settings');
const mainHref = stateHref(route, 'app.profile.main', { username: ctrl.profile.username });
const favoritesHref = stateHref(route, 'app.profile.favorites', { username: ctrl.profile.username });
// ui-sref-active="active" ($state.includes with the link's params). On "My Articles" the template also has a static
// class "active", which ui-sref-active removes while the state is not included: the class is computed from the state only.
const active = (name) => stateIncludes(route, name, { username: ctrl.profile.username });
</script>

<template><div class="profile-page">

  <!-- User's basic info & action buttons -->
  <div class="user-info">
    <div class="container">
      <div class="row">
        <div class="col-xs-12 col-md-10 offset-md-1">

          <img :src="ctrl.profile.image || undefined" class="user-img" />
          <h4>{{ ctrl.profile.username }}</h4>
          <p>{{ ctrl.profile.bio }}</p>

          <a :href="settingsHref" v-sref
            class="btn btn-sm btn-outline-secondary action-btn"
            :class="{ 'ng-hide': !ctrl.isUser }">
            <i class="ion-gear-a"></i> Edit Profile Settings
          </a>

          <FollowBtn :user="ctrl.profile" :class="{ 'ng-hide': ctrl.isUser }" />

        </div>
      </div>
    </div>
  </div>

  <!-- Container where User's posts & favs are list w/ toggle tabs -->
  <div class="container">
    <div class="row">

      <div class="col-xs-12 col-md-10 offset-md-1">

        <!-- Tabs for switching between author articles & favorites -->
        <div class="articles-toggle">
          <ul class="nav nav-pills outline-active">

            <li class="nav-item">
              <a class="nav-link"
                :class="{ active: active('app.profile.main') }"
                :href="mainHref" v-sref>
                My Articles
              </a>
            </li>

            <li class="nav-item">
              <a class="nav-link"
                :class="{ active: active('app.profile.favorites') }"
                :href="favoritesHref" v-sref>
                Favorited Articles
              </a>
            </li>

          </ul>
        </div>

        <!-- List of articles -->
        <div ui-view><RouterView v-slot="{ Component, route: r }"><component :is="Component" :key="r.meta.$views[2]" /></RouterView></div>


      </div>

    <!-- End row & container divs -->
    </div>
  </div>

</div>
</template>
