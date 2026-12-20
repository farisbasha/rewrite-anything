<script setup lang="ts">
// features/article/pages/editor. The article form and the tag field as reactive state; (keyup.enter) adds a tag (comp.11).
// With a slug, the article and the user are loaded together and a visitor who is not the author goes home.
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { articles } from '../api/services';
import type { Errors } from '../api/types';
import ListErrors from '../components/ListErrors.vue';
import { useUserStore } from '../stores/user';

const route = useRoute();
const router = useRouter();
const userService = useUserStore();
const tagList = ref<string[]>([]);
const articleForm = reactive({ title: '', description: '', body: '' });
const tagField = ref('');
const errors = ref<Errors | null>(null);
const isSubmitting = ref(false);
const slug = route.params.slug ? String(route.params.slug) : undefined;

if (slug) {
  void (async () => {
    // combineLatest of the article and GET /user (which also refreshes the stored user, as getCurrentUser does)
    const [article] = await Promise.all([articles.get(slug), userService.getCurrentUser()]);
    const user = userService.currentUser;
    if (user && user.username === article.author.username) {
      tagList.value = article.tagList;
      articleForm.title = article.title;
      articleForm.description = article.description;
      articleForm.body = article.body;
    } else {
      void router.push('/');
    }
  })();
}

function addTag() {
  // only add tag if it does not exist yet
  const tag = tagField.value;
  if (tag != null && tag.trim() !== '' && tagList.value.indexOf(tag) < 0) tagList.value = [...tagList.value, tag];
  // clear the input
  tagField.value = '';
}

function removeTag(tagName: string) {
  tagList.value = tagList.value.filter((tag) => tag !== tagName);
}

async function submitForm() {
  isSubmitting.value = true;
  // update any single tag
  addTag();
  const articleData = { ...articleForm, tagList: tagList.value };
  try {
    const article = slug ? await articles.update({ ...articleData, slug }) : await articles.create(articleData);
    void router.push(`/article/${article.slug}`);
  } catch (err) {
    errors.value = err as Errors;
    isSubmitting.value = false;
  }
}
</script>

<template>
  <app-editor-page>
    <div class="editor-page">
      <div class="container page">
        <div class="row">
          <div class="col-md-10 offset-md-1 col-xs-12">
            <ListErrors :errors="errors" />

            <form novalidate @submit.prevent>
              <fieldset :disabled="isSubmitting">
                <fieldset class="form-group">
                  <input
                    v-model="articleForm.title"
                    class="form-control form-control-lg"
                    name="title"
                    type="text"
                    placeholder="Article Title"
                  />
                </fieldset>

                <fieldset class="form-group">
                  <input
                    v-model="articleForm.description"
                    class="form-control"
                    name="description"
                    type="text"
                    placeholder="What's this article about?"
                  />
                </fieldset>

                <fieldset class="form-group">
                  <textarea
                    v-model="articleForm.body"
                    class="form-control"
                    name="body"
                    rows="8"
                    placeholder="Write your article (in markdown)"
                  ></textarea>
                </fieldset>

                <fieldset class="form-group">
                  <input v-model="tagField" class="form-control" type="text" placeholder="Enter tags" @keyup.enter="addTag()" />
                  <div class="tag-list">
                    <span v-for="tag in tagList" :key="tag" class="tag-default tag-pill">
                      <i class="ion-close-round" @click="removeTag(tag)"></i>{{ ` ${tag} ` }}
                    </span>
                  </div>
                </fieldset>

                <button class="btn btn-lg pull-xs-right btn-primary" type="button" @click="submitForm()">
                  Publish Article
                </button>
              </fieldset>
            </form>
          </div>
        </div>
      </div>
    </div>
  </app-editor-page>
</template>
