# Development Notes

## Local dev auth bypass

The UI uses `authBypass: true` in `src/environments/environment.ts` for local development.

- The route guard short-circuits before checking for a token.
- The sidebar still renders because `AuthService.hasAccess()` returns `true`.
- The logout button is hidden because there is no authenticated session to end.
- No JWT is required locally while this flag is enabled.

## When to use it

Use the bypass only for local development against a local API that is also running in `Development` mode.

Do not enable it for deployed, shared, staging, or production environments.

## Testing with strict auth locally

Temporarily set `authBypass: false` in `src/environments/environment.ts`, then run `ng serve`.

You must sign in through `/login` and use the normal authenticated flow.

Revert the local change before committing.

## Before deploying

- Confirm `src/environments/environment.prod.ts` keeps `authBypass: false`.
- Confirm `src/environments/environment.prod.ts` points `apiBaseUrl` at the real API.
- Never set `authBypass: true` in `src/environments/environment.prod.ts`.