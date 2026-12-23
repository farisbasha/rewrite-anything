import { create } from 'zustand';
import { Repo } from 'types/Repo';
import { request } from 'utils/request';
import { GithubRepoFormState, RepoErrorType } from './types';

export const initialState: GithubRepoFormState = {
  username: 'react-boilerplate',
  repositories: [],
  loading: false,
  error: null,
};

interface GithubRepoFormActions {
  changeUsername: (username: string) => void;
  loadRepos: () => Promise<void>;
}

export type GithubRepoFormStore = GithubRepoFormState & GithubRepoFormActions;

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// async.01: takeLatest cancelled the older task; here every call takes a number and only the newest one may set state
let latest = 0;

// store.01: the githubRepoForm slice and its saga as one store; store.04: created at import, no injection
export const useGithubRepoFormStore = create<GithubRepoFormStore>()(
  (set, get) => ({
    ...initialState,
    changeUsername: username => set({ username }),
    loadRepos: async () => {
      const id = ++latest;
      // store.02: every field the loadRepos reducer wrote
      set({ loading: true, error: null, repositories: [] });
      // async.02: the saga's delay(500), a debounce under takeLatest
      await sleep(500);
      if (id !== latest) return;
      // async.03, select.05: the username read from the store after the wait, like select(selectUsername)
      const username = get().username;
      if (username.length === 0) {
        set({ error: RepoErrorType.USERNAME_EMPTY, loading: false });
        return;
      }
      const requestURL = `https://api.github.com/users/${username}/repos?type=all&sort=updated`;

      try {
        const repos = (await request(requestURL)) as Repo[];
        if (id !== latest) return;
        // async.04: the branches of the saga, in its order
        if (repos?.length > 0) {
          set({ repositories: repos, loading: false });
        } else {
          set({ error: RepoErrorType.USER_HAS_NO_REPO, loading: false });
        }
      } catch (err: any) {
        if (id !== latest) return;
        if (err.response?.status === 404) {
          set({ error: RepoErrorType.USER_NOT_FOUND, loading: false });
        } else if (err.message === 'Failed to fetch') {
          set({ error: RepoErrorType.GITHUB_RATE_LIMIT, loading: false });
        } else {
          set({ error: RepoErrorType.RESPONSE_ERROR, loading: false });
        }
      }
    },
  }),
);
