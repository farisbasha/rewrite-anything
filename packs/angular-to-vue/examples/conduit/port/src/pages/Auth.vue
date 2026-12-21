<script setup lang="ts">
// core/auth/auth.component: one page for /login and /register. The FormGroup becomes a reactive object, its validity a
// computed over Validators.required (forms.01 to forms.05, forms.09); the form keeps `novalidate` (forms.06).
import { computed, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { Errors } from '../api/types';
import ListErrors from '../components/ListErrors.vue';
import NavLink from '../components/NavLink.vue';
import { emailInvalid, required } from '../lib/validators';
import { useUserStore } from '../stores/user';

const route = useRoute();
const router = useRouter();
const userService = useUserStore();

// route.snapshot.url.at(-1).path
const authType = route.path.split('/').filter(Boolean).at(-1) ?? '';
const title = authType === 'login' ? 'Sign in' : 'Sign up';
const errors = ref<Errors | null>({ errors: {} });
const isSubmitting = ref(false);
// addControl('username') only on /register: the control exists for the sign-up form alone
const authForm = reactive(authType === 'register' ? { email: '', password: '', username: '' } : { email: '', password: '' });
const valid = computed(() => Object.values(authForm).every((v) => required(v)));

async function submitForm() {
  // Same check and message as the API, before any request (Validators.email called by hand)
  if (emailInvalid(authForm.email)) {
    errors.value = { errors: { email: 'is invalid' } };
    return;
  }
  isSubmitting.value = true;
  errors.value = { errors: {} };
  try {
    if (authType === 'login') await userService.login({ ...authForm } as { email: string; password: string });
    else await userService.register({ ...authForm } as { email: string; password: string; username: string });
    void router.push('/');
  } catch (err) {
    errors.value = err as Errors;
    isSubmitting.value = false;
  }
}
</script>

<template>
  <app-auth-page>
    <div class="auth-page">
      <div class="container page">
        <div class="row">
          <div class="col-md-6 offset-md-3 col-xs-12">
            <h1 class="text-xs-center">{{ title }}</h1>
            <p class="text-xs-center">
              <NavLink v-if="authType === 'register'" to="/login">Have an account?</NavLink>

              <NavLink v-if="authType === 'login'" to="/register">Need an account?</NavLink>
            </p>
            <ListErrors :errors="errors" />
            <form novalidate @submit.prevent="submitForm()">
              <fieldset :disabled="isSubmitting">
                <fieldset class="form-group">
                  <input
                    v-if="authType === 'register'"
                    v-model="(authForm as { username: string }).username"
                    name="username"
                    placeholder="Username"
                    class="form-control form-control-lg"
                    type="text"
                  />
                </fieldset>
                <fieldset class="form-group">
                  <input
                    v-model="authForm.email"
                    name="email"
                    placeholder="Email"
                    class="form-control form-control-lg"
                    type="email"
                  />
                </fieldset>
                <fieldset class="form-group">
                  <input
                    v-model="authForm.password"
                    name="password"
                    placeholder="Password"
                    class="form-control form-control-lg"
                    type="password"
                  />
                </fieldset>
                <button class="btn btn-lg btn-primary pull-xs-right" :disabled="!valid" type="submit">{{ ` ${title} ` }}</button>
              </fieldset>
            </form>
          </div>
        </div>
      </div>
    </div>
  </app-auth-page>
</template>
