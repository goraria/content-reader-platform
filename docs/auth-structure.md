# Reader fullstack authentication

Reader runs one Next.js 16 application at root on port 3032. Hono handles
backend routes through `@hono/vercel`; there is no Reader server on port 5052,
Next-to-Hono HTTP hop, signed HMAC BFF RPC, or custom OAuth callback engine.

## Layout and data boundaries

- `app`: pages, layouts and the thin Hono catch-all route bridge.
- `routes/controllers/services/middlewares`: backend at root, with explicit
  invoked authorization middleware on protected routes.
- `services/client`: frontend domain services; Reader catalog/mock data and
  existing reading UI are preserved, not replaced with new CRUD behavior.
- `database`: Reader domain schema, native Better Auth tables and archived auth
  tables. Historical migrations/snapshots were copied unchanged from `pkg`.
- `utils`: beside `lib`; `environment.ts` is the only app environment reader.
- `pkg`: untouched client/server archive, excluded from TypeScript, ESLint,
  formatting and Tailwind scanning.

`caller.tsx` and `fetcher.ts` are unchanged from the archived Reader client.
CSS still imports `@gorth-com/primitive/globals.css` through `styles/globals.css`.
Tailwind scans explicit source directories, never `.next` or the archived app.

## Native login and app sessions

1. The React Better Auth SDK calls `signIn.social({ provider: "gorth" })`.
2. Official Generic OAuth owns discovery, PKCE/state/nonce, verified ID tokens,
   callback exchange and refresh. Each login uses `prompt: "select_account"`.
3. The callback is `/auth/callback/gorth`. Local Reader's protected resource is
   `http://localhost:3032`; seven configured platform audiences are requested
   as separate OAuth resources. ID tokens are never forwarded as access tokens.
4. The native Drizzle adapter stores `user/account/session/verification`.
   `external_user_id` and account bindings use immutable SSO `sub`, never email.
   Existing local UUIDs, roles, bans, status and domain foreign keys remain local.
5. OAuth tokens are encrypted at rest. Browser token/account/link/password
   endpoints are disabled; credentials stay in backend code. Cookie namespaces
   use the Reader OAuth client ID, with native Better Auth origin protection.
6. APIs validate issuer, signature, audience, scopes, session binding, persistent
   revocation and local user policy. The local cookie alone is not authorization.
7. UI uses native `useSession()`; background refresh does not show a whole-page
   loading screen. Proxy is only an optimistic cookie gate, without self-fetch
   or 30-second polling. Sensitive calls check SSO directly and routine identity
   freshness is bounded to 120 seconds.

## Logout, events and services

Native `signOut()` deletes only the Reader app session. Generic OAuth sets
`disableProviderLogout: true`, so SSO/other apps remain signed in. Logout blocks
later user-session forwarding; it does not claim to invalidate already-issued
SSO access tokens globally.

Signed SSO backchannel events record durable revocations and delete matching
native sessions, with signature/issuer/audience/replay checks. DPoP replay
reservations use persistent atomic storage. Refresh/live-check results are
fenced against concurrent logout/revocation.

Platform requests go directly to fixed configured service origins; no browser
token-cookie fallback or caller-provided upstream is accepted. Discovery uses
`application=reader`. Webhooks/machine authentication remain independent of
user session cookies.

## Environment

Use root `.env.example`: `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_AUTH_URL`,
`NEXT_OAUTH_CLIENT_ID`, `NEXT_OAUTH_AUDIENCE`, `NEXT_SESSION_SECRET`
(at least 32 random bytes), and `DATABASE_URL` are required. Optional platform
audiences use seven `NEXT_OAUTH_*_AUDIENCE` variables. There is no
`NEXT_AUTH_SECRET`, BFF secret, retired server URL, or Vite auth contract.
Runtime public configuration was verified for Reader/3032 without logging any
secret; no secret file was manually opened, copied or edited.

## Applied migration and verification — 2026-10-12

- Transactional cloud migration preserved the existing user UUID (1 user),
  account bindings by SSO subject, and row counts in 25 domain/operational tables.
- Existing session/verification tables were renamed to
  `legacy_session`/`legacy_verification`, not deleted or promoted into native
  authenticated sessions. Existing users must sign in again.
- SSO's `database/migrate-reader-oauth.mjs` updated only Reader callback paths
  and its local audience from 5052 to 3032. Client secrets, scopes, other client
  fields and resource policy were preserved; maintained seeds match this state.
- 48 Vitest tests cover native OAuth round trips, invalid nonce/signatures, app-only
  logout, refresh/logout races, fresh checks, signed backchannel events, cookie
  API authorization and same-process Hono/service forwarding. Fixtures use an
  isolated memory database, not cloud data or real user credentials.
- TypeScript and ESLint pass. Standalone PostCSS/Tailwind compilation passes,
  including Primitive styles and exclusion of `pkg`/`.next` from watch paths.
- The initial default Turbopack build could not fetch Google Fonts. The
  network-enabled retry reached CSS processing, but the execution environment
  denied the PostCSS worker's socket (`Operation not permitted`). Build remains
  `next build`; no Webpack switch or security/style workaround was added.
  Re-run `pnpm build` locally before deployment.
- Real account-selection/sign-in acceptance remains a user-operated check.

References: [Generic OAuth](https://better-auth.com/docs/plugins/generic-oauth),
[Next.js](https://better-auth.com/docs/integrations/next),
[Hono](https://better-auth.com/docs/integrations/hono).
