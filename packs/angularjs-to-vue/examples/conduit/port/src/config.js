// app.constants.js. The API address is the build's (VITE_API_HOST), as the original's constant is replaced at its build.
export const AppConstants = {
  api: (import.meta.env.VITE_API_HOST || 'http://127.0.0.1:18095') + '/api',
  jwtKey: 'jwtToken',
  appName: 'Conduit',
};
