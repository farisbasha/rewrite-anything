<script setup>
// settings/settings.config.js (state app.settings, ensureAuthIs(true)) + settings.controller.js + settings.html
import { reactive } from 'vue';
import { useUserStore } from '../stores/user.js';
import { go } from '../router/state.js';
import { ngModel } from '../lib/ngModel.js';
import ListErrors from '../components/ListErrors.vue';

const User = useUserStore();

const ctrl = reactive({
  formData: {
    email: User.current.email,
    bio: User.current.bio,
    image: User.current.image,
    username: User.current.username,
  },
  isSubmitting: undefined,
  errors: undefined,
  logout: () => User.logout(),
});

function submitForm() {
  ctrl.isSubmitting = true;
  User.update(ctrl.formData).then(
    (user) => {
      go('app.profile.main', { username: user.username });
    },
    (err) => {
      ctrl.isSubmitting = false;
      ctrl.errors = err.data.errors;
    },
  );
}
</script>

<template><div class="settings-page">
  <div class="container page">
    <div class="row">
      <div class="col-md-6 offset-md-3 col-xs-12">

        <h1 class="text-xs-center">Your Settings</h1>

        <ListErrors :errors="ctrl.errors" />

        <form @submit.prevent="submitForm()">
          <fieldset :disabled="ctrl.isSubmitting">

            <fieldset class="form-group">
              <input class="form-control"
                type="text"
                placeholder="URL of profile picture"
                v-ng-model="ngModel(ctrl, 'formData.image')" />
            </fieldset>

            <fieldset class="form-group">
              <input class="form-control form-control-lg"
                type="text"
                placeholder="Username"
                v-ng-model="ngModel(ctrl, 'formData.username')" />
            </fieldset>

            <fieldset class="form-group">
              <textarea class="form-control form-control-lg"
                rows="8"
                placeholder="Short bio about you"
                v-ng-model="ngModel(ctrl, 'formData.bio')"></textarea>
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
                placeholder="New Password"
                v-ng-model="ngModel(ctrl, 'formData.password')" />
            </fieldset>

            <button class="btn btn-lg btn-primary pull-xs-right"
              type="submit">
              Update Settings
            </button>

          </fieldset>
        </form>

        <!-- Line break for logout button -->
        <hr />

        <button class="btn btn-outline-danger"
          @click="ctrl.logout()">
          Or click here to logout.
        </button>

      </div>
    </div>
  </div>
</div>
</template>
