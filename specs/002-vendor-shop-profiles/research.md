# Research: Vendor Shop Profiles

## Persistence

- Decision: Store shop profiles in the existing SQLite database. Add a
  `shop_profiles` table keyed by vendor, with a uniqueness rule of one profile
  per vendor.
- Rationale: Seller listings already persist in local SQLite. Shop profiles
  need the same durable ownership checks and do not justify a second store.
- Alternatives considered: JSON files (weaker uniqueness and concurrent
  updates); a new database service (rejected by Simplicity).

## Admin identity

- Decision: Add a separate `admins` table and seed one admin account. Keep
  admin accounts distinct from vendor/seller accounts. Extend the session to
  hold either a vendor id or an admin id, never both.
- Rationale: The spec requires admin authority distinct from vendors and
  forbids trader self-verification. A separate admin record makes that check
  fail closed even if a vendor tampers with a form.
- Alternatives considered: A role flag on sellers (easier to confuse with
  vendor accounts); letting any signed-in user toggle verification (violates
  the spec).

## Existing database upgrade

- Decision: Create missing tables on startup and seed the admin if the admins
  table is empty, even when sellers were already seeded.
- Rationale: The current seeder skips work once sellers exist. Shop profiles
  must still appear on an already-initialized local database.
- Alternatives considered: Requiring a manual database reset (fragile for
  local validation).

## Mutations and reads

- Decision: Reuse App Router pages, Server Components for reads, Server
  Actions for profile saves and verification toggles, and a server-only Data
  Access Layer. Vendor save actions ignore any verification field. Only the
  admin verification action may change verification status.
- Rationale: Installed Next.js docs require authorization inside every Server
  Action. Verification must not be writable from the vendor form.
- Alternatives considered: Client-only toggles (cannot enforce admin control);
  a separate admin API service (extra project).

## Session and Cache Components

- Decision: Keep Cache Components enabled. Read the session at request time
  behind Suspense. After a profile or verification change, revalidate the
  vendor shop page, public shop page, and admin list.
- Rationale: Session reads cannot sit in the static shell. Badge state must
  match the last admin choice on the next view.
- Alternatives considered: Disabling Cache Components (fights installed
  defaults).

## Sign-in

- Decision: Reuse the existing sign-in screen for vendors and the seeded
  admin. After sign-in, send admins to the verification list and vendors to
  their shop or listings.
- Rationale: The spec treats registration as out of scope and already assumes
  session sign-in.
- Alternatives considered: A separate admin login app (unnecessary split).

## Testing and done gate

- Decision: Prove the feature with quickstart scenarios, `npm run lint`, and
  `npm run build`. Do not add a test runner in this feature.
- Rationale: The constitution done gate is spec match, lint, and production
  build.
- Alternatives considered: Adding Playwright now (not required by the current
  constitution gate).

## Deferred items

- Decision: Do not add plaza maps, listing-page shop cards, payments, or
  listing reports in this feature.
- Rationale: The spec places those outside this feature. Constitution payment
  and reporting rules remain for later work.
- Alternatives considered: Expanding scope to listing pages (not required to
  make shop profiles independently viewable).
