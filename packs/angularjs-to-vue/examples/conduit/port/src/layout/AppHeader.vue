<script setup>
// layout/header.component.js + header.html. ui-sref hrefs without parameters are computed once, when the header is
// linked; ui-sref-active follows every state change ($state.includes) (rules routing.11, routing.12, check.06).
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { AppConstants } from '../config.js';
import { useUserStore } from '../stores/user.js';
import { stateHref, stateIncludes } from '../router/state.js';
import { lowercase } from '../lib/filters.js';
import { useShowAuthed } from '../lib/showAuthed.js';

const route = useRoute();
const user = useUserStore();
const showAuthed = useShowAuthed();
const appName = AppConstants.appName;

const href = {
  home: stateHref(route, 'app.home'),
  login: stateHref(route, 'app.login'),
  register: stateHref(route, 'app.register'),
  editor: stateHref(route, 'app.editor'),
  settings: stateHref(route, 'app.settings'),
};
const profileParams = computed(() => ({ username: user.current ? user.current.username : undefined }));
const profileHref = computed(() => stateHref(route, 'app.profile.main', profileParams.value));
const active = (name, params) => stateIncludes(route, name, params);
</script>

<template><app-header><nav class="navbar navbar-light">
  <div class="container">

    <a class="navbar-brand"
      :href="href.home" v-sref>{{ lowercase(appName) }}</a>

    <!-- Show this for logged out users -->
    <ul show-authed="false"
      class="nav navbar-nav pull-xs-right" :style="showAuthed('false')">

      <li class="nav-item">
        <a class="nav-link"
          :class="{ active: active('app.home') }"
          :href="href.home" v-sref>
          Home
        </a>
      </li>

      <li class="nav-item">
        <a class="nav-link"
          :class="{ active: active('app.login') }"
          :href="href.login" v-sref>
          Sign in
        </a>
      </li>

      <li class="nav-item">
        <a class="nav-link"
          :class="{ active: active('app.register') }"
          :href="href.register" v-sref>
          Sign up
        </a>
      </li>

    </ul>

    <!-- Show this for logged in users -->
    <ul show-authed="true"
      class="nav navbar-nav pull-xs-right" :style="showAuthed('true')">

      <li class="nav-item">
        <a class="nav-link"
          :class="{ active: active('app.home') }"
          :href="href.home" v-sref>
          Home
        </a>
      </li>

      <li class="nav-item">
        <a class="nav-link"
          :class="{ active: active('app.editor') }"
          :href="href.editor" v-sref>
          <i class="ion-compose"></i>&nbsp;New Article
        </a>
      </li>

      <li class="nav-item">
        <a class="nav-link"
          :class="{ active: active('app.settings') }"
          :href="href.settings" v-sref>
          <i class="ion-gear-a"></i>&nbsp;Settings
        </a>
      </li>

      <li class="nav-item">
        <a class="nav-link"
          :class="{ active: active('app.profile.main', profileParams) }"
          :href="profileHref" v-sref>
          <img :src="(user.current && user.current.image) || undefined" class="user-pic" />
          {{ user.current ? user.current.username : '' }}
        </a>
      </li>

    </ul>


  </div>
</nav>
</app-header></template>
