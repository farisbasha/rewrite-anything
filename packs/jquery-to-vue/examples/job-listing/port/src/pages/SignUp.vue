<script setup lang="ts">
import { request, type User } from '../api';
import PublicNav from '../components/PublicNav.vue';
import SiteFooter from '../components/SiteFooter.vue';
import { serverOnly } from '../mount';

// Prerendered and hydrated (dom.19): the fields are read from the form at submit, as the original's `$('#x').val()` does.
const value = (form: HTMLFormElement, name: string) => (form.elements.namedItem(name) as HTMLInputElement).value;

async function submit(e: Event) {
  const form = e.currentTarget as HTMLFormElement;
  const firstName = value(form, 'first_name');
  const lastName = value(form, 'last_name');
  const userName = value(form, 'username');
  const password = value(form, 'password');
  // the same JSON text and key order as the original's JSON.stringify({ firstName, lastName, userName, is_admin, password }) (ajax.05)
  const newUserData = JSON.stringify({ firstName, lastName, userName, is_admin: false, password });
  if (!firstName || !lastName || !userName || !password) window.alert('All fields are required');
  else if (password.length < 6) window.alert('Password must be mininum of 6');
  else {
    // `$.ajax({ url: '/users?userName=x', method: 'GET', data: userName })` appends the string data to the query: `&x` (ajax.04)
    const found = await request<User[]>('GET', `/users?userName=${userName}&${userName}`);
    if (!found) return;
    if (found.length) {
      window.alert('Username already exist');
      return;
    }
    const created = await request<User>('POST', '/users', newUserData, true);
    if (!created) return;
    localStorage.setItem('jsonServerUser', JSON.stringify(created));
    window.location.href = 'dashboard.html';
  }
}
</script>

<template>
  <PublicNav />
  <main>
    <div class="form-wrapper" style="transform: translate(0, 40%)">
      <form id="signupForm" @submit.prevent="submit">
        <h3>
          Sign Up
        </h3>
        <p>
          <label for="first_name">First Name</label>
          <input class="user-input" type="text" name="first_name" id="first_name" required>
        </p>
        <p>
          <label for="last_name">Last Name</label>
          <input class="user-input" type="text" name="last_name" id="last_name" required>
        </p>
        <p>
          <label for="username">Username</label>
          <input class="user-input" type="text" name="username" id="username" required>
        </p>
        <p>
          <label for="password">Password</label>
          <input class="user-input" type="password" name="password" id="password" required>
        </p>
        <p>
          <input type="submit" v-bind="serverOnly({ value: 'Signup' })">
        </p>
      </form>
    </div>
    <SiteFooter />
  </main>
</template>
