<script setup>
// auth/auth.config.js (states app.login and app.register, one controller) + auth.controller.js + auth.html.
// The view is keyed by state, so each state gets its own instance (rule routing.14).
import { reactive } from 'vue';
import { useRoute } from 'vue-router';
import { useUserStore } from '../stores/user.js';
import { go, stateHref } from '../router/state.js';
import { ngModel } from '../lib/ngModel.js';
import ListErrors from '../components/ListErrors.vue';

const route = useRoute();
const User = useUserStore();
const state = route.matched[route.matched.length - 1].meta;

const ctrl = reactive({
  title: state.title,
  authType: state.state.replace('app.', ''),
  formData: undefined,
  isSubmitting: undefined,
  errors: undefined,
});
const loginHref = stateHref(route, 'app.login');
const registerHref = stateHref(route, 'app.register');

function submitForm() {
  ctrl.isSubmitting = true;

  User.attemptAuth(ctrl.authType, ctrl.formData).then(
    () => {
      go('app.home');
    },
    (err) => {
      ctrl.isSubmitting = false;
      ctrl.errors = err.data.errors;
    },
  );
}
</script>

<template><div class="auth-page">
  <div class="container page">
    <div class="row">

      <div class="col-md-6 offset-md-3 col-xs-12">
        <h1 class="text-xs-center">{{ ctrl.title }}</h1>
        <p class="text-xs-center">
          <a :href="loginHref" v-sref
            :class="{ 'ng-hide': !(ctrl.authType === 'register') }">
            Have an account?
          </a>
          <a :href="registerHref" v-sref
            :class="{ 'ng-hide': !(ctrl.authType === 'login') }">
            Need an account?
          </a>
        </p>

        <ListErrors :errors="ctrl.errors" />

        <form @submit.prevent="submitForm()">
          <fieldset :disabled="ctrl.isSubmitting">

            <fieldset class="form-group" :class="{ 'ng-hide': !(ctrl.authType === 'register') }">
              <input class="form-control form-control-lg"
                type="text"
                placeholder="Username"
                v-ng-model="ngModel(ctrl, 'formData.username')" />
            </fieldset>

            <fieldset class="form-group">
              <input class="form-control form-control-lg"
                type="email"
                placeholder="Email"
                v-ng-model="ngModel(ctrl, 'formData.email')" />
            </fieldset>

            <fieldset class="form-group">
              <input class="form-control form-control-lg"
                type="password"
                placeholder="Password"
                v-ng-model="ngModel(ctrl, 'formData.password')" />
            </fieldset>

            <button class="btn btn-lg btn-primary pull-xs-right"
              type="submit">{{ ctrl.title }}</button>

          </fieldset>
        </form>
      </div>

    </div>
  </div>
</div>
</template>
