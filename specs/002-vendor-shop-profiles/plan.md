# Implementation Plan: Vendor Shop Profiles

**Branch**: `002-vendor-shop-profiles` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Signed-in vendors create and update one shop profile with plaza name, shop
number, and market zone. Profiles start unverified. Only an admin can turn
verification on or off, and a verification badge appears only while the shop
is verified.

Technical approach: extend the existing Next.js app, SQLite store, and session
sign-in; add a separate admin account; keep verification writes on an
admin-only server action. Details are in [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5 with `strict` mode; Node.js 20

**Primary Dependencies**: Next.js 16.5.3 App Router, React 19.3.1, Tailwind CSS 4.3.3, better-sqlite3, iron-session, server-only

**Storage**: Existing SQLite file under `data/`; new `shop_profiles` and `admins` tables

**Testing**: Manual quickstart scenarios plus `npm run lint` and `npm run build`

**Target Platform**: Web browsers on desktop and mobile; Next.js Node server

**Project Type**: Single Next.js web application

**Performance Goals**: A vendor can create a complete shop profile in under 3 minutes; badge state matches the last admin toggle on the next view

**Constraints**: Server-side vendor ownership and admin-only verification; Cache Components remains enabled; no secrets in client bundles or git

**Scale/Scope**: Shop profile create/edit, public shop view, admin verification toggle. Maps, listing-page shop cards, payments, and reporting are out of scope

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
| --- | --- | --- |
| I. Spec-Driven Delivery | Pass | Spec exists at `specs/002-vendor-shop-profiles/spec.md` |
| II. Type Safety | Pass | Project uses TypeScript `strict`; plan keeps explicit shop and admin types |
| III. Next.js Platform Conventions | Pass | Design follows installed App Router, Server Action, and Cache Components docs |
| IV. Simplicity | Pass | Reuses the current app, SQLite, and session sign-in |
| V. Accessible, Responsive UI | Pass | Profile and verification screens require desktop, mobile, keyboard, and labels |
| VI. Security and Privacy | Pass | Vendor ownership and admin verification fail closed on the server |
| Listing truth | Pass | Shop profiles identify the owning vendor; listing edits stay out of scope |
| Authorization | Pass | Vendors may change only their own profile; only admins change verification |
| Payments | Pass, deferred | Payments remain out of scope |
| Trust and safety | Pass | Admin-only verification supports trust; listing reports remain deferred |
| Done gate | Pass | Quickstart plus lint and production build |

No unjustified violations. Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/002-vendor-shop-profiles/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── ui-routes.md
│   └── shop-actions.md
└── tasks.md             # Created later by /speckit-tasks
```

### Source Code (repository root)

```text
app/
├── sign-in/page.tsx
├── seller/shop/page.tsx
├── shops/[vendorId]/page.tsx
├── admin/shops/page.tsx
└── actions/
    ├── auth.ts
    └── shops.ts

lib/
├── auth/session.ts
├── dal/
│   ├── sellers.ts
│   ├── admins.ts
│   └── shops.ts
└── db/
    ├── schema.ts
    └── seed.ts
```

**Structure Decision**: Keep the current single Next.js app. Add vendor shop,
public shop, and admin verification routes. Keep persistence and authorization
in server-only `lib/` modules.

## Complexity Tracking

No constitution violations to justify.

## Post-Design Constitution Check

Re-checked after `research.md`, `data-model.md`, `contracts/`, and
`quickstart.md`.

The design still passes every gate. Verification cannot be written from the
vendor form. Admin accounts stay separate from vendors. Payments and listing
reports stay deferred. No new services were introduced.
