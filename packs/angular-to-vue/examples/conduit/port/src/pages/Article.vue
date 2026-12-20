<script setup lang="ts">
// features/article/pages/article. combineLatest of the article, its comments and the user: the two requests once, then the
// page follows the user (rxjs.05). catchError shows the error and draws nothing else (rxjs.11).
import { getCurrentScope, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { articles, comments as commentsService } from '../api/services';
import type { Article, Comment, Errors, Profile, User } from '../api/types';
import ArticleComment from '../components/ArticleComment.vue';
import ArticleMeta from '../components/ArticleMeta.vue';
import FavoriteButton from '../components/FavoriteButton.vue';
import FollowButton from '../components/FollowButton.vue';
import ListErrors from '../components/ListErrors.vue';
import NavLink from '../components/NavLink.vue';
import { useIfAuthenticated } from '../lib/if-authenticated';
import { defaultImage, markdown } from '../lib/pipes';
import { useUserStore } from '../stores/user';

const route = useRoute();
const router = useRouter();
const userService = useUserStore();
const showSignedIn = useIfAuthenticated(true);
const showSignedOut = useIfAuthenticated(false);

const article = ref<Article | null>(null);
const currentUser = ref<User | null>(null);
const comments = ref<Comment[]>([]);
const canModify = ref(false);
const errors = ref<Errors | null>(null);
const commentControl = ref('');
const commentFormErrors = ref<Errors | null>(null);
const deleteCommentErrors = ref<Errors | null>(null);
const isSubmitting = ref(false);
const isDeleting = ref(false);
// `a.body | markdown | async`: empty until the pipe's promise settles (pipe.04, pipe.05)
const bodyHtml = ref('');

const slug = String(route.params.slug);
const scope = getCurrentScope();
void (async () => {
  let loaded: [Article, Comment[]];
  try {
    loaded = await Promise.all([articles.get(slug), commentsService.getAll(slug)]);
  } catch (err) {
    // the original stores `err.errors` (the inner object), so the list it draws is empty: kept as it is
    errors.value = ((err as Errors).errors || { error: ['Failed to load article'] }) as unknown as Errors;
    return;
  }
  const [a, c] = loaded;
  // the watcher belongs to this page, so it stops when the page goes (takeUntilDestroyed)
  scope?.run(() =>
  watch(
    () => userService.currentUser,
    (user) => {
      article.value = a;
      comments.value = c;
      currentUser.value = user;
      canModify.value = user?.username === a.author.username;
    },
    { immediate: true },
  ),
  );
})();

watch(
  () => article.value?.body,
  async (body) => {
    bodyHtml.value = body === undefined ? '' : await markdown(body);
  },
);

const profileLink = (name: string) => `/profile/${encodeURIComponent(name)}`;

function onToggleFavorite(favorited: boolean) {
  const a = article.value;
  if (!a) return;
  article.value = { ...a, favorited, favoritesCount: favorited ? a.favoritesCount + 1 : a.favoritesCount - 1 };
}

function toggleFollowing(profile: Profile) {
  const a = article.value;
  if (!a) return;
  article.value = { ...a, author: { ...a.author, following: profile.following } };
}

async function deleteArticle() {
  const a = article.value;
  if (!a) return;
  isDeleting.value = true;
  await articles.delete(a.slug);
  void router.push('/');
}

async function addComment() {
  const a = article.value;
  if (!a) return;
  isSubmitting.value = true;
  commentFormErrors.value = null;
  try {
    const comment = await commentsService.add(a.slug, commentControl.value);
    comments.value = [comment, ...comments.value];
    commentControl.value = '';
    isSubmitting.value = false;
  } catch (err) {
    isSubmitting.value = false;
    commentFormErrors.value = err as Errors;
  }
}

async function deleteComment(comment: Comment) {
  const a = article.value;
  if (!a) return;
  deleteCommentErrors.value = null;
  try {
    await commentsService.delete(comment.id, a.slug);
    comments.value = comments.value.filter((item) => item !== comment);
  } catch (err) {
    deleteCommentErrors.value = err as Errors;
  }
}
</script>

<template>
  <app-article-page>
    <div class="article-page">
      <div v-if="errors" class="container">
        <div class="row">
          <div class="col-md-12">
            <ListErrors :errors="errors" />
          </div>
        </div>
      </div>
      <template v-if="article">
        <div class="banner">
          <div class="container">
            <h1>{{ article.title }}</h1>

            <ArticleMeta :article="article">
              <span v-if="canModify">
                <NavLink class="btn btn-sm btn-outline-secondary" :to="`/editor/${article.slug}`">
                  <i class="ion-edit"></i> Edit Article
                </NavLink>

                <button class="btn btn-sm btn-outline-danger" :class="{ disabled: isDeleting }" @click="deleteArticle()">
                  <i class="ion-trash-a"></i> Delete Article
                </button>
              </span>
              <span v-else>
                <FollowButton :profile="article.author" @toggle="toggleFollowing" />

                <FavoriteButton :article="article" @toggle="onToggleFavorite">{{ ` ${article.favorited ? 'Unfavorite' : 'Favorite'} Article ` }}<span class="counter">({{ article.favoritesCount }})</span></FavoriteButton>
              </span>
            </ArticleMeta>
          </div>
        </div>

        <div class="container page">
          <div class="row article-content">
            <div class="col-md-12">
              <div v-html="bodyHtml"></div>

              <ul class="tag-list">
                <li v-for="tag in article.tagList" :key="tag" class="tag-default tag-pill tag-outline">{{ ` ${tag} ` }}</li>
              </ul>
            </div>
          </div>

          <hr />

          <div class="article-actions">
            <ArticleMeta :article="article">
              <span v-if="canModify">
                <NavLink class="btn btn-sm btn-outline-secondary" :to="`/editor/${article.slug}`">
                  <i class="ion-edit"></i> Edit Article
                </NavLink>

                <button class="btn btn-sm btn-outline-danger" :class="{ disabled: isDeleting }" @click="deleteArticle()">
                  <i class="ion-trash-a"></i> Delete Article
                </button>
              </span>
              <span v-else>
                <FollowButton :profile="article.author" @toggle="toggleFollowing" />

                <FavoriteButton :article="article" @toggle="onToggleFavorite">{{ ` ${article.favorited ? 'Unfavorite' : 'Favorite'} Article ` }}<span class="counter">({{ article.favoritesCount }})</span></FavoriteButton>
              </span>
            </ArticleMeta>
          </div>

          <div class="row">
            <div class="col-xs-12 col-md-8 offset-md-2">
              <div v-if="showSignedIn">
                <ListErrors :errors="commentFormErrors" />
                <form class="card comment-form" novalidate @submit.prevent="addComment()">
                  <fieldset :disabled="isSubmitting">
                    <div class="card-block">
                      <textarea v-model="commentControl" class="form-control" placeholder="Write a comment..." rows="3"></textarea>
                    </div>
                    <div class="card-footer">
                      <img :src="defaultImage(currentUser?.image)" class="comment-author-img" />
                      <button class="btn btn-sm btn-primary" type="submit">Post Comment</button>
                    </div>
                  </fieldset>
                </form>
              </div>

              <div v-if="showSignedOut">
                <NavLink :to="'/login'">Sign in</NavLink> or <NavLink :to="'/register'">sign up</NavLink> to add comments on
                this article.
              </div>

              <ListErrors :errors="deleteCommentErrors" />

              <ArticleComment v-for="comment in comments" :key="comment.id" :comment="comment" @delete="deleteComment(comment)" />
            </div>
          </div>
        </div>
      </template>
    </div>
  </app-article-page>
</template>
