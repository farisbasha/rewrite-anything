// core/auth/services/jwt.service.ts: the token in localStorage under "jwtToken". Stateless, so a module (state.02).
export const jwt = {
  getToken: (): string | undefined => window.localStorage.jwtToken,
  saveToken: (token: string) => {
    window.localStorage.jwtToken = token;
  },
  destroyToken: () => window.localStorage.removeItem('jwtToken'),
};
