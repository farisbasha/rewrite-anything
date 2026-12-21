<script setup lang="ts">
// features/settings/settings.component. patchValue from the store's current user (forms.10); the password is dropped from
// the request when empty.
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import type { Errors, User } from '../api/types';
import ListErrors from '../components/ListErrors.vue';
import { useUserStore } from '../stores/user';

const router = useRouter();
const userService = useUserStore();
const settingsForm = reactive({ image: '', username: '', bio: '', email: '', password: '' });
const errors = ref<Errors | null>(null);
const isSubmitting = ref(false);

const user = userService.currentUser;
if (user) {
  settingsForm.image = user.image ?? '';
  settingsForm.username = user.username;
  settingsForm.bio = user.bio ?? '';
  settingsForm.email = user.email;
}

function logout() {
  userService.logout();
}

async function submitForm() {
  isSubmitting.value = true;
  const payload: Partial<User> & { password?: string } = { ...settingsForm };
  if (!payload.password) delete payload.password;
  try {
    const { user: updated } = await userService.update(payload);
    void router.push(`/profile/${encodeURIComponent(updated.username)}`);
  } catch (err) {
    errors.value = err as Errors;
    isSubmitting.value = false;
  }
}
</script>

<template>
  <app-settings-page>
    <div class="settings-page">
      <div class="container page">
        <div class="row">
          <div class="col-md-6 offset-md-3 col-xs-12">
            <h1 class="text-xs-center">Your Settings</h1>

            <ListErrors :errors="errors" />

            <form novalidate @submit.prevent="submitForm()">
              <fieldset :disabled="isSubmitting">
                <fieldset class="form-group">
                  <input
                    v-model="settingsForm.image"
                    class="form-control"
                    type="text"
                    placeholder="URL of profile picture"
                    name="image"
                  />
                </fieldset>

                <fieldset class="form-group">
                  <input
                    v-model="settingsForm.username"
                    class="form-control form-control-lg"
                    type="text"
                    placeholder="Username"
                    name="username"
                  />
                </fieldset>

                <fieldset class="form-group">
                  <textarea
                    v-model="settingsForm.bio"
                    class="form-control form-control-lg"
                    rows="8"
                    placeholder="Short bio about you"
                    name="bio"
                  ></textarea>
                </fieldset>

                <fieldset class="form-group">
                  <input
                    v-model="settingsForm.email"
                    class="form-control form-control-lg"
                    type="email"
                    placeholder="Email"
                    name="email"
                  />
                </fieldset>

                <fieldset class="form-group">
                  <input
                    v-model="settingsForm.password"
                    class="form-control form-control-lg"
                    type="password"
                    placeholder="New Password"
                    name="password"
                  />
                </fieldset>

                <button class="btn btn-lg btn-primary pull-xs-right" type="submit">Update Settings</button>
              </fieldset>
            </form>

            <!-- Line break for logout button -->
            <hr />

            <button class="btn btn-outline-danger" @click="logout()">Or click here to logout.</button>
          </div>
        </div>
      </div>
    </div>
  </app-settings-page>
</template>
