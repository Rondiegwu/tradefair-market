# Research: Category Hierarchy

## Persistence

- Decision: Keep the existing SQLite database. Add a `categories` table with a
  self-referencing `parent_id`, and add `category_id` plus a JSON
  `specifications` document on listings.
- Rationale: Seller listings and shop profiles already persist in local
  SQLite. The requested hierarchy and dynamic attributes fit that store
  without a second database.
- Alternatives considered: A new catalog service (rejected by Simplicity);
  one table per department (cannot expand cleanly from Cosmetics to later
  departments).

## JSON specifications

- Decision: Store listing specification values as a JSON object. On the
  current SQLite database this is a JSON text document, which is the local
  equivalent of a JSONB specifications column. Category specification
  definitions are stored as JSON on the category.
- Rationale: The feature needs different attributes per category. A document
  column avoids a new table for every attribute while remaining queryable
  through SQLite JSON functions.
- Alternatives considered: Migrating to PostgreSQL JSONB now (extra
  infrastructure for the current app); an entity-attribute-value table
  (more joins than this feature needs).

## Existing database upgrade

- Decision: Create the categories table on startup, add missing listing
  columns when they are absent, and seed Phase 1 Cosmetics categories if the
  categories table is empty.
- Rationale: `CREATE TABLE IF NOT EXISTS` does not add columns to the current
  listings table. Local databases already contain listings and shop profiles.
- Alternatives considered: Requiring a manual database reset (fragile for
  local validation).

## Category tree rules

- Decision: A category has at most one parent. Top-level categories have no
  parent. Writes that would make a category its own ancestor are refused.
  Removing a category that still has children or listings is refused.
- Rationale: The spec requires a parent-child hierarchy that can grow from
  Cosmetics to later departments without cycles.
- Alternatives considered: Nested-set or materialized-path storage (more
  complex than needed for a small catalog).

## Phase 1 and Phase 2 catalog

- Decision: Seed Cosmetics and its children for Phase 1. Provide an
  admin-only action that adds Fabrics, Fashion, and Electronics with seeded
  children and specification definitions. Cosmetics rows stay in place.
- Rationale: The spec says Phase 2 expansion is an admin action and that
  Cosmetics listings must remain unchanged.
- Alternatives considered: Seeding all four departments on first startup
  (skips the Phase 2 expansion journey); a full category editor (out of
  scope).

## Listing assignment and publish

- Decision: Extend the existing listing form and publish checks. Drafts may
  omit a category. Publishing requires a category and every required
  specification for that category. Changing category replaces stored
  specification values with the new category's keys.
- Rationale: Matches the spec and keeps listing ownership checks in the
  existing listing Data Access Layer.
- Alternatives considered: A separate specifications form on another route
  (extra step for sellers).

## Mutations and reads

- Decision: Reuse App Router pages, Server Components for reads, Server
  Actions for listing category/specification saves and Phase 2 expansion, and
  a server-only Data Access Layer. Session reads stay behind Suspense while
  Cache Components remains enabled.
- Rationale: Installed Next.js docs require authorization inside every Server
  Action. Catalog pages must show the last saved tree and listing values.
- Alternatives considered: Client-only category state (cannot enforce
  ownership or admin control).

## Testing and done gate

- Decision: Prove the feature with quickstart scenarios, `npm run lint`, and
  `npm run build`. Do not add a test runner in this feature.
- Rationale: The constitution done gate is spec match, lint, and production
  build.
- Alternatives considered: Adding Playwright now (not required by the current
  constitution gate).

## Deferred items

- Decision: Do not add search, maps, payments, listing reports, or a full
  category-management console in this feature.
- Rationale: The spec places those outside this feature. Constitution payment
  and reporting rules remain for later work.
- Alternatives considered: Building a general category CRUD UI (not required
  to browse, assign, specify, and expand the catalog).
