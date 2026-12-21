<script setup>
// article/article.config.js (state app.article, url '/article/:slug', resolve `article`) + article.controller.js +
// article.html (rules comp.02, routing.07). The article comes resolved from the transition (route.meta.$locals); it is
// made reactive here because <article-actions> (twice), <favorite-btn> and <follow-btn> change it in place ('=' bindings,
// rule comp.03) and every view of it follows.
import { reactive } from 'vue';
import { useRoute } from 'vue-router';
import { useUserStore } from '../stores/user.js';
import { Comments } from '../services/comments.js';
import { setPageTitle } from '../lib/pageTitle.js';
import { stateHref } from '../router/state.js';
import { renderMarkdown } from '../lib/markdown.js';
import { hashKey } from '../lib/hashKey.js';
import { ngModel } from '../lib/ngModel.js';
import { useShowAuthed } from '../lib/showAuthed.js';
import ListErrors from '../components/ListErrors.vue';
import ArticleActions from './ArticleActions.vue';
import ArticleComment from './Comment.vue';

const route = useRoute();
const User = useUserStore();
const showAuthed = useShowAuthed();

const ctrl = reactive({
  article: route.meta.$locals.article,
  currentUser: User.current,
  comments: undefined,
  commentForm: undefined,
});

setPageTitle(ctrl.article.title);

// $sce.trustAsHtml(marked(body, { sanitize: true })): raw HTML in the markdown is escaped (rule http.05, lib/markdown.js)
ctrl.article.body = renderMarkdown(ctrl.article.body);

Comments.getAll(ctrl.article.slug).then((comments) => (ctrl.comments = comments));

resetCommentForm();

function resetCommentForm() {
  // a new object: the textarea is emptied (rule forms.11)
  ctrl.commentForm = {
    isSubmitting: false,
    body: '',
    errors: [],
  };
}

function addComment() {
  ctrl.commentForm.isSubmitting = true;

  Comments.add(ctrl.article.slug, ctrl.commentForm.body).then(
    (comment) => {
      ctrl.comments.unshift(comment);
      resetCommentForm();
    },
    (err) => {
      ctrl.commentForm.isSubmitting = false;
      ctrl.commentForm.errors = err.data.errors;
    },
  );
}

function deleteComment(commentId, index) {
  Comments.destroy(commentId, ctrl.article.slug).then(() => {
    ctrl.comments.splice(index, 1);
  });
}

// <list-errors from="$ctrl.commentForm.errors">: the original's bug, kept (rule check.08). `from` is not a binding of
// list-errors (its binding is `errors`), so the comment form's errors are never shown; the attribute stays on the element.

const loginHref = stateHref(route, 'app.login');
const registerHref = stateHref(route, 'app.register');
</script>

<template><div class="article-page">

  <!-- Banner for article title, action buttons -->
  <div class="banner">
    <div class="container">

      <h1>{{ ctrl.article.title }}</h1>

      <div class="article-meta">
        <!-- Show author info + favorite & follow buttons -->
        <ArticleActions :article="ctrl.article" />

      </div>

    </div>
  </div>



  <!-- Main view. Contains article html and comments -->
  <div class="container page">

    <!-- Article's HTML & tags rendered here -->
    <div class="row article-content">
      <div class="col-xs-12">

        <div v-html="ctrl.article.body"></div>

        <ul class="tag-list">
          <li class="tag-default tag-pill tag-outline"
            v-for="tag in ctrl.article.tagList" :key="hashKey(tag)">
            {{ tag }}
          </li>
        </ul>

      </div>
    </div>

    <hr />

    <div class="article-actions">

      <!-- Show author info + favorite & follow buttons -->
      <ArticleActions :article="ctrl.article" />

    </div>

    <!-- Comments section -->
    <div class="row">
      <div class="col-xs-12 col-md-8 offset-md-2">

        <div show-authed="true" :style="showAuthed('true')">
          <ListErrors from="$ctrl.commentForm.errors" />
          <form class="card comment-form" @submit.prevent="addComment()">
            <fieldset :disabled="ctrl.commentForm.isSubmitting">
              <div class="card-block">
                <textarea class="form-control"
                  placeholder="Write a comment..."
                  rows="3"
                  v-ng-model="ngModel(ctrl, 'commentForm.body')"></textarea>
              </div>
              <div class="card-footer">
                <img :src="(ctrl.currentUser && ctrl.currentUser.image) || undefined" class="comment-author-img" />
                <button class="btn btn-sm btn-primary" type="submit">
                 Post Comment
                </button>
              </div>
            </fieldset>
          </form>
        </div>

        <div show-authed="false" :style="showAuthed('false')">
          <a :href="loginHref" v-sref>Sign in</a> or <a :href="registerHref" v-sref>sign up</a> to add comments on this article.
        </div>

        <ArticleComment v-for="(cmt, index) in ctrl.comments" :key="hashKey(cmt)"
          :data="cmt"
          @delete-cb="deleteComment(cmt.id, index)" />


      </div>
    </div>

  </div>



</div>
</template>
