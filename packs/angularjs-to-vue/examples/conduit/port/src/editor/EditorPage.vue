<script setup>
// editor/editor.config.js (state app.editor, url '/editor/:slug', resolves auth + article) + editor.controller.js +
// editor.html. The resolved article (or null) comes from the transition (rule routing.06).
import { reactive } from 'vue';
import { useRoute } from 'vue-router';
import { Articles } from '../services/articles.js';
import { go } from '../router/state.js';
import { ngModel } from '../lib/ngModel.js';
import ListErrors from '../components/ListErrors.vue';

const route = useRoute();
const article = route.meta.$locals.article;

const ctrl = reactive({
  article: !article ? { title: '', description: '', body: '', tagList: [] } : article,
  tagField: undefined,
  isSubmitting: undefined,
  errors: undefined,
});

function addTag() {
  if (!ctrl.article.tagList.includes(ctrl.tagField)) {
    ctrl.article.tagList.push(ctrl.tagField);
    ctrl.tagField = '';
  }
}

function removeTag(tagName) {
  ctrl.article.tagList = ctrl.article.tagList.filter((slug) => slug != tagName);
}

function submit() {
  ctrl.isSubmitting = true;

  Articles.save(ctrl.article).then(
    (newArticle) => {
      go('app.article', { slug: newArticle.slug });
    },
    (err) => {
      ctrl.isSubmitting = false;
      ctrl.errors = err.data.errors;
    },
  );
}
</script>

<template><div class="editor-page">
  <div class="container page">
    <div class="row">
      <div class="col-md-10 offset-md-1 col-xs-12">

        <ListErrors :errors="ctrl.errors" />

        <form @submit.prevent>
          <fieldset :disabled="ctrl.isSubmitting">

            <fieldset class="form-group">
              <input class="form-control form-control-lg"
                v-ng-model="ngModel(ctrl, 'article.title')"
                type="text"
                placeholder="Article Title" />
            </fieldset>

            <fieldset class="form-group">
              <input class="form-control"
                v-ng-model="ngModel(ctrl, 'article.description')"
                type="text"
                placeholder="What's this article about?" />
            </fieldset>

            <fieldset class="form-group">
              <textarea class="form-control"
                rows="8"
                v-ng-model="ngModel(ctrl, 'article.body')"
                placeholder="Write your article (in markdown)"></textarea>
            </fieldset>

            <fieldset class="form-group">
              <input class="form-control"
                type="text"
                placeholder="Enter tags"
                v-ng-model="ngModel(ctrl, 'tagField')"
                @keyup="$event.keyCode == 13 && addTag()" />

              <div class="tag-list">
                <span v-for="(tag, index) in ctrl.article.tagList" :key="index"
                  class="tag-default tag-pill">
                  <i class="ion-close-round" @click="removeTag(tag)"></i>
                  {{ tag }}
                </span>
              </div>
            </fieldset>

            <button class="btn btn-lg pull-xs-right btn-primary" type="button" @click="submit()">
              Publish Article
            </button>

          </fieldset>
        </form>

      </div>
    </div>
  </div>
</div>
</template>
