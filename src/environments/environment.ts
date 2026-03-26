export const environment = {
  production: false,
  apiBaseUrl: 'http://localhost:5000',
  /*
   * Local-dev-only auth bypass.
   * This must remain false in any deployed or shared environment.
   * Set it to false locally when you need to test the strict-auth flow without changing the build target.
   */
  authBypass: true
};
