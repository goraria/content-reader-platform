# Gorth Reader

One Next.js 16 fullstack application at the repository root, with Hono routes
running in the Next.js Node runtime. The old client/server trees remain in
`pkg` as an archive and are excluded from the active build.

Use the root `.env.example` contract and preserve the existing database and
`NEXT_SESSION_SECRET`. Local Reader runs at `http://localhost:3032`; SSO uses
its public fullstack origin, normally `http://localhost:3000`.

```sh
pnpm dev
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

See [authentication and migration](docs/auth-structure.md). The native auth DB
migration has already been applied; do not reset the database or delete
`legacy_session`/`legacy_verification` to migrate existing users.
