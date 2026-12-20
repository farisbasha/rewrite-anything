<script setup lang="ts">
// core/layout/header.component. `authState$ | async` and `currentUser$ | async` become reads of the store in the template, so
// the header follows every sign-in and sign-out (rxjs.04).
import { defaultImage } from '../lib/pipes';
import { useUserStore } from '../stores/user';
import NavLink from './NavLink.vue';

const user = useUserStore();
</script>

<template>
  <app-layout-header>
    <nav class="navbar navbar-light">
      <div class="container">
        <NavLink class="navbar-brand" to="/"><img src="assets/conduit-logo.svg" alt="Conduit" class="navbar-logo" /></NavLink>

        <!-- Show this for logged out users -->
        <ul v-if="user.authState === 'unauthenticated'" class="nav navbar-nav pull-xs-right">
          <li class="nav-item">
            <NavLink class="nav-link" to="/">{{ ' Home ' }}</NavLink>
          </li>

          <li class="nav-item">
            <NavLink class="nav-link" to="/login" active>{{ ' Sign in ' }}</NavLink>
          </li>

          <li class="nav-item">
            <NavLink class="nav-link nav-signup" to="/register" active>{{ ' Sign up ' }}</NavLink>
          </li>
        </ul>

        <!-- Show this for logged in users -->
        <ul v-if="user.authState === 'authenticated'" class="nav navbar-nav pull-xs-right">
          <li class="nav-item">
            <NavLink class="nav-link" to="/" active exact>{{ ' Home ' }}</NavLink>
          </li>

          <li class="nav-item">
            <NavLink class="nav-link" to="/editor" active>
              <i class="ion-compose"></i>&nbsp;New Article
            </NavLink>
          </li>

          <li class="nav-item">
            <NavLink class="nav-link" to="/settings" active>
              <i class="ion-gear-a"></i>&nbsp;Settings
            </NavLink>
          </li>

          <li v-if="user.currentUser" class="nav-item">
            <NavLink class="nav-link" :to="`/profile/${encodeURIComponent(user.currentUser.username)}`" active>
              <img :src="defaultImage(user.currentUser.image)" class="user-pic" />
              {{ user.currentUser.username }}
            </NavLink>
          </li>
        </ul>

        <!-- Show this when auth is temporarily unavailable (server error) -->
        <ul v-if="user.authState === 'unavailable'" class="nav navbar-nav pull-xs-right">
          <li class="nav-item">
            <NavLink class="nav-link" to="/" active exact>{{ ' Home ' }}</NavLink>
          </li>

          <li class="nav-item">
            <NavLink class="nav-link" to="/editor" active>
              <i class="ion-compose"></i>&nbsp;New Article
            </NavLink>
          </li>

          <li class="nav-item">
            <NavLink class="nav-link" to="/settings" active>
              <i class="ion-gear-a"></i>&nbsp;Settings
            </NavLink>
          </li>

          <li class="nav-item">
            <span class="nav-link" title="Auth unavailable - retrying automatically">
              <i class="ion-load-c"></i>&nbsp;Connecting...
            </span>
          </li>
        </ul>

        <!-- Show this while loading auth state -->
        <ul v-if="user.authState === 'loading'" class="nav navbar-nav pull-xs-right">
          <li class="nav-item">
            <NavLink class="nav-link" to="/">{{ ' Home ' }}</NavLink>
          </li>
          <li class="nav-item">
            <span class="nav-link">Loading...</span>
          </li>
        </ul>
      </div>
    </nav>
  </app-layout-header>
</template>
