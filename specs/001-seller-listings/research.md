# Research: Seller Listings

## Storage

- Decision: Persist sellers, listings, and photo metadata in a local SQLite
  database file under `data/`. Store photo binaries on disk under
  `data/uploads/`, outside `public/`.
- Rationale: The feature needs durable drafts, ownership checks, and
  last-write-wins saves. SQLite is enough for the current single-app scope and
  avoids a separate database service. Keeping uploads off `public/` lets the
  app refuse draft photo requests.
- Alternatives considered: JSON files (weaker concurrent saves); PostgreSQL
  (extra service before the spec needs it); `node:sqlite` (unavailable on the
  project's Node 20 runtime); cloud object storage (out of scope).

## Session sign-in

- Decision: Add a minimal signed-cookie session and a sign-in screen for
  seeded seller accounts. Do not build registration.
- Rationale: The spec requires signed-in sellers and treats registration as
  out of scope. Two seeded sellers are enough to prove ownership rules.
  Next.js authentication guidance favors a session library; `iron-session`
  matches the Cache Components session pattern in the installed docs.
- Alternatives considered: Full registration and password reset (out of
  scope); Auth.js (more moving parts than this feature needs); unsigned
  cookies (fails closed security).

## Mutations and reads

- Decision: Use App Router pages, Server Components for reads, and Server
  Actions for create, save, publish, and photo upload. Put authorization in a
  server-only Data Access Layer.
- Rationale: Installed Next.js docs recommend Server Actions for form
  mutations and a Data Access Layer for new projects. Every action is a
  public POST, so ownership checks cannot live only in the UI.
- Alternatives considered: Client-only state (cannot enforce ownership);
  separate REST backend (extra project, rejected by Simplicity); Route
  Handlers for every mutation (unnecessary when forms can call actions).

## Cache Components

- Decision: Keep the existing `cacheComponents` and `partialPrefetching`
  flags. Read the session at request time behind Suspense. After a listing
  mutation, call `updateTag` so the seller and visitors see the saved offer
  on the next view.
- Rationale: The app already enables Cache Components. Session reads cannot
  sit in the static shell. `updateTag` is the documented read-your-own-writes
  tool for Server Actions.
- Alternatives considered: Disabling Cache Components (fights the installed
  defaults); caching draft pages as public (would leak drafts).

## Photos

- Decision: Accept JPEG, PNG, and WebP files up to 5 MB each. Raise the
  Server Action body size limit to fit one photo upload. Serve photos through
  a route that applies the same draft and publish visibility rules as the
  listing.
- Rationale: Default Server Action bodies are 1 MB, which is too small for
  listing photos. Public files would make draft photos guessable by URL.
- Alternatives considered: Storing files in `public/` (draft leak); requiring
  an external image host (extra service).

## Currency and validation

- Decision: Store price as a positive decimal in one marketplace currency,
  USD. Validate on the server; trim text and reject whitespace-only required
  fields.
- Rationale: The spec requires one currency and a price greater than zero,
  and does not name the currency. Server validation is required because
  actions are reachable without the UI.
- Alternatives considered: Multi-currency (out of scope); client-only
  validation (insufficient).

## Testing and done gate

- Decision: Prove the feature with the quickstart scenarios, `npm run lint`,
  and `npm run build`. Do not add a test runner in this feature.
- Rationale: The constitution done gate is spec match, lint, and production
  build. The spec success criteria are user-flow checks that the quickstart
  can run in the browser.
- Alternatives considered: Adding Playwright or Vitest now (useful later,
  not required to satisfy the current constitution gate).

## Deferred constitution items

- Decision: Do not implement payments or listing reports in this feature.
- Rationale: The spec places checkout, payments, and reporting out of scope.
  Those constitution rules still apply to later features.
- Alternatives considered: Expanding this feature to include reports or
  checkout (scope creep).
