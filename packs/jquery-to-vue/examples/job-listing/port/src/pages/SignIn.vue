<script setup lang="ts">
import { request, type User } from '../api';
import PublicNav from '../components/PublicNav.vue';
import SiteFooter from '../components/SiteFooter.vue';
import { serverOnly } from '../mount';

// The original reads the fields when the form is sent (`$('#username').val()`). This page is prerendered and hydrated (dom.19),
// so its inputs carry no `v-model`: the values are read from the form at submit, as the original reads them.
const value = (form: HTMLFormElement, name: string) => (form.elements.namedItem(name) as HTMLInputElement).value;

async function submit(e: Event) {
  const form = e.currentTarget as HTMLFormElement;
  const userName = value(form, 'username');
  const password = value(form, 'password');
  const users = await request<User[]>('GET', '/users');
  if (!users) return;
  const found = users.find((u) => u.userName === userName && u.password === password);
  if (found?.is_admin) {
    localStorage.setItem('jsonServerUser', JSON.stringify(found));
    window.location.href = 'dashboard.html';
  } else {
    window.alert('You are unauthorized to proceed');
  }
}
</script>

<template>
    <PublicNav />
  <main>
      <div class="form-wrapper" style="transform: translate(0, 60%)">
        <form id="signinForm" @submit.prevent="submit">
          <h3>
            Sign In
          </h3>
          <p>
            <label for="username">Username</label>
            <input class="user-input" type="text" name="username" id="username" required>
          </p>
          <p>
            <label for="password">Password</label>
            <input class="user-input" type="password" name="password" id="password" required>
          </p>
          <p>
            <input type="submit" v-bind="serverOnly({ value: 'Signin' })">
          </p>
        </form>
      </div>
    </main>
    <SiteFooter />
</template>
