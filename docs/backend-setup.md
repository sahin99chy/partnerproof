# Amplify backend integration

Live app https://partnerproof.amplify.app, backend
https://partnerproof.backend.amplify.app (Postgres Ready, email/password on).

## How it connects (no secret key)
Amplify injects `AMPLIFY_BACKEND_URL` and
`AMPLIFY_BACKEND_PUBLISHABLE_KEY` on every deployment. The publishable key
is public by design; Postgres row-level security enforces access. There is
no secret/API key to generate or paste. `next.config.mjs` inlines both for
browser code; server code reads the same env vars.

- Browser: `lib/backend-client.js` (`@aws-amplifygen3/backend-client-js`,
  `sessionStore: "cookie"`, storageKey `partnerproof`) for sign-up/in/out.
- Server: `lib/server-data.js` reads session via
  `@aws-amplifygen3/auth-js/server` `createServerAuth`, then calls the
  PostgREST Data API (`<backend>/rest`) with publishable key + user JWT.
- Schema: `migrations/20261223131600_create_partnerproof_workspace.sql`
  applied by Amplify on deploy (Git push deploys backend + site together).
  Tables: `workspaces` (own-row JSONB document), `public_proofs`
  (anon read by slug, owner write), `public_bookings` (anon insert only),
  `public_links` + `record_public_click` RPC (anon resolve/count).
- Config: `amplify.jsonc` (deploy adapter + backend auth email/password).
- First sign-in seeds the fictional demo workspace; public proof/link
  snapshots sync on every workspace save.
- Protected: desk/pipeline/calendar/money/settings/utm/placements +
  workspace APIs (401 signed out). Public: home, media kit, pricing,
  audience, negotiate, proof by slug, tracked-link redirect, booking form.
- Local dev without backend env: seeded local JSON fallback (E2E path).
  With backend: `aws amplifygen3 local run` sets env for local stack.

## Verify after deploy
1. Open /dashboard signed out -> redirects /login.
2. Create account, desk loads seeded workspace; create placement, reload,
   placement persists; proof slug opens signed out.
3. Second account sees its own seeded workspace, not the first account's.
4. Amplify console: migration applied, backend Ready, plan Free/$0.
