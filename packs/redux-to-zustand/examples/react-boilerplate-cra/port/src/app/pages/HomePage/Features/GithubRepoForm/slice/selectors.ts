import type { GithubRepoFormStore } from '.';

// select.01: one field per selector; the store hook compares results with Object.is
export const selectUsername = (state: GithubRepoFormStore) => state.username;

export const selectLoading = (state: GithubRepoFormStore) => state.loading;

export const selectError = (state: GithubRepoFormStore) => state.error;

export const selectRepos = (state: GithubRepoFormStore) => state.repositories;
